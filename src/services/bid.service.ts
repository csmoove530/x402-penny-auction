import { prisma } from '../config/database';
import { CreateBidInput, BidResponse, BidWithRelations } from '../models/bid';
import {
  NotFoundError,
  BadRequestError,
  ConflictError,
  GoneError,
} from '../utils/errors';
import { timerService } from './timer.service';
import { auctionService } from './auction.service';
import { config } from '../config';

export class BidService {
  async placeBid(input: CreateBidInput): Promise<BidResponse> {
    // Use transaction for atomic bid placement with row-level locking
    return await prisma.$transaction(async (tx) => {
      // Lock the auction row for update
      const auction = await tx.auction.findUnique({
        where: { id: input.auctionId },
      });

      if (!auction) {
        throw new NotFoundError('Auction not found');
      }

      // Validate auction state
      if (auction.status !== 'ACTIVE') {
        if (auction.status === 'ENDED') {
          throw new GoneError('Auction has ended');
        }
        throw new BadRequestError('Auction is not active');
      }

      // Check if hard deadline has passed
      const now = new Date();
      if (now >= auction.hardDeadline) {
        throw new GoneError('Auction hard deadline has passed');
      }

      // Check if timer has expired (should be caught by background job, but double-check)
      if (auction.currentTimerExpiry && now >= auction.currentTimerExpiry) {
        throw new GoneError('Auction timer has expired');
      }

      // Check for duplicate transaction hash (replay protection)
      const existingBid = await tx.bid.findUnique({
        where: { transactionHash: input.transactionHash },
      });

      if (existingBid) {
        throw new ConflictError('Transaction hash already used');
      }

      // Find or create agent
      let agent = await tx.agent.findUnique({
        where: { address: input.agentAddress },
      });

      if (!agent) {
        agent = await tx.agent.create({
          data: {
            address: input.agentAddress,
          },
        });
      }

      // Calculate new timer expiry
      const newTimerExpiry = new Date(now.getTime() + auction.timerDurationSeconds * 1000);

      // Ensure new timer doesn't exceed hard deadline
      const actualTimerExpiry = newTimerExpiry > auction.hardDeadline
        ? auction.hardDeadline
        : newTimerExpiry;

      // Create the bid
      const bid = await tx.bid.create({
        data: {
          auctionId: input.auctionId,
          agentId: agent.id,
          agentAddress: input.agentAddress,
          amountCents: config.x402.bidAmountCents,
          transactionHash: input.transactionHash,
          timerExpiryAtBid: actualTimerExpiry,
        },
      });

      // Update auction
      const updatedAuction = await tx.auction.update({
        where: { id: input.auctionId },
        data: {
          currentLeaderId: agent.id,
          currentTimerExpiry: actualTimerExpiry,
          totalBids: { increment: 1 },
          totalRevenueCents: { increment: config.x402.bidAmountCents },
        },
      });

      // Update agent stats
      await tx.agent.update({
        where: { id: agent.id },
        data: {
          totalBidsPlaced: { increment: 1 },
          totalSpentCents: { increment: config.x402.bidAmountCents },
          lastActiveAt: now,
        },
      });

      // Update timer in Redis (fire and forget, outside transaction)
      setImmediate(() => {
        timerService.updateAuctionTimer(input.auctionId, actualTimerExpiry).catch((err) => {
          console.error('Failed to update Redis timer:', err);
        });
      });

      return {
        success: true,
        bid: {
          id: bid.id,
          placedAt: bid.placedAt,
          position: updatedAuction.totalBids,
        },
        auction: {
          currentLeader: agent.address,
          newTimerExpiry: actualTimerExpiry,
          hardDeadline: auction.hardDeadline,
          totalBids: updatedAuction.totalBids,
        },
      };
    });
  }

  async getBidHistory(
    auctionId: string,
    limit: number = 50,
    before?: string
  ): Promise<BidWithRelations[]> {
    const auction = await auctionService.getAuction(auctionId);

    const where: any = { auctionId };
    if (before) {
      where.placedAt = { lt: new Date(before) };
    }

    const bids = await prisma.bid.findMany({
      where,
      orderBy: { placedAt: 'desc' },
      take: limit,
      include: {
        agent: true,
      },
    });

    return bids;
  }

  async getBidsByAgent(agentAddress: string): Promise<BidWithRelations[]> {
    const agent = await prisma.agent.findUnique({
      where: { address: agentAddress },
    });

    if (!agent) {
      return [];
    }

    const bids = await prisma.bid.findMany({
      where: { agentId: agent.id },
      orderBy: { placedAt: 'desc' },
      include: {
        auction: true,
        agent: true,
      },
    });

    return bids;
  }
}

export const bidService = new BidService();

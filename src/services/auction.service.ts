import { prisma } from '../config/database';
import {
  CreateAuctionInput,
  UpdateAuctionInput,
  AuctionWithRelations,
  AuctionListResponse,
  AuctionStatus,
} from '../models/auction';
import { NotFoundError, BadRequestError } from '../utils/errors';

export class AuctionService {
  async createAuction(input: CreateAuctionInput): Promise<AuctionWithRelations> {
    // Validate dates
    if (input.startTime >= input.hardDeadline) {
      throw new BadRequestError('Start time must be before hard deadline');
    }

    if (input.eventDate <= input.hardDeadline) {
      throw new BadRequestError('Event date must be after auction hard deadline');
    }

    const auction = await prisma.auction.create({
      data: {
        title: input.title,
        description: input.description,
        venue: input.venue,
        eventDate: input.eventDate,
        ticketQuantity: input.ticketQuantity,
        ticketSection: input.ticketSection,
        ticketRow: input.ticketRow,
        ticketSeats: JSON.stringify(input.ticketSeats), // Convert array to JSON string
        hardDeadline: input.hardDeadline,
        startTime: input.startTime,
        status: 'DRAFT',
      },
      include: {
        currentLeader: true,
        winner: true,
      },
    });

    return auction;
  }

  async getAuction(id: string): Promise<AuctionWithRelations> {
    const auction = await prisma.auction.findUnique({
      where: { id },
      include: {
        currentLeader: true,
        winner: true,
        bids: {
          orderBy: { placedAt: 'desc' },
          take: 50,
          include: {
            agent: true,
          },
        },
      },
    });

    if (!auction) {
      throw new NotFoundError('Auction not found');
    }

    return auction;
  }

  async listAuctions(
    status: AuctionStatus = 'ACTIVE',
    limit: number = 10,
    offset: number = 0
  ): Promise<AuctionListResponse> {
    const [auctions, total] = await Promise.all([
      prisma.auction.findMany({
        where: { status },
        orderBy: { createdAt: 'desc' },
        take: limit,
        skip: offset,
        include: {
          currentLeader: true,
        },
      }),
      prisma.auction.count({ where: { status } }),
    ]);

    return {
      auctions: auctions.map((a) => ({
        id: a.id,
        title: a.title,
        venue: a.venue,
        eventDate: a.eventDate,
        status: a.status as AuctionStatus,
        currentLeader: a.currentLeader?.address || null,
        totalBids: a.totalBids,
        currentTimerExpiry: a.currentTimerExpiry,
        hardDeadline: a.hardDeadline,
        bidAmount: '$0.01',
      })),
      pagination: {
        total,
        limit,
        offset,
      },
    };
  }

  async updateAuction(
    id: string,
    input: UpdateAuctionInput
  ): Promise<AuctionWithRelations> {
    const auction = await this.getAuction(id);

    if (auction.status !== 'DRAFT') {
      throw new BadRequestError('Can only update auctions in DRAFT status');
    }

    // Convert ticketSeats array to JSON string if provided
    const data: any = { ...input };
    if (input.ticketSeats) {
      data.ticketSeats = JSON.stringify(input.ticketSeats);
    }

    const updated = await prisma.auction.update({
      where: { id },
      data,
      include: {
        currentLeader: true,
        winner: true,
      },
    });

    return updated;
  }

  async activateAuction(id: string): Promise<AuctionWithRelations> {
    const auction = await this.getAuction(id);

    if (auction.status !== 'DRAFT') {
      throw new BadRequestError('Can only activate auctions in DRAFT status');
    }

    const now = new Date();
    if (now < auction.startTime) {
      throw new BadRequestError('Cannot activate auction before start time');
    }

    // Set initial timer expiry to 24 hours from now
    const initialTimerExpiry = new Date(now.getTime() + auction.timerDurationSeconds * 1000);

    const updated = await prisma.auction.update({
      where: { id },
      data: {
        status: 'ACTIVE',
        currentTimerExpiry: initialTimerExpiry,
      },
      include: {
        currentLeader: true,
        winner: true,
      },
    });

    return updated;
  }

  async cancelAuction(id: string): Promise<AuctionWithRelations> {
    const auction = await this.getAuction(id);

    if (auction.status === 'ENDED') {
      throw new BadRequestError('Cannot cancel an ended auction');
    }

    const updated = await prisma.auction.update({
      where: { id },
      data: {
        status: 'CANCELLED',
      },
      include: {
        currentLeader: true,
        winner: true,
      },
    });

    return updated;
  }

  async endAuction(id: string, winnerId: string | null): Promise<AuctionWithRelations> {
    const updated = await prisma.auction.update({
      where: { id },
      data: {
        status: 'ENDED',
        winnerId,
      },
      include: {
        currentLeader: true,
        winner: true,
      },
    });

    // Mark the winning bid if there is one
    if (winnerId) {
      const winningBid = await prisma.bid.findFirst({
        where: {
          auctionId: id,
          agentId: winnerId,
        },
        orderBy: {
          placedAt: 'desc',
        },
      });

      if (winningBid) {
        await prisma.bid.update({
          where: { id: winningBid.id },
          data: { isWinningBid: true },
        });
      }

      // Update agent stats
      await prisma.agent.update({
        where: { id: winnerId },
        data: {
          auctionsWon: { increment: 1 },
        },
      });
    }

    return updated;
  }

  async getStats() {
    const [activeCount, totalRevenue, totalBids] = await Promise.all([
      prisma.auction.count({ where: { status: 'ACTIVE' } }),
      prisma.auction.aggregate({
        _sum: { totalRevenueCents: true },
      }),
      prisma.bid.count(),
    ]);

    return {
      activeAuctions: activeCount,
      totalRevenueCents: totalRevenue._sum.totalRevenueCents || 0,
      totalBids,
    };
  }
}

export const auctionService = new AuctionService();

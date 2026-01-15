import { Bid as PrismaBid, Agent, Auction } from '@prisma/client';

export interface BidWithRelations extends PrismaBid {
  agent?: Agent;
  auction?: Auction;
}

export interface CreateBidInput {
  auctionId: string;
  agentAddress: string;
  transactionHash: string;
}

export interface BidResponse {
  success: boolean;
  bid: {
    id: string;
    placedAt: Date;
    position: number;
  };
  auction: {
    currentLeader: string;
    newTimerExpiry: Date;
    hardDeadline: Date;
    totalBids: number;
  };
}

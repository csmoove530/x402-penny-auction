import { Auction as PrismaAuction, Bid, Agent } from '@prisma/client';

// AuctionStatus type (since SQLite doesn't support enums)
export type AuctionStatus = 'DRAFT' | 'ACTIVE' | 'ENDED' | 'CANCELLED';

// AuctionStatus enum-like object for validation
export const AuctionStatusValues = {
  DRAFT: 'DRAFT' as AuctionStatus,
  ACTIVE: 'ACTIVE' as AuctionStatus,
  ENDED: 'ENDED' as AuctionStatus,
  CANCELLED: 'CANCELLED' as AuctionStatus,
};

export interface AuctionWithRelations extends PrismaAuction {
  bids?: Bid[];
  currentLeader?: Agent | null;
  winner?: Agent | null;
}

export interface CreateAuctionInput {
  title: string;
  description: string;
  venue: string;
  eventDate: Date;
  ticketQuantity: number;
  ticketSection: string;
  ticketRow: string;
  ticketSeats: string[];
  hardDeadline: Date;
  startTime: Date;
}

export interface UpdateAuctionInput {
  title?: string;
  description?: string;
  venue?: string;
  eventDate?: Date;
  ticketQuantity?: number;
  ticketSection?: string;
  ticketRow?: string;
  ticketSeats?: string[];
  hardDeadline?: Date;
  startTime?: Date;
}

export interface AuctionListResponse {
  auctions: AuctionSummary[];
  pagination: {
    total: number;
    limit: number;
    offset: number;
  };
}

export interface AuctionSummary {
  id: string;
  title: string;
  venue: string;
  eventDate: Date;
  status: AuctionStatus;
  currentLeader: string | null;
  totalBids: number;
  currentTimerExpiry: Date | null;
  hardDeadline: Date;
  bidAmount: string;
}

import { Agent as PrismaAgent, Bid, Auction } from '@prisma/client';

export interface AgentWithRelations extends PrismaAgent {
  bids?: Bid[];
  auctionsLeading?: Auction[];
  wonAuctions?: Auction[];
}

export interface AgentStats {
  id: string;
  address: string;
  totalBidsPlaced: number;
  totalSpentCents: number;
  auctionsWon: number;
  firstSeenAt: Date;
  lastActiveAt: Date;
}

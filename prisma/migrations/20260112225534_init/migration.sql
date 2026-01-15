-- CreateTable
CREATE TABLE "Auction" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "venue" TEXT NOT NULL,
    "eventDate" DATETIME NOT NULL,
    "ticketQuantity" INTEGER NOT NULL,
    "ticketSection" TEXT NOT NULL,
    "ticketRow" TEXT NOT NULL,
    "ticketSeats" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'DRAFT',
    "bidAmountCents" INTEGER NOT NULL DEFAULT 1,
    "timerDurationSeconds" INTEGER NOT NULL DEFAULT 86400,
    "hardDeadline" DATETIME NOT NULL,
    "startTime" DATETIME NOT NULL,
    "currentTimerExpiry" DATETIME,
    "currentLeaderId" TEXT,
    "totalBids" INTEGER NOT NULL DEFAULT 0,
    "totalRevenueCents" INTEGER NOT NULL DEFAULT 0,
    "winnerId" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "Auction_currentLeaderId_fkey" FOREIGN KEY ("currentLeaderId") REFERENCES "Agent" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "Auction_winnerId_fkey" FOREIGN KEY ("winnerId") REFERENCES "Agent" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Bid" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "auctionId" TEXT NOT NULL,
    "agentId" TEXT NOT NULL,
    "agentAddress" TEXT NOT NULL,
    "amountCents" INTEGER NOT NULL DEFAULT 1,
    "transactionHash" TEXT NOT NULL,
    "placedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "timerExpiryAtBid" DATETIME NOT NULL,
    "isWinningBid" BOOLEAN NOT NULL DEFAULT false,
    CONSTRAINT "Bid_auctionId_fkey" FOREIGN KEY ("auctionId") REFERENCES "Auction" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "Bid_agentId_fkey" FOREIGN KEY ("agentId") REFERENCES "Agent" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Agent" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "address" TEXT NOT NULL,
    "totalBidsPlaced" INTEGER NOT NULL DEFAULT 0,
    "totalSpentCents" INTEGER NOT NULL DEFAULT 0,
    "auctionsWon" INTEGER NOT NULL DEFAULT 0,
    "firstSeenAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "lastActiveAt" DATETIME NOT NULL
);

-- CreateIndex
CREATE INDEX "Auction_status_hardDeadline_idx" ON "Auction"("status", "hardDeadline");

-- CreateIndex
CREATE INDEX "Auction_currentTimerExpiry_idx" ON "Auction"("currentTimerExpiry");

-- CreateIndex
CREATE UNIQUE INDEX "Bid_transactionHash_key" ON "Bid"("transactionHash");

-- CreateIndex
CREATE INDEX "Bid_auctionId_placedAt_idx" ON "Bid"("auctionId", "placedAt");

-- CreateIndex
CREATE INDEX "Bid_agentId_idx" ON "Bid"("agentId");

-- CreateIndex
CREATE INDEX "Bid_transactionHash_idx" ON "Bid"("transactionHash");

-- CreateIndex
CREATE UNIQUE INDEX "Agent_address_key" ON "Agent"("address");

-- CreateIndex
CREATE INDEX "Agent_address_idx" ON "Agent"("address");

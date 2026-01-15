import { redis } from '../config/redis';
import { prisma } from '../config/database';
import { auctionService } from './auction.service';

export class TimerService {
  private checkInterval: NodeJS.Timeout | null = null;

  /**
   * Update the timer for an auction in Redis
   */
  async updateAuctionTimer(auctionId: string, expiryDate: Date): Promise<void> {
    const ttl = Math.floor((expiryDate.getTime() - Date.now()) / 1000);

    if (ttl > 0) {
      await redis.setex(`auction:${auctionId}:timer`, ttl, expiryDate.toISOString());
    }
  }

  /**
   * Get the timer for an auction from Redis
   */
  async getAuctionTimer(auctionId: string): Promise<Date | null> {
    const value = await redis.get(`auction:${auctionId}:timer`);
    return value ? new Date(value) : null;
  }

  /**
   * Start background job to check for expired auctions
   */
  startTimerChecks(): void {
    if (this.checkInterval) {
      console.log('⚠ Timer checks already running');
      return;
    }

    console.log('✓ Starting timer check background job');

    // Check every 30 seconds
    this.checkInterval = setInterval(async () => {
      try {
        await this.checkExpiredAuctions();
      } catch (error) {
        console.error('Error checking expired auctions:', error);
      }
    }, 30000);

    // Also do an immediate check
    this.checkExpiredAuctions().catch((err) => {
      console.error('Error in initial auction check:', err);
    });
  }

  /**
   * Stop the background timer checks
   */
  stopTimerChecks(): void {
    if (this.checkInterval) {
      clearInterval(this.checkInterval);
      this.checkInterval = null;
      console.log('✓ Timer checks stopped');
    }
  }

  /**
   * Check for auctions that have expired and end them
   */
  private async checkExpiredAuctions(): Promise<void> {
    const now = new Date();

    // Find all active auctions
    const activeAuctions = await prisma.auction.findMany({
      where: {
        status: 'ACTIVE',
      },
      include: {
        currentLeader: true,
      },
    });

    for (const auction of activeAuctions) {
      try {
        // Check hard deadline first
        if (now >= auction.hardDeadline) {
          console.log(`⏰ Auction ${auction.id} reached hard deadline`);
          await this.endAuction(auction.id, auction.currentLeaderId);
          continue;
        }

        // Check current timer expiry
        if (auction.currentTimerExpiry && now >= auction.currentTimerExpiry) {
          console.log(`⏰ Auction ${auction.id} timer expired`);
          await this.endAuction(auction.id, auction.currentLeaderId);
          continue;
        }

        // Verify Redis timer is set correctly
        const redisTimer = await this.getAuctionTimer(auction.id);
        if (!redisTimer && auction.currentTimerExpiry) {
          // Redis timer missing, restore it
          await this.updateAuctionTimer(auction.id, auction.currentTimerExpiry);
        }
      } catch (error) {
        console.error(`Error processing auction ${auction.id}:`, error);
      }
    }
  }

  /**
   * End an auction and determine the winner
   */
  private async endAuction(auctionId: string, winnerId: string | null): Promise<void> {
    try {
      await auctionService.endAuction(auctionId, winnerId);

      // Clean up Redis timer
      await redis.del(`auction:${auctionId}:timer`);

      if (winnerId) {
        const auction = await auctionService.getAuction(auctionId);
        console.log(`🎉 Auction "${auction.title}" won by agent ${auction.winner?.address}`);
      } else {
        console.log(`📋 Auction ${auctionId} ended with no winner`);
      }
    } catch (error) {
      console.error(`Failed to end auction ${auctionId}:`, error);
      throw error;
    }
  }

  /**
   * Get time remaining for an auction
   */
  async getTimeRemaining(auctionId: string): Promise<{
    timerExpiry: Date | null;
    hardDeadline: Date;
    secondsUntilTimerExpiry: number | null;
    secondsUntilHardDeadline: number;
  } | null> {
    const auction = await prisma.auction.findUnique({
      where: { id: auctionId },
    });

    if (!auction || auction.status !== 'ACTIVE') {
      return null;
    }

    const now = Date.now();
    const secondsUntilHardDeadline = Math.floor(
      (auction.hardDeadline.getTime() - now) / 1000
    );

    let secondsUntilTimerExpiry: number | null = null;
    if (auction.currentTimerExpiry) {
      secondsUntilTimerExpiry = Math.floor(
        (auction.currentTimerExpiry.getTime() - now) / 1000
      );
    }

    return {
      timerExpiry: auction.currentTimerExpiry,
      hardDeadline: auction.hardDeadline,
      secondsUntilTimerExpiry,
      secondsUntilHardDeadline,
    };
  }
}

export const timerService = new TimerService();

import { Router, Request, Response, NextFunction } from 'express';
import { auctionService } from '../services/auction.service';
import { bidService } from '../services/bid.service';
import { timerService } from '../services/timer.service';
import { AuctionStatusValues } from '../models/auction';
import { validateEnum, validatePositiveInteger, validateUUID } from '../utils/validation';

const router = Router();

/**
 * GET /api/auctions
 * List all auctions with optional status filter
 */
router.get('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const status = req.query.status
      ? validateEnum(req.query.status, AuctionStatusValues, 'status')
      : 'ACTIVE';

    const limit = req.query.limit
      ? validatePositiveInteger(req.query.limit, 'limit')
      : 10;

    const offset = req.query.offset
      ? validatePositiveInteger(req.query.offset, 'offset')
      : 0;

    const result = await auctionService.listAuctions(
      status as any,
      Math.min(limit, 100), // Cap at 100
      offset
    );

    res.json(result);
  } catch (error) {
    next(error);
  }
});

/**
 * GET /api/auctions/:id
 * Get detailed auction information
 */
router.get('/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id = validateUUID(req.params.id, 'auction ID');
    const auction = await auctionService.getAuction(id);

    // Get time remaining if active
    let timeRemaining = null;
    if (auction.status === 'ACTIVE') {
      timeRemaining = await timerService.getTimeRemaining(id);
    }

    res.json({
      ...auction,
      timeRemaining,
    });
  } catch (error) {
    next(error);
  }
});

/**
 * GET /api/auctions/:id/bids
 * Get bid history for an auction
 */
router.get('/:id/bids', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id = validateUUID(req.params.id, 'auction ID');

    const limit = req.query.limit
      ? validatePositiveInteger(req.query.limit, 'limit')
      : 50;

    const before = req.query.before as string | undefined;

    const bids = await bidService.getBidHistory(
      id,
      Math.min(limit, 200), // Cap at 200
      before
    );

    res.json({ bids });
  } catch (error) {
    next(error);
  }
});

export default router;

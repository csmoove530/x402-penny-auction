import { Router, Request, Response, NextFunction } from 'express';
import { bidService } from '../services/bid.service';
import { requirePayment } from '../x402/middleware';
import { validateUUID } from '../utils/validation';

const router = Router();

/**
 * POST /api/auctions/:id/bid
 * Place a bid on an auction (x402-protected)
 */
router.post(
  '/auctions/:id/bid',
  requirePayment(),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const auctionId = validateUUID(req.params.id, 'auction ID');

      if (!req.paymentProof) {
        throw new Error('Payment proof missing'); // Should not happen if middleware works
      }

      const result = await bidService.placeBid({
        auctionId,
        agentAddress: req.paymentProof.from,
        transactionHash: req.paymentProof.transactionHash,
      });

      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  }
);

export default router;

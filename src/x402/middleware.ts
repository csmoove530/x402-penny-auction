import { Request, Response, NextFunction } from 'express';
import { X402Facilitator, PaymentProof } from './facilitator';
import { mockFacilitator } from './mock-facilitator';
import { config } from '../config';
import { PaymentRequiredError } from '../utils/errors';

// Extend Express Request to include payment proof
declare global {
  namespace Express {
    interface Request {
      paymentProof?: PaymentProof;
    }
  }
}

/**
 * Get the configured facilitator
 */
function getFacilitator(): X402Facilitator {
  if (config.facilitator.type === 'mock') {
    return mockFacilitator;
  }

  // Future: Add other facilitator types
  // if (config.facilitator.type === 'thirdweb') {
  //   return thirdwebFacilitator;
  // }

  throw new Error(`Unknown facilitator type: ${config.facilitator.type}`);
}

/**
 * Middleware to verify x402 payment
 *
 * Checks for X-PAYMENT header and verifies the payment proof.
 * If no payment or invalid payment, returns 402 Payment Required.
 */
export function requirePayment(expectedAmountUSDC?: string) {
  return async (req: Request, res: Response, next: NextFunction) => {
    try {
      const paymentHeader = req.headers['x-payment'] as string | undefined;

      if (!paymentHeader) {
        // No payment provided, return 402 with payment requirements
        throw new PaymentRequiredError('Payment required', {
          version: '1.0',
          amount: expectedAmountUSDC || config.x402.bidAmountUSDC,
          currency: config.x402.currency,
          network: config.x402.network,
          recipient: config.x402.recipientAddress,
          memo: `bid:auction:${req.params.id || 'unknown'}`,
          expires: new Date(Date.now() + 5 * 60 * 1000).toISOString(), // 5 minutes
        });
      }

      // Verify payment
      const facilitator = getFacilitator();
      const proof = await facilitator.verifyPayment(
        paymentHeader,
        expectedAmountUSDC || config.x402.bidAmountUSDC,
        facilitator.getRecipientAddress()
      );

      if (!proof.verified) {
        throw new PaymentRequiredError('Payment verification failed');
      }

      // Attach payment proof to request
      req.paymentProof = proof;

      next();
    } catch (error) {
      next(error);
    }
  };
}

/**
 * Generate x402 payment requirement response
 */
export function generate402Response(auctionId?: string) {
  return {
    error: 'Payment required',
    x402: {
      version: '1.0',
      amount: config.x402.bidAmountUSDC,
      currency: config.x402.currency,
      network: config.x402.network,
      recipient: config.x402.recipientAddress,
      memo: auctionId ? `bid:auction:${auctionId}` : 'payment',
      expires: new Date(Date.now() + 5 * 60 * 1000).toISOString(),
    },
  };
}

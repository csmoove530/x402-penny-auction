import { config } from '../config';

/**
 * x402 Service Manifest
 *
 * This is returned at the root endpoint (/) and /.well-known/x402.json
 * for service discovery by x402scan Composer and other clients.
 */

export interface X402Manifest {
  name: string;
  description: string;
  version: string;
  x402: {
    version: string;
    accepts: string[];
    endpoints: string[];
  };
  endpoints: {
    auctions: string;
    docs?: string;
  };
  pricing?: {
    default: {
      amount: string;
      currency: string;
      network: string;
    };
  };
  recipient?: string;
}

export function getX402Manifest(): X402Manifest {
  return {
    name: 'Penny Auction Tickets',
    description: 'Agent-native penny auctions for scarce concert and sports tickets. Compete with $0.01 bids to win below-market tickets.',
    version: '1.0.0',
    x402: {
      version: '1.0',
      accepts: [`${config.x402.network}:${config.x402.currency}`],
      endpoints: ['/api/auctions/:id/bid'],
    },
    endpoints: {
      auctions: '/api/auctions',
    },
    pricing: {
      default: {
        amount: config.x402.bidAmountUSDC,
        currency: config.x402.currency,
        network: config.x402.network,
      },
    },
    recipient: config.x402.recipientAddress,
  };
}

/**
 * Extended manifest for /.well-known/x402.json
 */
export function getWellKnownManifest() {
  return {
    version: '1.0',
    name: 'Penny Auction Tickets',
    description: 'Agent-native penny auctions for scarce concert and sports tickets',
    pricing: {
      default: {
        amount: config.x402.bidAmountUSDC,
        currency: config.x402.currency,
        network: config.x402.network,
      },
    },
    recipient: config.x402.recipientAddress,
    endpoints: [
      {
        path: '/api/auctions/*/bid',
        method: 'POST',
        price: config.x402.bidAmountUSDC,
        description: 'Place a $0.01 bid on an auction',
      },
    ],
  };
}

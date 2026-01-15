import dotenv from 'dotenv';

dotenv.config();

export const config = {
  server: {
    port: parseInt(process.env.PORT || '3000', 10),
    env: process.env.NODE_ENV || 'development',
  },
  database: {
    url: process.env.DATABASE_URL || 'postgresql://user:pass@localhost:5432/penny_auction',
  },
  redis: {
    url: process.env.REDIS_URL || 'redis://localhost:6379',
  },
  x402: {
    recipientAddress: process.env.X402_RECIPIENT_ADDRESS || '0xYourWalletAddress',
    network: process.env.X402_NETWORK || 'base',
    currency: process.env.X402_CURRENCY || 'USDC',
    bidAmountCents: parseInt(process.env.X402_BID_AMOUNT_CENTS || '1', 10),
    // Convert cents to USDC smallest unit (6 decimals)
    // $0.01 = 10000 USDC units
    bidAmountUSDC: '10000',
  },
  admin: {
    apiKey: process.env.ADMIN_API_KEY || 'your-secret-key-change-in-production',
  },
  facilitator: {
    type: process.env.FACILITATOR_TYPE || 'mock',
    thirdwebClientId: process.env.THIRDWEB_CLIENT_ID,
    thirdwebSecretKey: process.env.THIRDWEB_SECRET_KEY,
  },
} as const;

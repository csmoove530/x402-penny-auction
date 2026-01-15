import express, { Request, Response, NextFunction, Application } from 'express';
import cors from 'cors';
import { config } from './config';
import { connectDatabase, disconnectDatabase } from './config/database';
import { disconnectRedis } from './config/redis';
import { timerService } from './services/timer.service';
import { getX402Manifest, getWellKnownManifest } from './x402/manifest';
import { AppError, PaymentRequiredError } from './utils/errors';
import { generate402Response } from './x402/middleware';

// Import routes
import auctionRoutes from './routes/auctions';
import bidRoutes from './routes/bids';
import adminRoutes from './routes/admin';

const app: Application = express();

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Request logging
app.use((req: Request, res: Response, next: NextFunction) => {
  console.log(`${new Date().toISOString()} ${req.method} ${req.path}`);
  next();
});

/**
 * Root endpoint - x402 service manifest
 */
app.get('/', (req: Request, res: Response) => {
  res.json(getX402Manifest());
});

/**
 * x402 well-known manifest
 */
app.get('/.well-known/x402.json', (req: Request, res: Response) => {
  res.json(getWellKnownManifest());
});

/**
 * Health check
 */
app.get('/health', (req: Request, res: Response) => {
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    version: '1.0.0',
  });
});

// API Routes
app.use('/api/auctions', auctionRoutes);
app.use('/api', bidRoutes); // Bid routes include /api/auctions/:id/bid
app.use('/api/admin', adminRoutes);

/**
 * 404 handler
 */
app.use((req: Request, res: Response) => {
  res.status(404).json({
    error: 'Not found',
    path: req.path,
  });
});

/**
 * Error handler
 */
app.use((err: Error, req: Request, res: Response, next: NextFunction) => {
  console.error('Error:', err);

  // Handle PaymentRequiredError specially
  if (err instanceof PaymentRequiredError) {
    const auctionId = typeof req.params.id === 'string' ? req.params.id : undefined;
    return res.status(402).json({
      error: err.message,
      x402: err.x402Data || generate402Response(auctionId),
    });
  }

  // Handle other AppErrors
  if (err instanceof AppError) {
    return res.status(err.statusCode).json({
      error: err.message,
    });
  }

  // Handle validation errors from Prisma
  if (err.name === 'PrismaClientValidationError') {
    return res.status(400).json({
      error: 'Validation error',
      details: err.message,
    });
  }

  // Generic error
  res.status(500).json({
    error: config.server.env === 'development' ? err.message : 'Internal server error',
  });
});

/**
 * Start server
 */
async function start() {
  try {
    // Connect to database
    await connectDatabase();

    // Start timer check background job
    timerService.startTimerChecks();

    // Start HTTP server
    app.listen(config.server.port, () => {
      console.log('');
      console.log('┌─────────────────────────────────────────────────┐');
      console.log('│  x402 Penny Auction Server                     │');
      console.log('├─────────────────────────────────────────────────┤');
      console.log(`│  Environment: ${config.server.env.padEnd(33)}│`);
      console.log(`│  Port:        ${config.server.port.toString().padEnd(33)}│`);
      console.log(`│  Network:     ${config.x402.network.padEnd(33)}│`);
      console.log(`│  Currency:    ${config.x402.currency.padEnd(33)}│`);
      console.log(`│  Bid Amount:  $0.01 (${config.x402.bidAmountUSDC} ${config.x402.currency})${' '.repeat(11)}│`);
      console.log('├─────────────────────────────────────────────────┤');
      console.log(`│  http://localhost:${config.server.port}                     │`);
      console.log('└─────────────────────────────────────────────────┘');
      console.log('');
      console.log('Endpoints:');
      console.log(`  GET  / - x402 service manifest`);
      console.log(`  GET  /.well-known/x402.json - x402 manifest`);
      console.log(`  GET  /api/auctions - List auctions`);
      console.log(`  GET  /api/auctions/:id - Get auction details`);
      console.log(`  POST /api/auctions/:id/bid - Place bid (x402 protected)`);
      console.log(`  POST /api/admin/auctions - Create auction (admin)`);
      console.log('');
    });
  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
}

/**
 * Graceful shutdown
 */
async function shutdown() {
  console.log('\nShutting down gracefully...');

  timerService.stopTimerChecks();
  await disconnectDatabase();
  await disconnectRedis();

  console.log('Goodbye!');
  process.exit(0);
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);

// Start the server
start();

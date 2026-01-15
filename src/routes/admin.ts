import { Router, Request, Response, NextFunction } from 'express';
import { auctionService } from '../services/auction.service';
import { config } from '../config';
import { UnauthorizedError } from '../utils/errors';
import {
  validateRequired,
  validateDate,
  validatePositiveInteger,
  validateUUID,
} from '../utils/validation';
import { CreateAuctionInput } from '../models/auction';

const router = Router();

/**
 * Middleware to verify admin API key
 */
function requireAdmin(req: Request, res: Response, next: NextFunction) {
  const xAdminKey = req.headers['x-admin-key'];
  const authHeader = req.headers['authorization'];

  const apiKey = xAdminKey || (typeof authHeader === 'string' ? authHeader.replace('Bearer ', '') : undefined);

  if (!apiKey || apiKey !== config.admin.apiKey) {
    return next(new UnauthorizedError('Invalid admin credentials'));
  }

  next();
}

// Apply admin middleware to all routes
router.use(requireAdmin);

/**
 * GET /api/admin/stats
 * Get dashboard statistics
 */
router.get('/stats', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const stats = await auctionService.getStats();
    res.json(stats);
  } catch (error) {
    next(error);
  }
});

/**
 * POST /api/admin/auctions
 * Create a new auction
 */
router.post('/auctions', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const body = req.body;

    validateRequired(body.title, 'title');
    validateRequired(body.description, 'description');
    validateRequired(body.venue, 'venue');
    validateRequired(body.eventDate, 'eventDate');
    validateRequired(body.hardDeadline, 'hardDeadline');
    validateRequired(body.startTime, 'startTime');

    const input: CreateAuctionInput = {
      title: body.title,
      description: body.description,
      venue: body.venue,
      eventDate: validateDate(body.eventDate, 'eventDate'),
      ticketQuantity: validatePositiveInteger(body.ticketDetails?.quantity || body.ticketQuantity, 'ticketQuantity'),
      ticketSection: body.ticketDetails?.section || body.ticketSection || '',
      ticketRow: body.ticketDetails?.row || body.ticketRow || '',
      ticketSeats: body.ticketDetails?.seats || body.ticketSeats || [],
      hardDeadline: validateDate(body.hardDeadline, 'hardDeadline'),
      startTime: validateDate(body.startTime, 'startTime'),
    };

    const auction = await auctionService.createAuction(input);
    res.status(201).json(auction);
  } catch (error) {
    next(error);
  }
});

/**
 * PATCH /api/admin/auctions/:id
 * Update an auction (only DRAFT status)
 */
router.patch('/auctions/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id = validateUUID(req.params.id, 'auction ID');
    const body = req.body;

    const input: any = {};

    if (body.title) input.title = body.title;
    if (body.description) input.description = body.description;
    if (body.venue) input.venue = body.venue;
    if (body.eventDate) input.eventDate = validateDate(body.eventDate, 'eventDate');
    if (body.hardDeadline) input.hardDeadline = validateDate(body.hardDeadline, 'hardDeadline');
    if (body.startTime) input.startTime = validateDate(body.startTime, 'startTime');

    if (body.ticketDetails || body.ticketQuantity !== undefined) {
      if (body.ticketDetails?.quantity || body.ticketQuantity)
        input.ticketQuantity = validatePositiveInteger(
          body.ticketDetails?.quantity || body.ticketQuantity,
          'ticketQuantity'
        );
      if (body.ticketDetails?.section || body.ticketSection)
        input.ticketSection = body.ticketDetails?.section || body.ticketSection;
      if (body.ticketDetails?.row || body.ticketRow)
        input.ticketRow = body.ticketDetails?.row || body.ticketRow;
      if (body.ticketDetails?.seats || body.ticketSeats)
        input.ticketSeats = body.ticketDetails?.seats || body.ticketSeats;
    }

    const auction = await auctionService.updateAuction(id, input);
    res.json(auction);
  } catch (error) {
    next(error);
  }
});

/**
 * POST /api/admin/auctions/:id/activate
 * Activate an auction (move from DRAFT to ACTIVE)
 */
router.post('/auctions/:id/activate', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id = validateUUID(req.params.id, 'auction ID');
    const auction = await auctionService.activateAuction(id);
    res.json(auction);
  } catch (error) {
    next(error);
  }
});

/**
 * POST /api/admin/auctions/:id/cancel
 * Cancel an auction
 */
router.post('/auctions/:id/cancel', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id = validateUUID(req.params.id, 'auction ID');
    const auction = await auctionService.cancelAuction(id);
    res.json(auction);
  } catch (error) {
    next(error);
  }
});

export default router;

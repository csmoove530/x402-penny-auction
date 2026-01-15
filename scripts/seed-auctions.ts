/**
 * Seed script to create sample auctions for testing
 *
 * Usage:
 *   npm run dev
 *   # In another terminal:
 *   npx ts-node scripts/seed-auctions.ts
 */

import fetch from 'node-fetch';

const API_BASE = 'http://localhost:3000';
const ADMIN_KEY = 'dev-admin-key-change-in-production';

interface AuctionData {
  title: string;
  description: string;
  venue: string;
  eventDate: Date;
  ticketQuantity: number;
  ticketSection: string;
  ticketRow: string;
  ticketSeats: string[];
  hardDeadline: Date;
  startTime: Date;
}

const sampleAuctions: AuctionData[] = [
  {
    title: 'Taylor Swift Eras Tour - 2 Premium Tickets',
    description: 'Two tickets to Taylor Swift\'s Eras Tour at SoFi Stadium. Section 142, Row AA, Seats 1-2. Perfect view of the stage!',
    venue: 'SoFi Stadium, Los Angeles',
    eventDate: new Date('2025-03-15T20:00:00Z'),
    ticketQuantity: 2,
    ticketSection: '142',
    ticketRow: 'AA',
    ticketSeats: ['1', '2'],
    hardDeadline: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days from now
    startTime: new Date(),
  },
  {
    title: 'Super Bowl LIX - 2 Tickets',
    description: 'Two tickets to Super Bowl LIX in New Orleans. Lower bowl section with amazing views.',
    venue: 'Caesars Superdome, New Orleans',
    eventDate: new Date('2025-02-09T18:30:00Z'),
    ticketQuantity: 2,
    ticketSection: '142',
    ticketRow: 'AA',
    ticketSeats: ['1', '2'],
    hardDeadline: new Date(Date.now() + 20 * 24 * 60 * 60 * 1000), // 20 days from now
    startTime: new Date(),
  },
  {
    title: 'NBA Finals Game 7 - 4 Tickets',
    description: 'Four courtside tickets to NBA Finals Game 7. Once-in-a-lifetime experience!',
    venue: 'TBD Arena',
    eventDate: new Date('2025-06-20T20:00:00Z'),
    ticketQuantity: 4,
    ticketSection: 'Courtside',
    ticketRow: 'A',
    ticketSeats: ['1', '2', '3', '4'],
    hardDeadline: new Date(Date.now() + 45 * 24 * 60 * 60 * 1000), // 45 days from now
    startTime: new Date(),
  },
  {
    title: 'Coachella Weekend 1 - 2 VIP Passes',
    description: 'Two VIP passes for Coachella Weekend 1. Access to all stages, VIP lounges, and premium viewing areas.',
    venue: 'Empire Polo Club, Indio',
    eventDate: new Date('2025-04-11T12:00:00Z'),
    ticketQuantity: 2,
    ticketSection: 'VIP',
    ticketRow: 'N/A',
    ticketSeats: ['Pass 1', 'Pass 2'],
    hardDeadline: new Date(Date.now() + 25 * 24 * 60 * 60 * 1000), // 25 days from now
    startTime: new Date(),
  },
];

async function createAuction(auction: AuctionData): Promise<any> {
  const response = await fetch(`${API_BASE}/api/admin/auctions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Admin-Key': ADMIN_KEY,
    },
    body: JSON.stringify(auction),
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`Failed to create auction: ${error}`);
  }

  return response.json();
}

async function activateAuction(auctionId: string): Promise<any> {
  const response = await fetch(`${API_BASE}/api/admin/auctions/${auctionId}/activate`, {
    method: 'POST',
    headers: {
      'X-Admin-Key': ADMIN_KEY,
    },
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`Failed to activate auction: ${error}`);
  }

  return response.json();
}

async function main() {
  console.log('🎫 Seeding sample auctions...\n');

  for (const auction of sampleAuctions) {
    try {
      console.log(`Creating: ${auction.title}`);
      const created = await createAuction(auction);
      console.log(`✓ Created auction ${created.id}`);

      console.log(`Activating auction ${created.id}...`);
      await activateAuction(created.id);
      console.log(`✓ Activated auction ${created.id}\n`);
    } catch (error) {
      console.error(`✗ Error:`, error.message);
    }
  }

  console.log('✅ Seeding complete!');
  console.log('\nView auctions at: http://localhost:3000/api/auctions');
}

main().catch(console.error);

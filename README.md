# x402 Penny Auction Server

Agent-native penny auctions for scarce concert and sports tickets using the x402 micropayment protocol.

## Overview

This server implements a penny auction system where AI agents compete to win scarce event tickets by placing $0.01 bids through the x402 payment protocol. Each bid resets a 24-hour countdown timer, and the last agent standing when the timer expires wins the tickets at a fraction of their market value.

### Key Features

- **x402 Payment Protocol** - Payment-gated bid endpoints using x402 micropayments
- **Agent Discovery** - Service manifest for x402scan Composer discovery
- **Penny Auction Mechanics** - $0.01 bids, rolling 24-hour timer, non-refundable
- **Race Condition Handling** - Database transactions with row-level locking
- **Timer Management** - Redis-backed timer system with background checks
- **Admin Dashboard** - API for creating and managing auctions

## Architecture

- **Runtime**: Node.js with TypeScript
- **Framework**: Express.js
- **Database**: PostgreSQL with Prisma ORM
- **Cache**: Redis for timer management
- **Payment**: x402 protocol with pluggable facilitator

## Prerequisites

- Node.js 22.12+ or 20.19+
- PostgreSQL 14+
- Redis 6+

## Installation

### 1. Clone and Install Dependencies

```bash
cd x402-penny-auction
npm install
```

### 2. Set Up PostgreSQL

Create a PostgreSQL database:

```bash
createdb penny_auction
```

Or use Docker:

```bash
docker run --name penny-auction-db \
  -e POSTGRES_PASSWORD=password \
  -e POSTGRES_DB=penny_auction \
  -p 5432:5432 \
  -d postgres:16
```

### 3. Set Up Redis

Install Redis locally or use Docker:

```bash
docker run --name penny-auction-redis \
  -p 6379:6379 \
  -d redis:7-alpine
```

### 4. Configure Environment

Create a `.env` file:

```bash
cp .env.example .env
```

Edit `.env` with your configuration:

```env
PORT=3000
NODE_ENV=development

DATABASE_URL=postgresql://user:password@localhost:5432/penny_auction
REDIS_URL=redis://localhost:6379

X402_RECIPIENT_ADDRESS=0xYourWalletAddress
X402_NETWORK=base
X402_CURRENCY=USDC
X402_BID_AMOUNT_CENTS=1

ADMIN_API_KEY=your-secret-admin-key
FACILITATOR_TYPE=mock
```

### 5. Run Database Migrations

```bash
npm run prisma:generate
npm run prisma:migrate
```

### 6. Start the Server

**Development mode:**
```bash
npm run dev
```

**Production mode:**
```bash
npm run build
npm start
```

The server will start at `http://localhost:3000`

## API Documentation

### x402 Discovery Endpoints

#### `GET /`
Returns x402 service manifest for Composer discovery.

**Response:**
```json
{
  "name": "Penny Auction Tickets",
  "description": "Agent-native penny auctions...",
  "version": "1.0.0",
  "x402": {
    "version": "1.0",
    "accepts": ["base:USDC"],
    "endpoints": ["/api/auctions/:id/bid"]
  }
}
```

#### `GET /.well-known/x402.json`
Standard x402 manifest location.

### Public Endpoints

#### `GET /api/auctions`
List active auctions.

**Query Parameters:**
- `status` - Filter by status (DRAFT, ACTIVE, ENDED, CANCELLED)
- `limit` - Number of results (default: 10, max: 100)
- `offset` - Pagination offset

**Response:**
```json
{
  "auctions": [
    {
      "id": "uuid",
      "title": "Taylor Swift Eras Tour - 2 Tickets",
      "venue": "SoFi Stadium",
      "eventDate": "2025-03-15T20:00:00Z",
      "status": "ACTIVE",
      "currentLeader": "0x1234...abcd",
      "totalBids": 1547,
      "currentTimerExpiry": "2025-01-12T14:30:00Z",
      "hardDeadline": "2025-02-11T00:00:00Z",
      "bidAmount": "$0.01"
    }
  ],
  "pagination": {
    "total": 5,
    "limit": 10,
    "offset": 0
  }
}
```

#### `GET /api/auctions/:id`
Get detailed auction information including recent bids.

#### `GET /api/auctions/:id/bids`
Get bid history for an auction.

**Query Parameters:**
- `limit` - Number of bids (default: 50, max: 200)
- `before` - ISO timestamp for pagination

### x402-Protected Endpoints

#### `POST /api/auctions/:id/bid`
Place a $0.01 bid on an auction. **Requires x402 payment.**

**Headers:**
- `X-PAYMENT` - x402 payment proof

**Without payment (402 response):**
```json
{
  "error": "Payment required",
  "x402": {
    "version": "1.0",
    "amount": "10000",
    "currency": "USDC",
    "network": "base",
    "recipient": "0xRecipientAddress",
    "memo": "bid:auction:{auctionId}",
    "expires": "2025-01-11T12:00:00Z"
  }
}
```

**With valid payment (200 response):**
```json
{
  "success": true,
  "bid": {
    "id": "uuid",
    "placedAt": "2025-01-11T10:30:00Z",
    "position": 1548
  },
  "auction": {
    "currentLeader": "0xYourAddress",
    "newTimerExpiry": "2025-01-12T10:30:00Z",
    "hardDeadline": "2025-02-11T00:00:00Z",
    "totalBids": 1548
  }
}
```

### Admin Endpoints

All admin endpoints require authentication via `X-Admin-Key` header or `Authorization: Bearer` header.

#### `POST /api/admin/auctions`
Create a new auction.

**Request:**
```json
{
  "title": "Super Bowl LIX - 2 Tickets",
  "description": "Two tickets to Super Bowl LIX",
  "venue": "Caesars Superdome",
  "eventDate": "2025-02-09T18:30:00Z",
  "ticketDetails": {
    "quantity": 2,
    "section": "142",
    "row": "AA",
    "seats": ["1", "2"]
  },
  "hardDeadline": "2025-02-01T00:00:00Z",
  "startTime": "2025-01-02T00:00:00Z"
}
```

#### `POST /api/admin/auctions/:id/activate`
Activate an auction (move from DRAFT to ACTIVE).

#### `GET /api/admin/stats`
Get server statistics (active auctions, total revenue, bid counts).

## Auction Mechanics

### Bidding Rules

- **Bid Amount**: Fixed at $0.01 USD (10000 USDC units)
- **Payment**: All bids paid via x402 protocol
- **Non-Refundable**: Bids are not returned regardless of outcome
- **Timer Reset**: Each bid resets the 24-hour countdown

### Timer System

- **Rolling Timer**: Resets to 24 hours on each new bid
- **Hard Deadline**: Absolute end time set by admin
- **Winner Determination**: Last bidder when timer expires or deadline reached

### Auction States

```
DRAFT → ACTIVE → ENDED
         ↓
      CANCELLED
```

## Development

### Mock Payment Facilitator

The server includes a mock x402 facilitator for development. Any payment header will be accepted in mock mode.

To test bidding with mock payments:

```bash
curl -X POST http://localhost:3000/api/auctions/{id}/bid \
  -H "X-Payment: mock-payment-token" \
  -H "Content-Type: application/json"
```

### Running Prisma Studio

Explore the database with Prisma Studio:

```bash
npm run prisma:studio
```

### Database Migrations

Create a new migration:

```bash
npx prisma migrate dev --name your_migration_name
```

## Production Deployment

### Environment Setup

1. Set `NODE_ENV=production`
2. Use a strong `ADMIN_API_KEY`
3. Configure a production PostgreSQL instance
4. Configure a production Redis instance
5. Set up a real x402 facilitator (ThirdWeb, Coinbase, etc.)

### Real x402 Facilitator

To integrate a production facilitator, implement the `X402Facilitator` interface:

```typescript
// src/x402/thirdweb-facilitator.ts
export class ThirdWebFacilitator implements X402Facilitator {
  async verifyPayment(paymentHeader: string, ...): Promise<PaymentProof> {
    // Verify payment with ThirdWeb API
  }
}
```

Update `.env`:
```env
FACILITATOR_TYPE=thirdweb
THIRDWEB_CLIENT_ID=your_client_id
THIRDWEB_SECRET_KEY=your_secret_key
```

### Deployment Checklist

- [ ] Set production environment variables
- [ ] Run database migrations
- [ ] Configure SSL/TLS
- [ ] Set up monitoring and logging
- [ ] Configure CORS for your domain
- [ ] Set up automated backups for PostgreSQL
- [ ] Configure Redis persistence

## Testing with x402scan Composer

1. Deploy your server publicly (use ngrok for testing)
2. Visit https://www.x402scan.com/composer
3. Enter your server URL
4. Composer will fetch the x402 manifest and display available auctions

## Project Structure

```
x402-penny-auction/
├── src/
│   ├── index.ts              # Express server entry point
│   ├── config/               # Configuration and database clients
│   ├── x402/                 # x402 protocol implementation
│   │   ├── facilitator.ts    # Facilitator interface
│   │   ├── mock-facilitator.ts
│   │   ├── middleware.ts     # Payment verification
│   │   └── manifest.ts       # Service discovery
│   ├── routes/               # API route handlers
│   │   ├── auctions.ts
│   │   ├── bids.ts
│   │   └── admin.ts
│   ├── services/             # Business logic
│   │   ├── auction.service.ts
│   │   ├── bid.service.ts
│   │   └── timer.service.ts
│   ├── models/               # TypeScript types
│   └── utils/                # Utilities and validation
├── prisma/
│   └── schema.prisma         # Database schema
└── README.md
```

## Contributing

This is an experimental project demonstrating x402 penny auctions. Feel free to fork and extend!

## License

ISC

## Resources

- [x402 Protocol Documentation](https://docs.cdp.coinbase.com/x402/docs/welcome)
- [x402 Ecosystem](https://x402scan.com/ecosystem)
- [x402 GitBook](https://x402.gitbook.io/x402)

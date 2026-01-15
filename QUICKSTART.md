# Quick Start Guide

Get the x402 Penny Auction Server running in 5 minutes!

## Prerequisites Check

Make sure you have these installed:
- Node.js 22.12+ (check with `node --version`)
- PostgreSQL (check with `psql --version`)
- Redis (check with `redis-cli ping`)

## Quick Setup

### 1. Install Dependencies

```bash
npm install
```

### 2. Start PostgreSQL and Redis

**Option A: Using Docker (Recommended)**

```bash
# Start PostgreSQL
docker run --name penny-auction-db \
  -e POSTGRES_PASSWORD=password \
  -e POSTGRES_DB=penny_auction \
  -p 5432:5432 \
  -d postgres:16

# Start Redis
docker run --name penny-auction-redis \
  -p 6379:6379 \
  -d redis:7-alpine
```

**Option B: Using Local Installation**

Make sure PostgreSQL and Redis are running on their default ports.

### 3. Run Database Setup

```bash
# Generate Prisma client
npm run prisma:generate

# Run migrations
npm run prisma:migrate
```

When prompted for a migration name, enter: `init`

### 4. Start the Server

```bash
npm run dev
```

You should see:

```
┌─────────────────────────────────────────────────┐
│  x402 Penny Auction Server                     │
├─────────────────────────────────────────────────┤
│  Environment: development                       │
│  Port:        3000                              │
│  Network:     base                              │
│  Currency:    USDC                              │
│  Bid Amount:  $0.01 (10000 USDC)               │
├─────────────────────────────────────────────────┤
│  http://localhost:3000                          │
└─────────────────────────────────────────────────┘
```

### 5. Create Sample Auctions

In a new terminal:

```bash
cd x402-penny-auction
export PATH="$HOME/nodejs/bin:$PATH"
npx ts-node scripts/seed-auctions.ts
```

## Test the Server

### View x402 Manifest

```bash
curl http://localhost:3000/
```

### List Active Auctions

```bash
curl http://localhost:3000/api/auctions
```

### Get Auction Details

```bash
curl http://localhost:3000/api/auctions/{AUCTION_ID}
```

### Place a Mock Bid

```bash
curl -X POST http://localhost:3000/api/auctions/{AUCTION_ID}/bid \
  -H "X-Payment: mock-payment-test" \
  -H "Content-Type: application/json"
```

## Admin Operations

All admin endpoints require the `X-Admin-Key` header.

Default admin key (development): `dev-admin-key-change-in-production`

### Create an Auction

```bash
curl -X POST http://localhost:3000/api/admin/auctions \
  -H "X-Admin-Key: dev-admin-key-change-in-production" \
  -H "Content-Type: application/json" \
  -d '{
    "title": "My Concert - 2 Tickets",
    "description": "Two amazing tickets",
    "venue": "The Stadium",
    "eventDate": "2025-06-01T20:00:00Z",
    "ticketQuantity": 2,
    "ticketSection": "A",
    "ticketRow": "1",
    "ticketSeats": ["1", "2"],
    "hardDeadline": "2025-05-01T00:00:00Z",
    "startTime": "2025-01-15T00:00:00Z"
  }'
```

### Activate an Auction

```bash
curl -X POST http://localhost:3000/api/admin/auctions/{AUCTION_ID}/activate \
  -H "X-Admin-Key: dev-admin-key-change-in-production"
```

### Get Stats

```bash
curl http://localhost:3000/api/admin/stats \
  -H "X-Admin-Key: dev-admin-key-change-in-production"
```

## Explore the Database

Open Prisma Studio to view and edit data:

```bash
npm run prisma:studio
```

Opens at: http://localhost:5555

## Troubleshooting

### "Command not found: npm"

Make sure Node.js is in your PATH:

```bash
export PATH="$HOME/nodejs/bin:$PATH"
```

### "Connection refused" from PostgreSQL

Check if PostgreSQL is running:

```bash
docker ps | grep penny-auction-db
# or
pg_isready
```

### "Connection refused" from Redis

Check if Redis is running:

```bash
docker ps | grep penny-auction-redis
# or
redis-cli ping
```

### Prisma errors

Regenerate the Prisma client:

```bash
npm run prisma:generate
```

## Next Steps

- Read the full [README.md](README.md) for detailed API documentation
- Check out the [PRD](../../Documents/Cuy's Personal Vault/x402 Penny Ticket Auction Server PRD.md) for architecture details
- Deploy to production with a real x402 facilitator
- Add your server to [x402scan](https://x402scan.com/ecosystem)

## Development Tips

- Use `npm run dev` for hot-reload development
- Check logs for bid events and timer expirations
- Monitor Redis with `redis-cli MONITOR`
- View database with `npm run prisma:studio`

## Clean Slate

To reset everything:

```bash
# Drop and recreate database
npm run prisma:migrate reset

# Clear Redis
redis-cli FLUSHALL
```

Happy auctioning! 🎫

#!/bin/bash

# Dependency check script for x402 Penny Auction Server

echo "🔍 Checking dependencies for x402 Penny Auction Server..."
echo ""

# Check Node.js
if command -v node &> /dev/null; then
    NODE_VERSION=$(node --version)
    echo "✓ Node.js: $NODE_VERSION"
else
    echo "✗ Node.js: Not found"
    echo "  Please install Node.js 22.12+ or use: export PATH=\"\$HOME/nodejs/bin:\$PATH\""
fi

# Check npm
if command -v npm &> /dev/null; then
    NPM_VERSION=$(npm --version)
    echo "✓ npm: $NPM_VERSION"
else
    echo "✗ npm: Not found"
fi

# Check PostgreSQL
if command -v psql &> /dev/null; then
    PG_VERSION=$(psql --version | awk '{print $3}')
    echo "✓ PostgreSQL: $PG_VERSION"
elif docker ps &> /dev/null; then
    if docker ps | grep -q "penny-auction-db"; then
        echo "✓ PostgreSQL: Running in Docker (penny-auction-db)"
    else
        echo "⚠ PostgreSQL: Not running (use Docker)"
    fi
else
    echo "✗ PostgreSQL: Not found"
    echo "  Run: docker run --name penny-auction-db -e POSTGRES_PASSWORD=password -e POSTGRES_DB=penny_auction -p 5432:5432 -d postgres:16"
fi

# Check Redis
if command -v redis-cli &> /dev/null; then
    if redis-cli ping &> /dev/null; then
        echo "✓ Redis: Running"
    else
        echo "⚠ Redis: Not running"
    fi
elif docker ps &> /dev/null; then
    if docker ps | grep -q "penny-auction-redis"; then
        echo "✓ Redis: Running in Docker (penny-auction-redis)"
    else
        echo "⚠ Redis: Not running (use Docker)"
        echo "  Run: docker run --name penny-auction-redis -p 6379:6379 -d redis:7-alpine"
    fi
else
    echo "✗ Redis: Not found"
fi

echo ""
echo "📋 Next steps:"
echo "  1. npm install"
echo "  2. npm run prisma:generate"
echo "  3. npm run prisma:migrate (enter 'init' as migration name)"
echo "  4. npm run dev"
echo ""
echo "See QUICKSTART.md for detailed setup instructions"

# Docker Setup Guide

This guide explains how to run the NL-to-SQL application using Docker and Docker Compose.

## Prerequisites

- Docker installed on your system
- Docker Compose installed on your system
- Your API keys (Sarvam, Anthropic, or Ollama configured)

## Quick Start

1. **Copy the environment file**
   ```bash
   cp .env.example .env
   ```

2. **Edit the .env file and add your API keys**
   ```bash
   # Update these values in .env:
   SARVAM_API_KEY=your_actual_api_key
   # or
   ANTHROPIC_API_KEY=your_actual_api_key
   ```

3. **Build and start the services**
   ```bash
   docker-compose up --build
   ```

4. **The application will be available at:**
   - Application: http://localhost:3000
   - PostgreSQL: localhost:5432

## Services

The Docker Compose setup includes:

- **postgres**: PostgreSQL 15 database
  - Port: 5432
  - User: postgres
  - Password: postgres
  - Database: postgres
  - Data persisted in Docker volume `postgres_data`

- **app**: NL-to-SQL application
  - Port: 3000
  - Automatically connects to the postgres service
  - Environment variables loaded from .env file

## Database Initialization

On first startup, PostgreSQL automatically:

1. Creates the `symbols_fundamentals` table with the following structure:
   - Stock exchange and symbol information
   - Trading data (52W high/low, current price, volume, etc.)
   - Technical indicators (RSI, SMA50, SMA200, etc.)
   - Fundamental metrics (PE ratio, market cap, revenue, margins, etc.)
   - Financial ratios (debt ratios, ROE, ROA, etc.)
   - Complete raw JSON data in a JSONB column for flexible querying

2. Loads data from `symbols_fundamentals.json` into the table
   - All data is parsed and stored in appropriate typed columns
   - Original JSON is preserved in the `raw_data` JSONB column
   - Indexes are created on commonly queried columns (symbol, exchange, sector, industry)

The initialization scripts are located in `docker-entrypoint-initdb.d/` and run automatically when the database is first created.

## Useful Commands

### Start services in detached mode
```bash
docker-compose up -d
```

### Stop services
```bash
docker-compose down
```

### Stop services and remove volumes (deletes database data)
```bash
docker-compose down -v
```

### View logs
```bash
# All services
docker-compose logs -f

# Specific service
docker-compose logs -f app
docker-compose logs -f postgres
```

### Rebuild after code changes
```bash
docker-compose up --build
```

### Execute commands in running containers
```bash
# Access PostgreSQL CLI
docker-compose exec postgres psql -U postgres -d postgres

# Access app container shell
docker-compose exec app sh
```

### Query the symbols_fundamentals table
```bash
# Connect to PostgreSQL and run queries
docker-compose exec postgres psql -U postgres -d postgres

# Example queries:
# Count total records
SELECT COUNT(*) FROM symbols_fundamentals;

# Find stocks by sector
SELECT symbol, tv_sector, tv_current_price, tv_pe_ratio
FROM symbols_fundamentals
WHERE tv_sector = 'Technology';

# Get top 10 stocks by market cap
SELECT symbol, tv_sector, tv_market_cap_cr, tv_current_price
FROM symbols_fundamentals
ORDER BY tv_market_cap_cr DESC NULLS LAST
LIMIT 10;

# Query using JSONB column for flexible access
SELECT symbol, raw_data->'TV_Industry' AS industry
FROM symbols_fundamentals
LIMIT 5;
```

## Environment Variables

The docker-compose.yml is configured to read from your .env file. Key variables:

- `AI_PROVIDER`: Choose between "sarvam", "ollama", or "anthropic"
- `SARVAM_API_KEY`: Your Sarvam AI API key
- `ANTHROPIC_API_KEY`: Your Anthropic Claude API key
- Database connection is automatically configured to use the postgres service

## Database Connection

When running in Docker, the application automatically connects to the PostgreSQL container using:
- Host: `postgres` (Docker service name)
- Port: 5432
- User: postgres
- Password: postgres
- Database: postgres

## Troubleshooting

### Port already in use
If port 3000 or 5432 is already in use, you can change it in docker-compose.yml:
```yaml
ports:
  - "8080:3000"  # Change 8080 to any available port
```

### Database connection issues
Make sure the postgres service is healthy before the app starts. The docker-compose.yml includes a health check and dependency configuration.

### Rebuilding after dependency changes
If you modify package.json, rebuild the image:
```bash
docker-compose build --no-cache
docker-compose up
```

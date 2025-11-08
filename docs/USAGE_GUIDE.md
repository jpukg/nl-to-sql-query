# Usage Guide - Natural Language to SQL

Your system is now configured with Sarvam AI (using the free `sarvam-m` model).

## Quick Start

### Option 1: Single Query (Command Line)
```bash
yarn query "your question here"
```

Examples:
```bash
yarn query "Show me top 10 stocks with BUY signal"
yarn query "Find stocks with PE ratio less than 20"
yarn query "What are the highest market cap stocks?"
```

### Option 2: Interactive Mode
```bash
yarn query
```

Then type your questions one by one. Type `exit` to quit.

### Option 3: REST API Server
```bash
yarn dev
```

Then use the API at `http://localhost:3000`:
```bash
curl -X POST http://localhost:3000/query \
  -H "Content-Type: application/json" \
  -d '{"query": "Show me top 5 stocks with BUY signal"}'
```

## Example Queries for Your Stock Database

Based on your `symbols_fundamentals` table, here are queries business users can ask:

### Investment Signals
- "Show me all stocks with BUY signal"
- "How many stocks have HOLD signal?"
- "Find stocks with investment signal reasons mentioning 'undervalued'"

### Valuation Metrics
- "Show me stocks with PE ratio less than 15"
- "Find stocks with high ROE (above 20%)"
- "What stocks have the best PB ratio?"

### Market Analysis
- "Show me top 10 stocks by market cap"
- "Find stocks in the low zone of their 52-week range"
- "What are the most expensive stocks by current price?"

### Financial Health
- "Show me stocks with low debt level"
- "Find profitable companies with high net margin"
- "Which stocks have the best debt to equity ratio?"

### Sector Analysis
- "Show me all stocks in the Technology Services sector"
- "What's the average PE ratio by sector?"
- "Find the best performing stocks in each industry"

### Complex Queries
- "Find undervalued stocks with BUY signal and low debt"
- "Show me stocks with PE below 20, ROE above 15, and current ratio above 1.5"
- "What stocks are near their 52-week low and have a BUY signal?"

## Switching AI Providers

You can switch between AI providers by editing the `.env` file:

### Use Sarvam AI (Current - Free)
```env
AI_PROVIDER=sarvam
SARVAM_MODEL=sarvam-m
```

Other Sarvam models: `gemma-4b`, `gemma-12b`

### Use Ollama (Local - Free)
```env
AI_PROVIDER=ollama
OLLAMA_MODEL=llama3.1
```

Make sure Ollama is running: `ollama serve`

### Use Anthropic Claude (Paid)
```env
AI_PROVIDER=anthropic
```

## Tips for Best Results

1. **Be specific**: Instead of "show stocks", say "show me the top 10 stocks by market cap"
2. **Use exact column concepts**: The AI knows about PE ratio, market cap, sector, etc.
3. **Combine criteria**: "Find stocks with PE < 15 AND ROE > 10 AND BUY signal"
4. **Ask for sorting**: "Show me stocks ordered by market cap descending"
5. **Limit results**: "Show me 20 stocks..." (default is 100)

## Safety Features

The system prevents:
- INSERT, UPDATE, DELETE operations
- DROP, TRUNCATE, ALTER statements
- Multiple query execution
- SQL injection attempts

Only SELECT queries are allowed!

## Column Reference

Your `symbols_fundamentals` table has these key columns:
- `symbol` - Stock ticker
- `tv_current_price` - Current stock price
- `tv_pe_ratio` - Price to Earnings ratio
- `tv_market_cap_cr` - Market cap in crores
- `tv_roe_pct` - Return on Equity %
- `tv_sector` - Business sector
- `tv_industry` - Industry category
- `investment_signal` - BUY/HOLD/SELL
- `debt_level` - Low/Medium/High
- `valuation_score` - Score 1-5
- And many more financial metrics!

## Troubleshooting

### "Could not generate SQL query"
- Check your internet connection
- Verify Sarvam API key is correct
- Try rephrasing your question

### "No results found"
- The query worked but no data matches
- Try broader criteria
- Check exact values (e.g., "Low" not "low" for debt_level)

### "Database connection failed"
- Verify PostgreSQL is running
- Check credentials in `.env` file

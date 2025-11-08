import express, { Request, Response } from 'express';
import * as dotenv from 'dotenv';
import { testConnection } from './config/database';
import { queryDatabase } from './index';
import { getDatabaseSchema, formatSchemaForPrompt } from './utils/schemaIntrospection';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(express.json());

// CORS middleware (adjust origins as needed for production)
app.use((req, res, next) => {
  res.header('Access-Control-Allow-Origin', '*');
  res.header('Access-Control-Allow-Headers', 'Content-Type');
  res.header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  if (req.method === 'OPTIONS') {
    return res.sendStatus(200);
  }
  next();
});

// Health check endpoint
app.get('/health', async (req: Request, res: Response) => {
  const isConnected = await testConnection();
  res.json({
    status: isConnected ? 'healthy' : 'unhealthy',
    database: isConnected ? 'connected' : 'disconnected',
    timestamp: new Date().toISOString(),
  });
});

// Get database schema endpoint
app.get('/schema', async (req: Request, res: Response) => {
  try {
    const schema = await getDatabaseSchema();
    res.json({
      success: true,
      schema,
      formatted: formatSchemaForPrompt(schema),
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    });
  }
});

// Natural language query endpoint
app.post('/query', async (req: Request, res: Response) => {
  try {
    const { query } = req.body;

    if (!query || typeof query !== 'string') {
      return res.status(400).json({
        success: false,
        error: 'Query parameter is required and must be a string',
      });
    }

    console.log(`Received query: "${query}"`);

    const result = await queryDatabase(query);

    res.json(result);
  } catch (error) {
    console.error('Error processing query:', error);
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    });
  }
});

// Root endpoint with API documentation
app.get('/', (req: Request, res: Response) => {
  res.json({
    name: 'Natural Language to SQL API',
    version: '1.0.0',
    endpoints: {
      'GET /health': 'Check API and database health',
      'GET /schema': 'Get database schema information',
      'POST /query': 'Execute natural language query (body: { "query": "your question" })',
    },
    example: {
      endpoint: 'POST /query',
      body: {
        query: 'Show me all customers from New York',
      },
    },
  });
});

// Start server
async function startServer() {
  try {
    console.log('Testing database connection...');
    const isConnected = await testConnection();

    if (!isConnected) {
      console.error('Failed to connect to database. Please check your .env configuration.');
      process.exit(1);
    }

    app.listen(PORT, () => {
      console.log(`\n✓ Server is running on http://localhost:${PORT}`);
      console.log(`\nAPI Endpoints:`);
      console.log(`  GET  http://localhost:${PORT}/health`);
      console.log(`  GET  http://localhost:${PORT}/schema`);
      console.log(`  POST http://localhost:${PORT}/query`);
      console.log(`\nExample usage:`);
      console.log(`  curl -X POST http://localhost:${PORT}/query \\`);
      console.log(`       -H "Content-Type: application/json" \\`);
      console.log(`       -d '{"query": "Show me all customers"}'`);
    });
  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
}

startServer();

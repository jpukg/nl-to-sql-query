import Anthropic from '@anthropic-ai/sdk';
import OpenAI from 'openai';
import * as dotenv from 'dotenv';
import { getDatabaseSchema, formatSchemaForPrompt } from '../utils/schemaIntrospection';

dotenv.config();

const AI_PROVIDER = process.env.AI_PROVIDER || 'sarvam';

// Initialize AI clients based on provider
let anthropic: Anthropic | null = null;
let openaiClient: OpenAI | null = null;

if (AI_PROVIDER === 'anthropic') {
  anthropic = new Anthropic({
    apiKey: process.env.ANTHROPIC_API_KEY,
  });
} else if (AI_PROVIDER === 'sarvam') {
  openaiClient = new OpenAI({
    apiKey: process.env.SARVAM_API_KEY,
    baseURL: process.env.SARVAM_BASE_URL || 'https://api.sarvam.ai/v1',
  });
} else if (AI_PROVIDER === 'ollama') {
  openaiClient = new OpenAI({
    apiKey: 'ollama', // Ollama doesn't need a real API key
    baseURL: process.env.OLLAMA_BASE_URL || 'http://localhost:11434/v1',
  });
}

export interface SQLResponse {
  sql: string;
  explanation: string;
  isValid: boolean;
  error?: string;
}

async function callAnthropicAPI(systemPrompt: string, userPrompt: string): Promise<string> {
  if (!anthropic) {
    throw new Error('Anthropic client not initialized');
  }

  const message = await anthropic.messages.create({
    model: 'claude-sonnet-4-5-20250929',
    max_tokens: 1024,
    system: systemPrompt,
    messages: [
      {
        role: 'user',
        content: userPrompt,
      },
    ],
  });

  return message.content[0].type === 'text' ? message.content[0].text : '';
}

async function callOpenAICompatibleAPI(systemPrompt: string, userPrompt: string): Promise<string> {
  if (!openaiClient) {
    throw new Error('OpenAI-compatible client not initialized');
  }

  const model = AI_PROVIDER === 'ollama'
    ? (process.env.OLLAMA_MODEL || 'llama3.1')
    : (process.env.SARVAM_MODEL || 'gpt-4o-mini');

  const response = await openaiClient.chat.completions.create({
    model: model,
    messages: [
      {
        role: 'system',
        content: systemPrompt,
      },
      {
        role: 'user',
        content: userPrompt,
      },
    ],
    temperature: 0.1,
    max_tokens: 1024,
  });

  return response.choices[0]?.message?.content || '';
}

export async function convertNaturalLanguageToSQL(
  naturalLanguageQuery: string
): Promise<SQLResponse> {
  try {
    // Get database schema
    const schema = await getDatabaseSchema();
    const schemaText = formatSchemaForPrompt(schema);

    // Create prompt for AI
    const systemPrompt = `You are an expert SQL query generator for PostgreSQL databases. Your task is to convert natural language questions into valid SQL queries.

${schemaText}

IMPORTANT RULES:
1. Generate ONLY valid PostgreSQL SQL queries
2. Use proper JOIN syntax when querying multiple tables
3. Always use table aliases for clarity
4. Include appropriate WHERE clauses for filtering
5. Use ORDER BY when results should be sorted
6. Add LIMIT clauses for queries that might return many rows (default LIMIT 100 unless specified otherwise)
7. ONLY generate SELECT queries - do not generate INSERT, UPDATE, DELETE, DROP, or any other modifying queries
8. If the question is ambiguous, make reasonable assumptions based on the schema
9. Return your response in JSON format with the following structure:
   {
     "sql": "the SQL query here",
     "explanation": "brief explanation of what the query does"
   }

If the natural language query cannot be converted to SQL or is asking for something not possible with the given schema, respond with:
   {
     "sql": "",
     "explanation": "Explanation of why the query cannot be generated"
   }

IMPORTANT: Return ONLY the JSON object, no markdown code blocks or extra text.`;

    const userPrompt = `Convert this natural language question into a SQL query:\n\n"${naturalLanguageQuery}"`;

    // Call appropriate AI provider
    let responseText: string;

    if (AI_PROVIDER === 'anthropic') {
      responseText = await callAnthropicAPI(systemPrompt, userPrompt);
    } else {
      responseText = await callOpenAICompatibleAPI(systemPrompt, userPrompt);
    }

    // Parse response
    let jsonText = responseText.trim();

    // Extract JSON from response (AI might wrap it in markdown code blocks)
    if (jsonText.startsWith('```json')) {
      jsonText = jsonText.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
    } else if (jsonText.startsWith('```')) {
      jsonText = jsonText.replace(/```\n?/g, '').trim();
    }

    const parsedResponse = JSON.parse(jsonText);

    return {
      sql: parsedResponse.sql || '',
      explanation: parsedResponse.explanation || '',
      isValid: parsedResponse.sql !== '',
    };
  } catch (error) {
    console.error('Error converting natural language to SQL:', error);
    return {
      sql: '',
      explanation: '',
      isValid: false,
      error: error instanceof Error ? error.message : 'Unknown error occurred',
    };
  }
}

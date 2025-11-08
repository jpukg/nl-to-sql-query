import Anthropic from '@anthropic-ai/sdk';
import * as dotenv from 'dotenv';
import { getDatabaseSchema, formatSchemaForPrompt } from '../utils/schemaIntrospection';

dotenv.config();

const anthropic = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY,
});

export interface SQLResponse {
  sql: string;
  explanation: string;
  isValid: boolean;
  error?: string;
}

export async function convertNaturalLanguageToSQL(
  naturalLanguageQuery: string
): Promise<SQLResponse> {
  try {
    // Get database schema
    const schema = await getDatabaseSchema();
    const schemaText = formatSchemaForPrompt(schema);

    // Create prompt for Claude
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
   }`;

    const userPrompt = `Convert this natural language question into a SQL query:\n\n"${naturalLanguageQuery}"`;

    // Call Claude API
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

    // Parse response
    const responseText = message.content[0].type === 'text' ? message.content[0].text : '';

    // Extract JSON from response (Claude might wrap it in markdown code blocks)
    let jsonText = responseText.trim();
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

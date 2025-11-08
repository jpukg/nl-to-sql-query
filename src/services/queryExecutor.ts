import { pool } from '../config/database';
import { QueryResult } from 'pg';

export interface QueryExecutionResult {
  success: boolean;
  data?: any[];
  rowCount?: number;
  error?: string;
  executionTime?: number;
}

// List of dangerous SQL keywords that should not be in SELECT-only queries
const DANGEROUS_KEYWORDS = [
  'INSERT',
  'UPDATE',
  'DELETE',
  'DROP',
  'TRUNCATE',
  'ALTER',
  'CREATE',
  'GRANT',
  'REVOKE',
  'EXECUTE',
  'EXEC',
  'CALL',
];

/**
 * Validates that the SQL query is safe to execute
 */
export function validateQuery(sql: string): { isValid: boolean; error?: string } {
  const upperSQL = sql.trim().toUpperCase();

  // Check if it starts with SELECT
  if (!upperSQL.startsWith('SELECT') && !upperSQL.startsWith('WITH')) {
    return {
      isValid: false,
      error: 'Only SELECT queries are allowed',
    };
  }

  // Check for dangerous keywords
  for (const keyword of DANGEROUS_KEYWORDS) {
    // Use word boundaries to avoid false positives (e.g., "deleted_at" column name)
    const regex = new RegExp(`\\b${keyword}\\b`, 'i');
    if (regex.test(sql)) {
      return {
        isValid: false,
        error: `Query contains prohibited keyword: ${keyword}`,
      };
    }
  }

  // Check for semicolons (to prevent query chaining)
  const semicolonCount = (sql.match(/;/g) || []).length;
  if (semicolonCount > 1 || (semicolonCount === 1 && !sql.trim().endsWith(';'))) {
    return {
      isValid: false,
      error: 'Multiple statements or query chaining is not allowed',
    };
  }

  return { isValid: true };
}

/**
 * Executes a SQL query safely with validation
 */
export async function executeQuery(sql: string): Promise<QueryExecutionResult> {
  try {
    // Validate the query first
    const validation = validateQuery(sql);
    if (!validation.isValid) {
      return {
        success: false,
        error: validation.error,
      };
    }

    // Execute the query with timing
    const startTime = Date.now();
    const result: QueryResult = await pool.query(sql);
    const executionTime = Date.now() - startTime;

    return {
      success: true,
      data: result.rows,
      rowCount: result.rowCount || 0,
      executionTime,
    };
  } catch (error) {
    console.error('Error executing query:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error occurred',
    };
  }
}

/**
 * Formats query results for display
 */
export function formatResults(result: QueryExecutionResult): string {
  if (!result.success) {
    return `❌ Error: ${result.error}`;
  }

  if (!result.data || result.data.length === 0) {
    return '✓ Query executed successfully, but no results found.';
  }

  let output = `✓ Query executed successfully in ${result.executionTime}ms\n`;
  output += `Found ${result.rowCount} row(s)\n\n`;

  // Format as a simple table
  const keys = Object.keys(result.data[0]);

  // Header
  output += keys.join(' | ') + '\n';
  output += keys.map(() => '---').join(' | ') + '\n';

  // Rows (limit display to first 50 rows)
  const displayRows = result.data.slice(0, 50);
  for (const row of displayRows) {
    output += keys.map((key) => {
      const value = row[key];
      if (value === null) return 'NULL';
      if (typeof value === 'object') return JSON.stringify(value);
      return String(value);
    }).join(' | ') + '\n';
  }

  if (result.data.length > 50) {
    output += `\n... and ${result.data.length - 50} more rows`;
  }

  return output;
}

// Main module exports for library usage
export { testConnection, closePool } from './config/database';
export {
  getDatabaseSchema,
  formatSchemaForPrompt,
  type TableInfo,
  type ColumnInfo,
  type ForeignKeyInfo,
} from './utils/schemaIntrospection';
export {
  convertNaturalLanguageToSQL,
  type SQLResponse,
} from './services/nlToSql';
export {
  executeQuery,
  validateQuery,
  formatResults,
  type QueryExecutionResult,
} from './services/queryExecutor';

/**
 * Main function to query database using natural language
 * @param naturalLanguageQuery - The question in natural language
 * @returns Object containing SQL query, explanation, and results
 */
export async function queryDatabase(naturalLanguageQuery: string) {
  const { convertNaturalLanguageToSQL } = await import('./services/nlToSql');
  const { executeQuery } = await import('./services/queryExecutor');

  // Convert natural language to SQL
  const sqlResponse = await convertNaturalLanguageToSQL(naturalLanguageQuery);

  if (!sqlResponse.isValid) {
    return {
      success: false,
      error: sqlResponse.error || 'Could not generate valid SQL query',
      explanation: sqlResponse.explanation,
    };
  }

  // Execute the query
  const result = await executeQuery(sqlResponse.sql);

  return {
    success: result.success,
    sql: sqlResponse.sql,
    explanation: sqlResponse.explanation,
    data: result.data,
    rowCount: result.rowCount,
    executionTime: result.executionTime,
    error: result.error,
  };
}

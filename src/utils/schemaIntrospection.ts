import { pool } from '../config/database';

export interface ColumnInfo {
  column_name: string;
  data_type: string;
  is_nullable: string;
  column_default: string | null;
}

export interface TableInfo {
  table_name: string;
  columns: ColumnInfo[];
}

export interface ForeignKeyInfo {
  table_name: string;
  column_name: string;
  foreign_table_name: string;
  foreign_column_name: string;
}

export async function getDatabaseSchema(): Promise<{
  tables: TableInfo[];
  foreignKeys: ForeignKeyInfo[];
}> {
  try {
    // Get all tables
    const tablesQuery = `
      SELECT table_name
      FROM information_schema.tables
      WHERE table_schema = 'public'
      AND table_type = 'BASE TABLE'
      ORDER BY table_name;
    `;
    const tablesResult = await pool.query(tablesQuery);
    const tableNames = tablesResult.rows.map((row) => row.table_name);

    // Get columns for each table
    const tables: TableInfo[] = [];
    for (const tableName of tableNames) {
      const columnsQuery = `
        SELECT
          column_name,
          data_type,
          is_nullable,
          column_default
        FROM information_schema.columns
        WHERE table_schema = 'public'
        AND table_name = $1
        ORDER BY ordinal_position;
      `;
      const columnsResult = await pool.query(columnsQuery, [tableName]);
      tables.push({
        table_name: tableName,
        columns: columnsResult.rows,
      });
    }

    // Get foreign key relationships
    const foreignKeysQuery = `
      SELECT
        tc.table_name,
        kcu.column_name,
        ccu.table_name AS foreign_table_name,
        ccu.column_name AS foreign_column_name
      FROM information_schema.table_constraints AS tc
      JOIN information_schema.key_column_usage AS kcu
        ON tc.constraint_name = kcu.constraint_name
        AND tc.table_schema = kcu.table_schema
      JOIN information_schema.constraint_column_usage AS ccu
        ON ccu.constraint_name = tc.constraint_name
        AND ccu.table_schema = tc.table_schema
      WHERE tc.constraint_type = 'FOREIGN KEY'
      AND tc.table_schema = 'public';
    `;
    const foreignKeysResult = await pool.query(foreignKeysQuery);

    return {
      tables,
      foreignKeys: foreignKeysResult.rows,
    };
  } catch (error) {
    console.error('Error fetching database schema:', error);
    throw error;
  }
}

export function formatSchemaForPrompt(schema: {
  tables: TableInfo[];
  foreignKeys: ForeignKeyInfo[];
}): string {
  let schemaText = 'Database Schema:\n\n';

  // Format tables and columns
  for (const table of schema.tables) {
    schemaText += `Table: ${table.table_name}\n`;
    schemaText += 'Columns:\n';
    for (const column of table.columns) {
      schemaText += `  - ${column.column_name} (${column.data_type})`;
      if (column.is_nullable === 'NO') {
        schemaText += ' NOT NULL';
      }
      if (column.column_default) {
        schemaText += ` DEFAULT ${column.column_default}`;
      }
      schemaText += '\n';
    }
    schemaText += '\n';
  }

  // Format foreign keys
  if (schema.foreignKeys.length > 0) {
    schemaText += 'Foreign Key Relationships:\n';
    for (const fk of schema.foreignKeys) {
      schemaText += `  - ${fk.table_name}.${fk.column_name} -> ${fk.foreign_table_name}.${fk.foreign_column_name}\n`;
    }
  }

  return schemaText;
}

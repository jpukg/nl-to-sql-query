import { testConnection } from './src/config/database';
import { getDatabaseSchema, formatSchemaForPrompt } from './src/utils/schemaIntrospection';
import { pool } from './src/config/database';

async function testDatabase() {
  console.log('Testing PostgreSQL connection...\n');

  const connected = await testConnection();

  if (!connected) {
    console.log('Failed to connect to database!');
    process.exit(1);
  }

  console.log('\nFetching database schema...\n');
  const schema = await getDatabaseSchema();

  console.log('Tables found:', schema.tables.map(t => t.table_name).join(', '));
  console.log('\n' + '='.repeat(60) + '\n');

  // Focus on symbols_fundamentals table
  const symbolsTable = schema.tables.find(t => t.table_name === 'symbols_fundamentals');

  if (symbolsTable) {
    console.log('✓ Found symbols_fundamentals table!');
    console.log('\nColumns:');
    symbolsTable.columns.forEach(col => {
      console.log(`  - ${col.column_name.padEnd(30)} ${col.data_type.padEnd(20)} ${col.is_nullable === 'NO' ? 'NOT NULL' : ''}`);
    });

    // Get row count
    const countResult = await pool.query('SELECT COUNT(*) FROM symbols_fundamentals');
    console.log(`\nTotal rows: ${countResult.rows[0].count}`);

    // Get sample data
    const sampleResult = await pool.query('SELECT * FROM symbols_fundamentals LIMIT 3');
    console.log('\nSample data (first 3 rows):');
    console.log(JSON.stringify(sampleResult.rows, null, 2));
  } else {
    console.log('⚠ symbols_fundamentals table not found!');
    console.log('Available tables:', schema.tables.map(t => t.table_name).join(', '));
  }

  await pool.end();
}

testDatabase().catch(console.error);

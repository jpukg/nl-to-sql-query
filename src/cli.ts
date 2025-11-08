import * as readline from 'readline';
import { testConnection, closePool } from './config/database';
import { convertNaturalLanguageToSQL } from './services/nlToSql';
import { executeQuery, formatResults } from './services/queryExecutor';

async function processQuery(naturalLanguageQuery: string): Promise<void> {
  console.log('\n🤔 Understanding your question...\n');

  // Convert natural language to SQL
  const sqlResponse = await convertNaturalLanguageToSQL(naturalLanguageQuery);

  if (!sqlResponse.isValid) {
    console.log('❌ Could not generate SQL query');
    if (sqlResponse.error) {
      console.log(`Error: ${sqlResponse.error}`);
    }
    if (sqlResponse.explanation) {
      console.log(`Explanation: ${sqlResponse.explanation}`);
    }
    return;
  }

  console.log('📝 Generated SQL Query:');
  console.log('─'.repeat(60));
  console.log(sqlResponse.sql);
  console.log('─'.repeat(60));
  console.log(`\n💡 ${sqlResponse.explanation}\n`);

  // Execute the query
  console.log('⚡ Executing query...\n');
  const result = await executeQuery(sqlResponse.sql);

  // Display results
  console.log(formatResults(result));
}

async function main() {
  console.log('╔════════════════════════════════════════════════════════════╗');
  console.log('║     Natural Language to SQL Query System (Claude AI)      ║');
  console.log('╚════════════════════════════════════════════════════════════╝');
  console.log('');

  // Test database connection
  console.log('Connecting to database...');
  const connected = await testConnection();

  if (!connected) {
    console.log('\n❌ Failed to connect to database. Please check your .env configuration.');
    process.exit(1);
  }

  console.log('');

  // Check if query was provided as command line argument
  const args = process.argv.slice(2);
  if (args.length > 0) {
    const query = args.join(' ');
    await processQuery(query);
    await closePool();
    return;
  }

  // Interactive mode
  console.log('Enter your questions in natural language (type "exit" to quit)');
  console.log('Example: "Show me all customers from New York"');
  console.log('');

  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });

  const askQuestion = () => {
    rl.question('❓ Your question: ', async (answer) => {
      const query = answer.trim();

      if (query.toLowerCase() === 'exit' || query.toLowerCase() === 'quit') {
        console.log('\nGoodbye! 👋');
        rl.close();
        await closePool();
        return;
      }

      if (query === '') {
        askQuestion();
        return;
      }

      await processQuery(query);
      console.log('\n' + '═'.repeat(60) + '\n');
      askQuestion();
    });
  };

  askQuestion();
}

main().catch((error) => {
  console.error('Fatal error:', error);
  process.exit(1);
});

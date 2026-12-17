import app from './app.js';
import { env } from './config/environment.js';
import { testConnection } from './config/database.js';

const server = app.listen(env.port, '0.0.0.0', async () => {
  console.log(`UNI360 API listening on port ${env.port}`);
  try {
    const info = await testConnection();
    console.log(`Database connected: ${info.database_name} (MySQL ${info.version})`);
    if (!env.ai.apiKey) {
      console.log('AI provider is not configured. AI features will use the built-in fallback experience.');
    }
  } catch (error) {
    console.error('Database connection failed:', error.message);
    console.error(env.nodeEnv === 'production'
      ? 'Verify DB_HOST, DB_PORT, DB_USER, DB_PASSWORD, DB_NAME and SSL settings in Render.'
      : 'Start XAMPP MySQL, copy server/.env.example to server/.env and run npm run db:setup.');
  }
});

const shutdown = () => {
  server.close(() => process.exit(0));
};
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);

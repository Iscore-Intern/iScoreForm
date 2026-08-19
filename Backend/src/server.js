/**
 * Server entry point.
 * Loads environment, connects to MongoDB, then starts Express.
 * @module server
 */

import 'dotenv/config';
import app from './app.js';
import { connectDB } from './config/db.js';
import { loadEnv } from './config/env.js';

// Validate env vars first — fail fast if misconfigured
const config = loadEnv();

// Handle unhandled rejections
process.on('unhandledRejection', (reason) => {
  console.error('Unhandled Rejection:', reason);
  process.exit(1);
});

// Connect to MongoDB, then start the server
const start = async () => {
  await connectDB(config.mongodbUri);

  app.listen(config.port, () => {
    console.log(`✓ Server running on port ${config.port} [${config.nodeEnv}]`);
  });
};

start();
/**
 * Server entry point.
 * Loads environment, connects to MongoDB, then starts Express.
 * @module server
 */

import 'dotenv/config';
import app from './app.js';
import { connectDB } from './config/db.js';
import { loadEnv } from './config/env.js';
import { purgeExpired } from './modules/forms/forms.retention.js';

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

  // Clear out anything whose Recently Deleted window ran out while the server
  // was down. The forms lists sweep too, so this only covers the gap.
  try {
    const swept = await purgeExpired();
    if (swept.forms > 0) {
      console.log(
        `✓ Removed ${swept.forms} expired form(s): ` +
          `${swept.responses} response(s), ${swept.entries} entr(ies), ${swept.files} file(s)`,
      );
    }
  } catch (error) {
    // Never let a failed sweep stop the server coming up.
    console.error('Retention sweep failed on start-up:', error.message);
  }

  app.listen(config.port, () => {
    console.log(`✓ Server running on port ${config.port} [${config.nodeEnv}]`);
  });
};

start();
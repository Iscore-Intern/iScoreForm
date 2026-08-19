/**
 * Environment configuration.
 * Validates that all required environment variables are present on startup.
 * @module config/env
 */

const REQUIRED_VARS = ['MONGODB_URI'];

/**
 * Validates required env vars and returns a frozen config object.
 * @returns {Readonly<{port: number, mongodbUri: string, corsOrigin: string, nodeEnv: string}>}
 * @throws {Error} If any required env var is missing.
 */
export function loadEnv() {
  const missing = REQUIRED_VARS.filter((key) => !process.env[key]);

  if (missing.length > 0) {
    throw new Error(
      `Missing required environment variables: ${missing.join(', ')}. ` +
        'Check your .env file or docker-compose environment block.',
    );
  }

  return Object.freeze({
    port: parseInt(process.env.PORT, 10) || 3000,
    mongodbUri: process.env.MONGODB_URI,
    corsOrigin: process.env.CORS_ORIGIN || '*',
    nodeEnv: process.env.NODE_ENV || 'development',
  });
}

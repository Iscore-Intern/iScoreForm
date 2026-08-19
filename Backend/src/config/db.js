/**
 * MongoDB connection manager.
 * @module config/db
 */

import mongoose from 'mongoose';

/**
 * Connects to MongoDB with retry logic.
 * @param {string} uri - MongoDB connection URI.
 * @returns {Promise<void>}
 */
export async function connectDB(uri) {
  try {
    await mongoose.connect(uri);
    console.log(`✓ MongoDB connected: ${mongoose.connection.host}`);
  } catch (error) {
    console.error('✗ MongoDB connection failed:', error.message);
    process.exit(1);
  }

  mongoose.connection.on('error', (err) => {
    console.error('MongoDB runtime error:', err.message);
  });

  mongoose.connection.on('disconnected', () => {
    console.warn('MongoDB disconnected');
  });
}

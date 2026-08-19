/**
 * Prize Draw Entry service — business logic layer.
 * @module modules/prize-draw-entry/prize-draw-entry.service
 */

import ApiError from '../../utils/ApiError.js';
import * as prizeDrawRepo from '../prize-draw/prize-draw.repository.js';
import * as entryRepo from './prize-draw-entry.repository.js';

/**
 * Submits an entry into a prize draw.
 * @param {string} prizeDrawId
 * @param {object} data - { name, email, phone, consent }
 * @returns {Promise<object>}
 * @throws {ApiError} If draw not found, not active, outside date window, or duplicate email.
 */
export async function submitEntry(prizeDrawId, data) {
  const draw = await prizeDrawRepo.findById(prizeDrawId);

  if (!draw) {
    throw ApiError.notFound('Prize draw not found');
  }

  if (draw.status !== 'active') {
    throw ApiError.badRequest('This prize draw is no longer accepting entries');
  }

  // Business rule: current date must be within the draw's date window
  const now = new Date();
  const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());

  if (startOfDay < new Date(draw.startDate).setHours(0, 0, 0, 0)) {
    throw ApiError.badRequest(
      `This prize draw has not started yet. Opens on ${draw.startDate.toISOString().slice(0, 10)}`,
    );
  }

  if (startOfDay >= new Date(draw.endDate).setHours(0, 0, 0, 0)) {
    throw ApiError.badRequest(
      `This prize draw has ended. Closed on ${draw.endDate.toISOString().slice(0, 10)}`,
    );
  }

  // Business rule: consent must be true
  if (!data.consent) {
    throw ApiError.badRequest('Consent is required to enter the prize draw');
  }

  try {
    return await entryRepo.create({ prizeDrawId, ...data });
  } catch (error) {
    // Mongoose duplicate key error (email already entered this draw)
    if (error.code === 11000) {
      throw ApiError.conflict('This email has already been entered into this prize draw');
    }
    throw error;
  }
}

/**
 * Lists entries for a prize draw.
 * @param {string} prizeDrawId
 * @param {object} options - { page, limit }
 * @returns {Promise<{ items: Array, total: number, page: number, limit: number }>}
 * @throws {ApiError} 404 if draw not found.
 */
export async function listEntries(prizeDrawId, { page = 1, limit = 10 }) {
  const draw = await prizeDrawRepo.findById(prizeDrawId);
  if (!draw) {
    throw ApiError.notFound('Prize draw not found');
  }

  const { items, total } = await entryRepo.findByPrizeDrawId(prizeDrawId, page, limit);
  return { items, total, page, limit };
}

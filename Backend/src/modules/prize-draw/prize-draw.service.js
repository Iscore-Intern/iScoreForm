/**
 * Prize Draw service — business logic layer.
 * @module modules/prize-draw/prize-draw.service
 */

import ApiError from '../../utils/ApiError.js';
import * as prizeDrawRepo from './prize-draw.repository.js';

/**
 * Creates a new prize draw.
 * @param {object} data - Validated prize draw data.
 * @returns {Promise<object>}
 * @throws {ApiError} If endDate is not after startDate.
 */
export async function createPrizeDraw(data) {
  // Business rule: endDate must be after startDate
  if (new Date(data.endDate) <= new Date(data.startDate)) {
    throw ApiError.badRequest('End date must be after start date');
  }

  return prizeDrawRepo.create(data);
}

/**
 * Retrieves a prize draw by ID.
 * @param {string} id
 * @returns {Promise<object>}
 * @throws {ApiError} 404 if not found.
 */
export async function getPrizeDrawById(id) {
  const draw = await prizeDrawRepo.findById(id);
  if (!draw) {
    throw ApiError.notFound('Prize draw not found');
  }
  return draw;
}

/**
 * Lists prize draws with pagination and optional status filter.
 * @param {object} options - { page, limit, status }
 * @returns {Promise<{ items: Array, total: number, page: number, limit: number }>}
 */
export async function listPrizeDraws({ page = 1, limit = 10, status }) {
  const filter = {};
  if (status) filter.status = status;

  const { items, total } = await prizeDrawRepo.findAll(filter, page, limit);
  return { items, total, page, limit };
}

/**
 * Updates a prize draw.
 * @param {string} id
 * @param {object} data
 * @returns {Promise<object>}
 * @throws {ApiError} 404 if not found, 400 if closed.
 */
export async function updatePrizeDraw(id, data) {
  const existing = await prizeDrawRepo.findById(id);
  if (!existing) {
    throw ApiError.notFound('Prize draw not found');
  }
  if (existing.status === 'closed') {
    throw ApiError.badRequest('Cannot update a closed prize draw');
  }

  // Validate date range if either date is being updated
  const startDate = data.startDate ? new Date(data.startDate) : existing.startDate;
  const endDate = data.endDate ? new Date(data.endDate) : existing.endDate;
  if (endDate <= startDate) {
    throw ApiError.badRequest('End date must be after start date');
  }

  return prizeDrawRepo.updateById(id, data);
}

/**
 * Soft-deletes a prize draw (sets status to 'closed').
 * @param {string} id
 * @returns {Promise<object>}
 * @throws {ApiError} 404 if not found.
 */
export async function deletePrizeDraw(id) {
  const existing = await prizeDrawRepo.findById(id);
  if (!existing) {
    throw ApiError.notFound('Prize draw not found');
  }
  return prizeDrawRepo.softDelete(id);
}

/**
 * Prize Draw repository — database-only layer.
 * @module modules/prize-draw/prize-draw.repository
 */

import PrizeDraw from './prize-draw.model.js';

/**
 * Creates a new prize draw document.
 * @param {object} data
 * @returns {Promise<import('mongoose').Document>}
 */
export async function create(data) {
  return PrizeDraw.create(data);
}

/**
 * Finds a prize draw by ID.
 * @param {string} id
 * @returns {Promise<import('mongoose').Document|null>}
 */
export async function findById(id) {
  return PrizeDraw.findById(id);
}

/**
 * Lists prize draws with pagination and optional status filter.
 * @param {object} filter
 * @param {number} page
 * @param {number} limit
 * @returns {Promise<{ items: Array, total: number }>}
 */
export async function findAll(filter, page, limit) {
  const skip = (page - 1) * limit;
  const [items, total] = await Promise.all([
    PrizeDraw.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    PrizeDraw.countDocuments(filter),
  ]);
  return { items, total };
}

/**
 * Updates a prize draw by ID.
 * @param {string} id
 * @param {object} data
 * @returns {Promise<import('mongoose').Document|null>}
 */
export async function updateById(id, data) {
  return PrizeDraw.findByIdAndUpdate(id, data, { new: true, runValidators: true });
}

/**
 * Soft-deletes a prize draw by setting status to 'closed'.
 * @param {string} id
 * @returns {Promise<import('mongoose').Document|null>}
 */
export async function softDelete(id) {
  return PrizeDraw.findByIdAndUpdate(id, { status: 'closed' }, { new: true });
}

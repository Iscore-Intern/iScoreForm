/**
 * Prize Draw Entry repository — database-only layer.
 * @module modules/prize-draw-entry/prize-draw-entry.repository
 */

import PrizeDrawEntry from './prize-draw-entry.model.js';

/**
 * Creates a new entry document.
 * @param {object} data
 * @returns {Promise<import('mongoose').Document>}
 */
export async function create(data) {
  return PrizeDrawEntry.create(data);
}

/**
 * Lists entries for a specific prize draw with pagination.
 * @param {string} prizeDrawId
 * @param {number} page
 * @param {number} limit
 * @returns {Promise<{ items: Array, total: number }>}
 */
export async function findByPrizeDrawId(prizeDrawId, page, limit) {
  const skip = (page - 1) * limit;
  const filter = { prizeDrawId };
  const [items, total] = await Promise.all([
    PrizeDrawEntry.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    PrizeDrawEntry.countDocuments(filter),
  ]);
  return { items, total };
}

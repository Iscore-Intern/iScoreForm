/**
 * Questionnaire repository — the only layer that talks to the database.
 * @module modules/questionnaire/questionnaire.repository
 */

import Questionnaire from './questionnaire.model.js';

/**
 * Creates a new questionnaire document.
 * @param {object} data - Questionnaire fields.
 * @returns {Promise<import('mongoose').Document>}
 */
export async function create(data) {
  return Questionnaire.create(data);
}

/**
 * Finds a questionnaire by ID.
 * @param {string} id - Mongoose ObjectId.
 * @returns {Promise<import('mongoose').Document|null>}
 */
export async function findById(id) {
  return Questionnaire.findById(id);
}

/**
 * Lists questionnaires with pagination and optional status filter.
 * @param {object} filter - Mongoose filter (e.g. { status: 'published' }).
 * @param {number} page - Page number (1-based).
 * @param {number} limit - Items per page.
 * @returns {Promise<{ items: Array, total: number }>}
 */
export async function findAll(filter, page, limit) {
  const skip = (page - 1) * limit;
  const [items, total] = await Promise.all([
    Questionnaire.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    Questionnaire.countDocuments(filter),
  ]);
  return { items, total };
}

/**
 * Updates a questionnaire by ID.
 * @param {string} id
 * @param {object} data - Fields to update.
 * @returns {Promise<import('mongoose').Document|null>}
 */
export async function updateById(id, data) {
  return Questionnaire.findByIdAndUpdate(id, data, { new: true, runValidators: true });
}

/**
 * Soft-deletes a questionnaire by setting status to 'closed'.
 * @param {string} id
 * @returns {Promise<import('mongoose').Document|null>}
 */
export async function softDelete(id) {
  return Questionnaire.findByIdAndUpdate(id, { status: 'closed' }, { new: true });
}

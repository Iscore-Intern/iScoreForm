/**
 * Questionnaire Response repository — database-only layer.
 * @module modules/questionnaire-response/questionnaire-response.repository
 */

import QuestionnaireResponse from './questionnaire-response.model.js';

/**
 * Creates a new response document.
 * @param {object} data
 * @returns {Promise<import('mongoose').Document>}
 */
export async function create(data) {
  return QuestionnaireResponse.create(data);
}

/**
 * Lists responses for a specific questionnaire with pagination and filtering.
 * @param {object} filter
 * @param {number} page
 * @param {number} limit
 * @returns {Promise<{ items: Array, total: number }>}
 */
export async function find(filter, page, limit) {
  const skip = (page - 1) * limit;
  const [items, total] = await Promise.all([
    QuestionnaireResponse.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    QuestionnaireResponse.countDocuments(filter),
  ]);
  return { items, total };
}

/**
 * Finds a response by ID.
 * @param {string} id
 * @returns {Promise<import('mongoose').Document>}
 */
export async function findById(id) {
  return QuestionnaireResponse.findById(id).lean();
}

/**
 * Deletes a response by ID.
 * @param {string} id
 * @returns {Promise<import('mongoose').Document|null>}
 */
export async function deleteById(id) {
  return QuestionnaireResponse.findByIdAndDelete(id);
}

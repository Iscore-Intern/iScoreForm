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
 * Finds an existing response from an employee to a given questionnaire.
 * @param {string} questionnaireId
 * @param {string} employeeId
 * @returns {Promise<object|null>}
 */
export async function findByEmployeeId(questionnaireId, employeeId) {
  return QuestionnaireResponse.findOne({ questionnaireId, employeeId }).lean();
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

/**
 * Every response belonging to a questionnaire, used by the retention sweep so
 * the uploaded files can be removed from disk before the records go.
 * @param {string} questionnaireId
 * @returns {Promise<Array>}
 */
export async function findAllForQuestionnaire(questionnaireId) {
  return QuestionnaireResponse.find({ questionnaireId }).lean();
}

/**
 * Deletes every response belonging to a questionnaire.
 * @param {string} questionnaireId
 * @returns {Promise<number>} How many were removed.
 */
export async function deleteAllForQuestionnaire(questionnaireId) {
  const { deletedCount } = await QuestionnaireResponse.deleteMany({ questionnaireId });
  return deletedCount || 0;
}

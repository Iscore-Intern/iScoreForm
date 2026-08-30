/**
 * Questionnaire service — business logic layer.
 * @module modules/questionnaire/questionnaire.service
 */

import ApiError from '../../utils/ApiError.js';
import * as questionnaireRepo from './questionnaire.repository.js';

/**
 * Creates a new questionnaire.
 * @param {object} data - Validated questionnaire data.
 * @returns {Promise<object>}
 */
export async function createQuestionnaire(data) {
  // Business rule: multipleChoice questions must have at least 2 options
  for (const question of data.questions) {
    if (question.type === 'multipleChoice') {
      const validOptions = (question.options || []).filter((o) => o && o.trim());
      if (validOptions.length < 2) {
        throw ApiError.badRequest(
          `Please add at least two choices to the multiple-choice question "${question.text}".`,
        );
      }
    }
  }

  return questionnaireRepo.create(data);
}

/**
 * Retrieves a questionnaire by ID.
 * @param {string} id
 * @returns {Promise<object>}
 * @throws {ApiError} 404 if not found.
 */
export async function getQuestionnaireById(id) {
  const questionnaire = await questionnaireRepo.findById(id);
  if (!questionnaire) {
    throw ApiError.notFound('This form could not be found. The link may be out of date.');
  }
  return questionnaire;
}

/**
 * Lists questionnaires with pagination and optional status filter.
 * @param {object} options - { page, limit, status }
 * @returns {Promise<{ items: Array, total: number, page: number, limit: number }>}
 */
export async function listQuestionnaires({ page = 1, limit = 10, status }) {
  const filter = {};
  if (status) filter.status = status;

  const { items, total } = await questionnaireRepo.findAll(filter, page, limit);
  return { items, total, page, limit };
}

/**
 * Updates a questionnaire.
 * @param {string} id
 * @param {object} data - Fields to update.
 * @returns {Promise<object>}
 * @throws {ApiError} 404 if not found.
 */
export async function updateQuestionnaire(id, data) {
  // Business rule: cannot update a closed questionnaire
  const existing = await questionnaireRepo.findById(id);
  if (!existing) {
    throw ApiError.notFound('This form could not be found. The link may be out of date.');
  }
  if (existing.deletedAt) {
    throw ApiError.badRequest('This form is in Recently Deleted. Restore it before editing.');
  }
  if (existing.status === 'closed') {
    throw ApiError.badRequest('This form is closed, so it can no longer be edited.');
  }

  // Re-validate multipleChoice options on update
  if (data.questions) {
    for (const question of data.questions) {
      if (question.type === 'multipleChoice') {
        const validOptions = (question.options || []).filter((o) => o && o.trim());
        if (validOptions.length < 2) {
          throw ApiError.badRequest(
            `Please add at least two choices to the multiple-choice question "${question.text}".`,
          );
        }
      }
    }
  }

  return questionnaireRepo.updateById(id, data);
}

/**
 * Brings a questionnaire back out of Recently Deleted.
 * @param {string} id
 * @returns {Promise<object>}
 * @throws {ApiError} 404 if not found, 400 if it was not deleted.
 */
export async function restoreQuestionnaire(id) {
  const existing = await questionnaireRepo.findById(id);
  if (!existing) {
    throw ApiError.notFound('This form could not be found. It may already have been removed for good.');
  }
  if (!existing.deletedAt) {
    throw ApiError.badRequest('This form has not been deleted, so there is nothing to restore.');
  }
  return questionnaireRepo.restore(id);
}

/**
 * Moves a questionnaire to Recently Deleted.
 * @param {string} id
 * @returns {Promise<object>}
 * @throws {ApiError} 404 if not found.
 */
export async function deleteQuestionnaire(id) {
  const existing = await questionnaireRepo.findById(id);
  if (!existing) {
    throw ApiError.notFound('This form could not be found. The link may be out of date.');
  }
  return questionnaireRepo.softDelete(id);
}

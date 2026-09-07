/**
 * Questionnaire service — business logic layer.
 * @module modules/questionnaire/questionnaire.service
 */

import { randomUUID } from 'crypto';
import ApiError from '../../utils/ApiError.js';
import * as questionnaireRepo from './questionnaire.repository.js';

/**
 * Gives every question a stable key, so answers stay attached to their question
 * when the form is edited later. The editor sends one for each question it
 * knows about; this covers seed scripts and anything else posting directly.
 * @param {Array} questions
 * @returns {Array}
 */
function ensureQuestionKeys(questions) {
  return (questions || []).map((question) => (question.key ? question : { ...question, key: randomUUID() }));
}

/**
 * Carries keys across an update.
 *
 * The editor strips ids from its payload, so an incoming question is matched to
 * the stored one by text to inherit its key. Without this a browser still
 * running the old bundle would silently re-key every question it saves and
 * orphan all of that form's answers.
 * @param {Array} incoming
 * @param {Array} existing
 * @returns {Array}
 */
function reconcileQuestionKeys(incoming, existing) {
  const keysByText = new Map();
  for (const question of existing || []) {
    const key = question.key || String(question._id);
    if (key && !keysByText.has(question.text)) keysByText.set(question.text, key);
  }

  const claimed = new Set();
  return (incoming || []).map((question) => {
    if (question.key) {
      claimed.add(question.key);
      return question;
    }
    const inherited = keysByText.get(question.text);
    if (inherited && !claimed.has(inherited)) {
      claimed.add(inherited);
      return { ...question, key: inherited };
    }
    return { ...question, key: randomUUID() };
  });
}

/**
 * Business rules that apply to a questionnaire's questions however it is saved.
 *
 * @param {Array} questions
 * @throws {ApiError} 400 describing the first question that breaks a rule.
 */
function assertQuestionsAreValid(questions) {
  for (const question of questions) {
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

/**
 * Creates a new questionnaire.
 * @param {object} data - Validated questionnaire data.
 * @returns {Promise<object>}
 */
export async function createQuestionnaire(data) {
  assertQuestionsAreValid(data.questions);
  return questionnaireRepo.create({ ...data, questions: ensureQuestionKeys(data.questions) });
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

  // An update may change the questions or leave them as they are — the rule
  // has to see the combination that will actually be stored.
  const nextQuestions = data.questions || existing.questions || [];
  assertQuestionsAreValid(nextQuestions);

  // Only a submitted array is re-keyed. An update that leaves the questions
  // alone (closing the form, say) must not rewrite them.
  if (!data.questions) return questionnaireRepo.updateById(id, data);

  return questionnaireRepo.updateById(id, {
    ...data,
    questions: reconcileQuestionKeys(data.questions, existing.questions),
  });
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

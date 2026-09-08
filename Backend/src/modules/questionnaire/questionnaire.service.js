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
 * `strict` gates the checks that only make sense for an array the client just
 * submitted (key uniqueness and branching rules). `updateQuestionnaire` falls
 * back to the questions already stored when a partial update (e.g. just
 * `{ status: 'closed' }`) omits `questions`, and that stored array may predate
 * these rules entirely — running strict checks against it would 400 a plain
 * status change on an old form.
 *
 * @param {Array} questions
 * @param {object} [options]
 * @param {boolean} [options.strict=true] - Enforce branching/key invariants.
 * @throws {ApiError} 400 describing the first question that breaks a rule.
 */
function assertQuestionsAreValid(questions, { strict = true } = {}) {
  // key -> question, holding only questions processed so far. A rule can
  // therefore only ever resolve to an earlier question, which is what makes
  // a reference cycle structurally impossible.
  const seenByKey = new Map();
  const seenKeys = new Set();
  let hasUnconditionalQuestion = false;

  for (const question of questions) {
    if (question.type === 'multipleChoice') {
      const validOptions = (question.options || []).filter((o) => o && o.trim());
      if (validOptions.length < 2) {
        throw ApiError.badRequest(
          `Please add at least two choices to the multiple-choice question "${question.text}".`,
        );
      }
    }

    // Both multipleChoice and checkbox answers are matched by their option
    // TEXT, not by position — two options with the same wording are the same
    // answer, so a respondent could tick one and see the other one checked.
    if (question.type === 'multipleChoice' || question.type === 'checkbox') {
      const trimmed = (question.options || []).map((o) => (o || '').trim()).filter(Boolean);
      const duplicate = trimmed.find((value, i) => trimmed.indexOf(value) !== i);
      if (duplicate) {
        throw ApiError.badRequest(
          `"${question.text}" has the choice "${duplicate}" more than once. Please make each choice different.`,
        );
      }
    }

    if (strict) {
      if (question.key) {
        if (seenKeys.has(question.key)) {
          throw ApiError.badRequest(
            `Two questions on this form share the same identity. Please reload the form and try again.`,
          );
        }
        seenKeys.add(question.key);
      }

      if (!question.showIf) {
        hasUnconditionalQuestion = true;
      } else {
        const source = seenByKey.get(question.showIf.questionKey);
        if (!source) {
          throw ApiError.badRequest(
            `"${question.text}" is set to show based on a question that doesn't come before it. Please choose an earlier question.`,
          );
        }
        if (source.type !== 'multipleChoice') {
          throw ApiError.badRequest(
            `"${question.text}" can only show based on a multiple-choice question. Please pick a different question.`,
          );
        }
        // The editor lets an author move a question to a later page without
        // reordering the array, which could otherwise strand a page-1
        // conditional behind a page-3 trigger.
        if (source.pageNumber > question.pageNumber) {
          throw ApiError.badRequest(
            `"${question.text}" shows based on a question from a later page. Please move it after "${source.text}", or choose a different question.`,
          );
        }
        const sourceOptions = (source.options || []).filter((o) => o && o.trim());
        const staleValue = (question.showIf.values || []).find((value) => !sourceOptions.includes(value));
        if (staleValue) {
          throw ApiError.badRequest(
            `"${question.text}" shows when "${source.text}" is answered "${staleValue}", but that is no longer one of its choices. Please update the rule.`,
          );
        }
      }

      if (question.key) seenByKey.set(question.key, question);
    }
  }

  // Otherwise a respondent whose answers hide every other question would be
  // shown nothing at all.
  if (strict && questions.length > 0 && !hasUnconditionalQuestion) {
    throw ApiError.badRequest('At least one question must not depend on another question being answered a certain way.');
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
  // has to see the combination that will actually be stored. Only run the
  // strict (key/branching) checks when the client actually submitted an
  // array: a partial update such as `{ status: 'closed' }` falls back to the
  // stored questions, which may predate these rules entirely.
  const nextQuestions = data.questions || existing.questions || [];
  assertQuestionsAreValid(nextQuestions, { strict: Boolean(data.questions) });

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

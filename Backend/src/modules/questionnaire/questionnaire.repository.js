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
  const questionnaire = await Questionnaire.findById(id);
  if (questionnaire) await backfillQuestionKeys(questionnaire);
  return questionnaire;
}

/**
 * Gives questions written before `key` existed one derived from their `_id`.
 *
 * Responses store `questionId`, so a key derived this way string-equals what
 * those responses already carry — they stay attached with no data migration.
 * It has to happen before the next edit, because that is when Mongoose re-mints
 * every question `_id` and the derivation stops being possible.
 *
 * Writes one field per question by index. Never $set the whole array here: that
 * re-mints the very `_id`s being read, in the same operation. Best effort — a
 * failure here must not take a form down with it.
 *
 * @param {import('mongoose').Document} questionnaire - Patched in place.
 * @returns {Promise<void>}
 */
async function backfillQuestionKeys(questionnaire) {
  const $set = {};
  questionnaire.questions.forEach((question, index) => {
    if (!question.key) {
      const key = String(question._id);
      $set[`questions.${index}.key`] = key;
      question.key = key;
    }
  });

  if (Object.keys($set).length === 0) return;
  await Questionnaire.updateOne({ _id: questionnaire._id }, { $set }).catch(() => {});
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
 * Moves a questionnaire to Recently Deleted.
 * @param {string} id
 * @returns {Promise<import('mongoose').Document|null>}
 */
export async function softDelete(id) {
  return Questionnaire.findByIdAndUpdate(id, { deletedAt: new Date(), status: 'closed' }, { new: true });
}


/**
 * Brings a questionnaire back out of Recently Deleted.
 * @param {string} id
 * @returns {Promise<import('mongoose').Document|null>}
 */
export async function restore(id) {
  return Questionnaire.findByIdAndUpdate(id, { deletedAt: null }, { new: true });
}

/**
 * Removes a questionnaire for good. Only the retention sweep calls this.
 * @param {string} id
 * @returns {Promise<import('mongoose').Document|null>}
 */
export async function hardDelete(id) {
  return Questionnaire.findByIdAndDelete(id);
}

/**
 * Questionnaires deleted before the given cut-off.
 * @param {Date} cutoff
 * @returns {Promise<Array>}
 */
export async function findPurgeable(cutoff) {
  return Questionnaire.find({ deletedAt: { $ne: null, $lt: cutoff } }).lean();
}

/**
 * Everything currently in Recently Deleted, newest deletion first.
 * @returns {Promise<Array>}
 */
export async function findDeleted() {
  return Questionnaire.find({ deletedAt: { $ne: null } }).sort({ deletedAt: -1 }).lean();
}

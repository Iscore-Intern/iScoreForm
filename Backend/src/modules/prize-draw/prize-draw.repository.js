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
 * Finds a prize draw by ID with its linked questionnaire resolved.
 * Used by the public entry screen, which renders the questionnaire inline.
 * @param {string} id
 * @returns {Promise<object|null>} Lean document with a populated `questionnaireId`.
 */
export async function findByIdWithQuestionnaire(id) {
  return PrizeDraw.findById(id)
    .populate({
      path: 'questionnaireId',
      select: 'title description questions status endDate imageBanner',
    })
    .lean();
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
 * Appends a winner, but only while the draw still has an unfilled slot.
 * The guard is part of the query so two simultaneous spins cannot both add a
 * winner to the last slot.
 * @param {string} id
 * @param {object} winner - { entryId, name, employeeId, drawnAt }
 * @returns {Promise<object|null>} The updated draw, or null if it was full.
 */
export async function pushWinnerIfSlotFree(id, winner) {
  return PrizeDraw.findOneAndUpdate(
    {
      _id: id,
      // Draws created before winners existed have neither field, and $size
      // errors on a missing path — so both are defaulted inside the guard.
      $expr: {
        $lt: [{ $size: { $ifNull: ['$winners', []] } }, { $ifNull: ['$winnerCount', 1] }],
      },
    },
    { $push: { winners: winner } },
    { new: true },
  ).lean();
}

/**
 * Clears every winner drawn so far, unlocking the wheel.
 * @param {string} id
 * @returns {Promise<object|null>}
 */
export async function clearWinners(id) {
  return PrizeDraw.findByIdAndUpdate(id, { $set: { winners: [] } }, { new: true }).lean();
}

/**
 * Soft-deletes a prize draw by setting status to 'closed'.
 * @param {string} id
 * @returns {Promise<import('mongoose').Document|null>}
 */
export async function softDelete(id) {
  return PrizeDraw.findByIdAndUpdate(id, { deletedAt: new Date(), status: 'closed' }, { new: true });
}


/**
 * Brings a draw back out of Recently Deleted.
 * @param {string} id
 * @returns {Promise<import('mongoose').Document|null>}
 */
export async function restore(id) {
  return PrizeDraw.findByIdAndUpdate(id, { deletedAt: null }, { new: true });
}

/**
 * Removes a draw for good. Only the retention sweep calls this.
 * @param {string} id
 * @returns {Promise<import('mongoose').Document|null>}
 */
export async function hardDelete(id) {
  return PrizeDraw.findByIdAndDelete(id);
}

/**
 * Draws deleted before the given cut-off.
 * @param {Date} cutoff
 * @returns {Promise<Array>}
 */
export async function findPurgeable(cutoff) {
  return PrizeDraw.find({ deletedAt: { $ne: null, $lt: cutoff } }).lean();
}

/**
 * Everything currently in Recently Deleted, newest deletion first.
 * @returns {Promise<Array>}
 */
export async function findDeleted() {
  return PrizeDraw.find({ deletedAt: { $ne: null } }).sort({ deletedAt: -1 }).lean();
}

/**
 * Prize Draw Entry repository — database-only layer.
 * @module modules/prize-draw-entry/prize-draw-entry.repository
 */

import PrizeDrawEntry from './prize-draw-entry.model.js';

/**
 * Escapes regex metacharacters so a search term is matched literally.
 * @param {string} value
 * @returns {string}
 */
function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Creates a new entry document.
 * @param {object} data
 * @returns {Promise<import('mongoose').Document>}
 */
export async function create(data) {
  return PrizeDrawEntry.create(data);
}

/**
 * Finds an existing entry for an employee in a given draw.
 * @param {string} prizeDrawId
 * @param {string} employeeId
 * @returns {Promise<object|null>}
 */
export async function findByEmployeeId(prizeDrawId, employeeId) {
  return PrizeDrawEntry.findOne({ prizeDrawId, employeeId }).lean();
}

/**
 * Deletes every entry belonging to a prize draw.
 * @param {string} prizeDrawId
 * @returns {Promise<number>} How many were removed.
 */
export async function deleteAllForPrizeDraw(prizeDrawId) {
  const { deletedCount } = await PrizeDrawEntry.deleteMany({ prizeDrawId });
  return deletedCount || 0;
}

/**
 * Lists entries for a specific prize draw with pagination.
 * @param {string} prizeDrawId
 * @param {number} page
 * @param {number} limit
 * @param {string} [search] - Matches name or employee ID, case-insensitively.
 * @returns {Promise<{ items: Array, total: number }>}
 */
export async function findByPrizeDrawId(prizeDrawId, page, limit, search) {
  const skip = (page - 1) * limit;
  const filter = { prizeDrawId };
  if (search) {
    const pattern = new RegExp(escapeRegExp(search), 'i');
    filter.$or = [{ name: pattern }, { employeeId: pattern }];
  }
  const [items, total] = await Promise.all([
    PrizeDrawEntry.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    PrizeDrawEntry.countDocuments(filter),
  ]);
  return { items, total };
}

/**
 * Finds an entry by its unique ID.
 * @param {string} id
 * @returns {Promise<object|null>}
 */
export async function findById(id) {
  return PrizeDrawEntry.findById(id).lean();
}

/**
 * Deletes an entry by its unique ID and prize draw ID.
 * @param {string} prizeDrawId
 * @param {string} entryId
 * @returns {Promise<object|null>}
 */
export async function deleteByIdAndDraw(prizeDrawId, entryId) {
  return PrizeDrawEntry.findOneAndDelete({ _id: entryId, prizeDrawId }).lean();
}

/**
 * Returns all entries for a prize draw (lean).
 * @param {string} prizeDrawId
 * @returns {Promise<Array>}
 */
export async function findAllForPrizeDraw(prizeDrawId) {
  return PrizeDrawEntry.find({ prizeDrawId }).select('employeeId name email phone').lean();
}

/**
 * Inserts multiple entries in bulk.
 * @param {Array<object>} entries
 * @returns {Promise<Array>}
 */
export async function insertMany(entries) {
  return PrizeDrawEntry.insertMany(entries);
}

/**
 * Updates an entry by its unique ID.
 * @param {string} id
 * @param {object} data
 * @returns {Promise<object|null>}
 */
export async function updateById(id, data) {
  return PrizeDrawEntry.findByIdAndUpdate(id, data, { new: true, runValidators: true }).lean();
}

/**
 * Updates multiple entries matching a filter.
 * @param {object} filter
 * @param {object} update
 * @returns {Promise<object>}
 */
export async function updateMany(filter, update) {
  return PrizeDrawEntry.updateMany(filter, update);
}





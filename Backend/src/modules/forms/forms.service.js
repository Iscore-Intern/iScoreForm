/**
 * Forms service — business logic layer.
 * @module modules/forms/forms.service
 */

import * as formsRepo from './forms.repository.js';
import { listDeletedForms, purgeExpired } from './forms.retention.js';

/**
 * Lists all forms across collections with pagination.
 * @param {object} options - { page, limit }
 * @returns {Promise<{ items: Array, total: number, page: number, limit: number }>}
 */
export async function listForms({ page = 1, limit = 10 }) {
  // Opening the list is the moment to clear out anything whose retention
  // window has run out, so expired forms never linger.
  await purgeExpired();
  const { items, total } = await formsRepo.findAll(page, limit);
  return { items, total, page, limit };
}

/**
 * Lists the forms in Recently Deleted, with the time each has left.
 * @returns {Promise<Array<object>>}
 */
export async function listDeleted() {
  return listDeletedForms();
}

/**
 * Forms service — business logic layer.
 * @module modules/forms/forms.service
 */

import * as formsRepo from './forms.repository.js';

/**
 * Lists all forms across collections with pagination.
 * @param {object} options - { page, limit }
 * @returns {Promise<{ items: Array, total: number, page: number, limit: number }>}
 */
export async function listForms({ page = 1, limit = 10 }) {
  const { items, total } = await formsRepo.findAll(page, limit);
  return { items, total, page, limit };
}

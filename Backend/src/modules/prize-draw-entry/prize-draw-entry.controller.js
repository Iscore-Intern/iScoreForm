/**
 * Prize Draw Entry controller — HTTP layer only.
 * @module modules/prize-draw-entry/prize-draw-entry.controller
 */

import { sendPaginated, sendSuccess } from '../../utils/responseHelper.js';
import * as entryService from './prize-draw-entry.service.js';

/**
 * POST /api/prize-draws/:id/entries
 */
export async function create(req, res) {
  const entry = await entryService.submitEntry(req.params.id, req.body);
  sendSuccess(res, entry, 'Entry submitted', 201);
}

/**
 * GET /api/prize-draws/:id/entries
 */
export async function list(req, res) {
  const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 10, 1), 100);

  const result = await entryService.listEntries(req.params.id, { page, limit });
  sendPaginated(res, result.items, result.total, result.page, result.limit);
}

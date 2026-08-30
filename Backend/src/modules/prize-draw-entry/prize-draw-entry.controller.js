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
  const entry = await entryService.submitEntry(req.params.id, req.body, req.files || []);
  sendSuccess(res, entry, 'Entry submitted', 201);
}

/**
 * GET /api/prize-draws/:id/entries/check?employeeId=...
 */
export async function checkDuplicate(req, res) {
  const result = await entryService.checkDuplicate(req.params.id, req.query.employeeId);
  sendSuccess(res, result);
}

/**
 * POST /api/prize-draws/:id/entries/manual
 */
export async function createManual(req, res) {
  const entry = await entryService.addManualEntry(req.params.id, req.body);
  sendSuccess(res, entry, 'Entry added to prize draw', 201);
}

/**
 * DELETE /api/prize-draws/:id/entries/:entryId
 */
export async function remove(req, res) {
  const entry = await entryService.deleteEntry(req.params.id, req.params.entryId);
  sendSuccess(res, entry, 'Entry removed from prize draw');
}


/**
 * GET /api/prize-draws/:id/entries
 */
export async function list(req, res) {
  const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 10, 1), 100);

  const { search } = req.query;

  const result = await entryService.listEntries(req.params.id, { page, limit, search });
  sendPaginated(res, result.items, result.total, result.page, result.limit);
}



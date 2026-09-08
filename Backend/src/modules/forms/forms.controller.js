/**
 * Forms controller — handles HTTP request/response only.
 * @module modules/forms/forms.controller
 */

import { sendPaginated, sendSuccess } from '../../utils/responseHelper.js';
import * as formsService from './forms.service.js';
import { RETENTION_DAYS } from './forms.retention.js';

/**
 * GET /api/forms
 */
export async function list(req, res) {
  const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 10, 1), 100);

  const result = await formsService.listForms({ page, limit });
  sendPaginated(res, result.items, result.total, result.page, result.limit);
}

/**
 * GET /api/forms/deleted
 */
export async function listDeleted(_req, res) {
  const items = await formsService.listDeleted();
  sendSuccess(res, { items, retentionDays: RETENTION_DAYS });
}

/**
 * Dashboard controller — handles HTTP request/response only.
 * @module modules/dashboard/dashboard.controller
 */

import { sendSuccess } from '../../utils/responseHelper.js';
import * as dashboardService from './dashboard.service.js';

/**
 * GET /api/forms/:formId/dashboard
 */
export async function getDashboard(req, res) {
  const data = await dashboardService.getDashboardData(req.params.formId);
  sendSuccess(res, data);
}

/**
 * Questionnaire Response controller — HTTP layer only.
 * @module modules/questionnaire-response/questionnaire-response.controller
 */

import { sendPaginated, sendSuccess } from '../../utils/responseHelper.js';
import * as responseService from './questionnaire-response.service.js';
import path from 'path';

/**
 * POST /api/questionnaires/:id/responses
 */
export async function create(req, res) {
  // Pass req.files so the service can handle them
  const response = await responseService.submitResponse(req.params.id, req.body, req.files);
  sendSuccess(res, response, 'Response submitted', 201);
}

/**
 * GET /api/questionnaires/:id/responses/check?employeeId=...
 */
export async function checkDuplicate(req, res) {
  const result = await responseService.checkDuplicate(req.params.id, req.query.employeeId);
  sendSuccess(res, result);
}

/**
 * GET /api/questionnaires/:id/responses
 */
export async function list(req, res) {
  const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 10, 1), 100);
  const { employeeId, fileName } = req.query;

  const result = await responseService.listResponses(req.params.id, { page, limit, employeeId, fileName });
  sendPaginated(res, result.items, result.total, result.page, result.limit);
}

/**
 * GET /api/questionnaires/:id/responses/:responseId/files/:fileId/download
 */
export async function downloadFile(req, res) {
  const { responseId, fileId } = req.params;
  const fileData = await responseService.getFileData(responseId, fileId);

  const stream = await responseService.getFileStream(fileData.path);
  
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="${fileData.employeeId}_${fileData.originalName}"`);
  
  stream.pipe(res);
}

/**
 * GET /api/questionnaires/:id/responses/files/download-all
 */
export async function downloadAllFiles(req, res) {
  await responseService.downloadAllFiles(req.params.id, res);
}

/**
 * GET /api/questionnaires/:id/responses/export
 */
export async function exportResponses(req, res) {
  const { buffer, filename } = await responseService.exportResponses(req.params.id);

  res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
  res.send(buffer);
}

/**
 * Questionnaire controller — handles HTTP request/response only.
 * @module modules/questionnaire/questionnaire.controller
 */

import { sendPaginated, sendSuccess } from '../../utils/responseHelper.js';
import * as questionnaireService from './questionnaire.service.js';
import ApiError from '../../utils/ApiError.js';

/**
 * POST /api/questionnaires
 */
export async function create(req, res) {
  const questionnaire = await questionnaireService.createQuestionnaire(req.body);
  sendSuccess(res, questionnaire, 'Questionnaire created', 201);
}

/**
 * GET /api/questionnaires
 */
export async function list(req, res) {
  const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 10, 1), 100);
  const { status } = req.query;

  const result = await questionnaireService.listQuestionnaires({ page, limit, status });
  sendPaginated(res, result.items, result.total, result.page, result.limit);
}

/**
 * GET /api/questionnaires/:id
 */
export async function getById(req, res) {
  const questionnaire = await questionnaireService.getQuestionnaireById(req.params.id);
  sendSuccess(res, questionnaire);
}

/**
 * PUT /api/questionnaires/:id
 */
export async function update(req, res) {
  const questionnaire = await questionnaireService.updateQuestionnaire(req.params.id, req.body);
  sendSuccess(res, questionnaire, 'Questionnaire updated');
}

/**
 * DELETE /api/questionnaires/:id
 */
export async function remove(req, res) {
  const questionnaire = await questionnaireService.deleteQuestionnaire(req.params.id);
  sendSuccess(res, questionnaire, 'Form moved to Recently Deleted');
}

/**
 * POST /api/questionnaires/:id/restore
 */
export async function restore(req, res) {
  const questionnaire = await questionnaireService.restoreQuestionnaire(req.params.id);
  sendSuccess(res, questionnaire, 'Form restored');
}

/**
 * POST /api/questionnaires/:id/banner
 */
export async function uploadBanner(req, res) {
  if (!req.file) {
    throw ApiError.badRequest('Please choose a banner image to upload.');
  }
  
  const imageBanner = `/uploads/banners/${req.file.filename}`;
  const questionnaire = await questionnaireService.updateQuestionnaire(req.params.id, { imageBanner });
  
  sendSuccess(res, questionnaire, 'Banner uploaded successfully');
}

/**
 * POST /api/questionnaires/:id/background
 */
export async function uploadBackground(req, res) {
  if (!req.file) {
    throw ApiError.badRequest('Please choose a background image to upload.');
  }
  
  const backgroundImage = `/uploads/backgrounds/${req.file.filename}`;
  const questionnaire = await questionnaireService.updateQuestionnaire(req.params.id, { backgroundImage });
  
  sendSuccess(res, questionnaire, 'Background image uploaded successfully');
}

/**
 * DELETE /api/questionnaires/:id/background
 */
export async function deleteBackground(req, res) {
  const questionnaire = await questionnaireService.updateQuestionnaire(req.params.id, { backgroundImage: null });
  sendSuccess(res, questionnaire, 'Background image removed');
}


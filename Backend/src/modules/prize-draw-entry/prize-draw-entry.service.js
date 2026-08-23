/**
 * Prize Draw Entry service — business logic layer.
 * @module modules/prize-draw-entry/prize-draw-entry.service
 */

import ApiError from '../../utils/ApiError.js';
import * as prizeDrawRepo from '../prize-draw/prize-draw.repository.js';
import * as responseRepo from '../questionnaire-response/questionnaire-response.repository.js';
import * as responseService from '../questionnaire-response/questionnaire-response.service.js';
import * as entryRepo from './prize-draw-entry.repository.js';

/**
 * Submits an entry into a prize draw.
 *
 * When the draw is questionnaire-gated, the entrant answers the linked
 * questionnaire on the same screen: those answers are saved as a normal
 * questionnaire response and the entry keeps a reference to it.
 *
 * @param {string} prizeDrawId
 * @param {object} data - { name, employeeId, email, phone, consent, responses }
 * @param {Array} [files] - Uploaded files from multer, for file-type questions.
 * @returns {Promise<object>}
 * @throws {ApiError} If draw not found, not active, outside date window, or duplicate employee.
 */
export async function submitEntry(prizeDrawId, data, files = []) {
  const draw = await prizeDrawRepo.findById(prizeDrawId);

  if (!draw) {
    throw ApiError.notFound('Prize draw not found');
  }

  if (draw.status !== 'active') {
    throw ApiError.badRequest('This prize draw is no longer accepting entries');
  }

  // Business rule: current date must be within the draw's date window
  const now = new Date();
  const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());

  if (startOfDay < new Date(draw.startDate).setHours(0, 0, 0, 0)) {
    throw ApiError.badRequest(
      `This prize draw has not started yet. Opens on ${draw.startDate.toISOString().slice(0, 10)}`,
    );
  }

  if (startOfDay >= new Date(draw.endDate).setHours(0, 0, 0, 0)) {
    throw ApiError.badRequest(
      `This prize draw has ended. Closed on ${draw.endDate.toISOString().slice(0, 10)}`,
    );
  }

  // Business rule: consent must be true
  if (!data.consent) {
    throw ApiError.badRequest('Consent is required to enter the prize draw');
  }

  const { responses, ...entryData } = data;

  // Check for a duplicate up front so a gated entrant does not leave a stray
  // questionnaire response behind when they have already entered.
  const duplicate = await entryRepo.findByEmployeeId(prizeDrawId, entryData.employeeId);
  if (duplicate) {
    throw ApiError.conflict('This employee ID has already been entered into this prize draw');
  }

  // Questionnaire-gated draws: save the answers first, then link them.
  let questionnaireResponseId = null;
  if (draw.entryMethod === 'questionnaire') {
    if (!draw.questionnaireId) {
      throw ApiError.badRequest('This prize draw is not configured correctly. Please contact the organiser.');
    }
    if (!responses || responses.length === 0) {
      throw ApiError.badRequest('Please answer the questionnaire before entering the draw');
    }

    const response = await responseService.submitResponse(
      String(draw.questionnaireId),
      { employeeId: entryData.employeeId, responses },
      files,
    );
    questionnaireResponseId = response._id;
  }

  try {
    return await entryRepo.create({ prizeDrawId, ...entryData, questionnaireResponseId });
  } catch (error) {
    // The entry failed after the answers were stored — drop the orphan so the
    // entrant can try again without a half-finished record in the way.
    if (questionnaireResponseId) {
      await responseRepo.deleteById(questionnaireResponseId).catch(() => {});
    }
    // Mongoose duplicate key error. Older deployments may still carry the
    // legacy unique index on email, so report whichever key actually clashed.
    if (error.code === 11000) {
      const clashedOnEmail = Object.keys(error.keyPattern || {}).includes('email');
      throw ApiError.conflict(
        clashedOnEmail
          ? 'This email has already been entered into this prize draw'
          : 'This employee ID has already been entered into this prize draw',
      );
    }
    throw error;
  }
}

/**
 * Lists entries for a prize draw.
 * @param {string} prizeDrawId
 * @param {object} options - { page, limit, search }
 * @returns {Promise<{ items: Array, total: number, page: number, limit: number }>}
 * @throws {ApiError} 404 if draw not found.
 */
export async function listEntries(prizeDrawId, { page = 1, limit = 10, search }) {
  const draw = await prizeDrawRepo.findById(prizeDrawId);
  if (!draw) {
    throw ApiError.notFound('Prize draw not found');
  }

  const { items, total } = await entryRepo.findByPrizeDrawId(prizeDrawId, page, limit, search);
  return { items, total, page, limit };
}

/**
 * Prize Draw Entry service — business logic layer.
 * @module modules/prize-draw-entry/prize-draw-entry.service
 */

import ApiError from '../../utils/ApiError.js';
import * as prizeDrawRepo from '../prize-draw/prize-draw.repository.js';
import * as responseRepo from '../questionnaire-response/questionnaire-response.repository.js';
import * as responseService from '../questionnaire-response/questionnaire-response.service.js';
import * as entryRepo from './prize-draw-entry.repository.js';

/** Shown whenever an employee tries to enter the same draw twice. */
const DUPLICATE_ENTRY_MESSAGE =
  'You have already entered this prize draw with this employee ID. Each employee can only enter once.';

/**
 * Reports whether an employee has already entered a prize draw.
 * Backs the pre-submit check on the public entry form.
 * @param {string} prizeDrawId
 * @param {string} [employeeId]
 * @returns {Promise<{ hasEntered: boolean }>}
 * @throws {ApiError} 404 if the draw does not exist.
 */
export async function checkDuplicate(prizeDrawId, employeeId) {
  const draw = await prizeDrawRepo.findById(prizeDrawId);
  if (!draw) {
    throw ApiError.notFound('This prize draw could not be found. The link may be out of date.');
  }

  const trimmed = employeeId?.trim();
  if (!trimmed) return { hasEntered: false };

  const existing = await entryRepo.findByEmployeeId(prizeDrawId, trimmed);
  return { hasEntered: Boolean(existing) };
}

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
    throw ApiError.notFound('This prize draw could not be found. The link may be out of date.');
  }

  if (draw.deletedAt) {
    throw ApiError.badRequest('This prize draw has been deleted and is no longer accepting entries.');
  }

  if (draw.status !== 'active') {
    throw ApiError.badRequest('This prize draw is closed and is no longer accepting entries.');
  }

  // Business rule: current date must be within the draw's date window
  const now = new Date();
  const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());

  if (startOfDay < new Date(draw.startDate).setHours(0, 0, 0, 0)) {
    throw ApiError.badRequest(
      `This prize draw has not opened yet. Entries open on ${draw.startDate.toLocaleDateString('en-GB')}.`,
    );
  }

  if (startOfDay >= new Date(draw.endDate).setHours(0, 0, 0, 0)) {
    throw ApiError.badRequest(
      `This prize draw has ended. Entries closed on ${draw.endDate.toLocaleDateString('en-GB')}.`,
    );
  }

  // Business rule: consent must be true
  if (!data.consent) {
    throw ApiError.badRequest('Please accept the prize draw terms before entering.');
  }

  const { responses, ...entryData } = data;

  // Check for a duplicate up front so a gated entrant does not leave a stray
  // questionnaire response behind when they have already entered.
  const duplicate = await entryRepo.findByEmployeeId(prizeDrawId, entryData.employeeId);
  if (duplicate) {
    throw ApiError.conflict(DUPLICATE_ENTRY_MESSAGE);
  }

  // Questionnaire-gated draws: save the answers first, then link them.
  let questionnaireResponseId = null;
  if (draw.entryMethod === 'questionnaire') {
    if (!draw.questionnaireId) {
      throw ApiError.badRequest('This prize draw is not configured correctly. Please contact the organiser.');
    }
    if (!responses || responses.length === 0) {
      throw ApiError.badRequest('Please answer the questions below before entering the draw.');
    }

    // The entry collects one full name, but a response stores the two halves
    // separately and requires both — they also form the uploaded files' names.
    const [firstName, ...rest] = entryData.name.trim().split(/\s+/);
    const lastName = rest.join(' ') || '-';

    let response;
    try {
      response = await responseService.submitResponse(
        String(draw.questionnaireId),
        { employeeId: entryData.employeeId, firstName, lastName, responses },
        files,
      );
    } catch (error) {
      // The draw's own duplicate check passed, so a conflict here means this
      // employee answered the gating questionnaire through its own link.
      if (error.statusCode === 409) {
        throw ApiError.conflict(
          'You have already answered the questionnaire this prize draw is based on, ' +
            'so you cannot enter again with this employee ID.',
        );
      }
      throw error;
    }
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
          ? 'This email address has already been entered into this prize draw. Each person can only enter once.'
          : DUPLICATE_ENTRY_MESSAGE,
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
    throw ApiError.notFound('This prize draw could not be found. The link may be out of date.');
  }

  const { items, total } = await entryRepo.findByPrizeDrawId(prizeDrawId, page, limit, search);
  return { items, total, page, limit };
}

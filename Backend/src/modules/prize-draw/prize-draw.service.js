/**
 * Prize Draw service — business logic layer.
 * @module modules/prize-draw/prize-draw.service
 */

import { randomInt } from 'crypto';
import ApiError from '../../utils/ApiError.js';
import * as entryRepo from '../prize-draw-entry/prize-draw-entry.repository.js';
import * as questionnaireRepo from '../questionnaire/questionnaire.repository.js';
import * as prizeDrawRepo from './prize-draw.repository.js';



/**
 * Confirms the questionnaire an entry-gated draw points at actually exists.
 * @param {string} questionnaireId
 * @throws {ApiError} 400 if the questionnaire is missing.
 */
async function assertQuestionnaireExists(questionnaireId) {
  const questionnaire = await questionnaireRepo.findById(questionnaireId);
  if (!questionnaire) {
    throw ApiError.badRequest('The questionnaire you selected no longer exists. Please choose another.');
  }
}

/**
 * Creates a new prize draw.
 * @param {object} data - Validated prize draw data.
 * @returns {Promise<object>}
 * @throws {ApiError} If endDate is not after startDate.
 */
export async function createPrizeDraw(data) {
  // Business rule: endDate must be after startDate
  if (new Date(data.endDate) <= new Date(data.startDate)) {
    throw ApiError.badRequest('The end date must be after the start date.');
  }

  // Business rule: questionnaire-gated draws must point at a real questionnaire
  if (data.entryMethod === 'questionnaire') {
    await assertQuestionnaireExists(data.questionnaireId);
  } else {
    data.questionnaireId = null;
  }

  return prizeDrawRepo.create(data);
}

/**
 * Retrieves a prize draw by ID.
 * @param {string} id
 * @returns {Promise<object>}
 * @throws {ApiError} 404 if not found.
 */
export async function getPrizeDrawById(id) {
  const draw = await prizeDrawRepo.findByIdWithQuestionnaire(id);
  if (!draw) {
    throw ApiError.notFound('This prize draw could not be found. The link may be out of date.');
  }

  // Keep `questionnaireId` a plain id for form editing and expose the resolved
  // document separately, so the entry screen can render its questions.
  const { questionnaireId, ...rest } = draw;
  const populated = questionnaireId && typeof questionnaireId === 'object';

  return {
    ...rest,
    // Lean reads skip schema defaults, so older draws would arrive without
    // these at all. Normalise them for the dashboard.
    winnerCount: rest.winnerCount || 1,
    winners: rest.winners || [],
    questionnaireId: populated ? questionnaireId._id : questionnaireId ?? null,
    questionnaire: populated ? questionnaireId : null,
  };
}

/**
 * Lists prize draws with pagination and optional status filter.
 * @param {object} options - { page, limit, status }
 * @returns {Promise<{ items: Array, total: number, page: number, limit: number }>}
 */
export async function listPrizeDraws({ page = 1, limit = 10, status }) {
  const filter = {};
  if (status) filter.status = status;

  const { items, total } = await prizeDrawRepo.findAll(filter, page, limit);
  return { items, total, page, limit };
}

/**
 * Updates a prize draw.
 * @param {string} id
 * @param {object} data
 * @returns {Promise<object>}
 * @throws {ApiError} 404 if not found, 400 if closed.
 */
export async function updatePrizeDraw(id, data) {
  const existing = await prizeDrawRepo.findById(id);
  if (!existing) {
    throw ApiError.notFound('This prize draw could not be found. The link may be out of date.');
  }
  if (existing.status === 'closed') {
    throw ApiError.badRequest('This prize draw is closed, so it can no longer be edited.');
  }
  if (existing.deletedAt) {
    throw ApiError.badRequest('This prize draw is in Recently Deleted. Restore it before editing.');
  }

  // Validate date range if either date is being updated
  const startDate = data.startDate ? new Date(data.startDate) : existing.startDate;
  const endDate = data.endDate ? new Date(data.endDate) : existing.endDate;
  if (endDate <= startDate) {
    throw ApiError.badRequest('The end date must be after the start date.');
  }

  // Keep the entry method and its questionnaire link consistent with each other
  const entryMethod = data.entryMethod || existing.entryMethod;
  if (entryMethod === 'questionnaire') {
    const questionnaireId = data.questionnaireId || existing.questionnaireId;
    if (!questionnaireId) {
      throw ApiError.badRequest('Please select the questionnaire entrants must answer.');
    }
    await assertQuestionnaireExists(questionnaireId);
    data.questionnaireId = questionnaireId;
  } else if (data.entryMethod) {
    data.questionnaireId = null;
  }

  return prizeDrawRepo.updateById(id, data);
}

/**
 * Soft-deletes a prize draw (sets status to 'closed').
 * @param {string} id
 * @returns {Promise<object>}
 * @throws {ApiError} 404 if not found.
 */
export async function deletePrizeDraw(id) {
  const existing = await prizeDrawRepo.findById(id);
  if (!existing) {
    throw ApiError.notFound('This prize draw could not be found. The link may be out of date.');
  }
  return prizeDrawRepo.softDelete(id);
}

/**
 * Brings a prize draw back out of Recently Deleted.
 * @param {string} id
 * @returns {Promise<object>}
 * @throws {ApiError} 404 if not found, 400 if it was not deleted.
 */
export async function restorePrizeDraw(id) {
  const existing = await prizeDrawRepo.findById(id);
  if (!existing) {
    throw ApiError.notFound('This prize draw could not be found. It may already have been removed for good.');
  }
  if (!existing.deletedAt) {
    throw ApiError.badRequest('This prize draw has not been deleted, so there is nothing to restore.');
  }
  return prizeDrawRepo.restore(id);
}

/**
 * Draws the next winner for a prize draw.
 *
 * The winner is chosen here, not in the browser: the wheel is choreographed to
 * land on the result this returns, so the outcome is recorded and timestamped
 * before any animation runs and cannot be re-rolled by refreshing the page.
 *
 * @param {string} id - Prize draw ID.
 * @returns {Promise<object>} { winner, segments, winnerIndex, spinNumber, winnerCount, isComplete }
 *   `segments` holds every eligible entrant, in the order the wheel draws them.
 * @throws {ApiError} 404 unknown draw, 409 already complete, 400 nobody left to draw.
 */
export async function drawWinner(id) {
  const draw = await prizeDrawRepo.findById(id);
  if (!draw) {
    throw ApiError.notFound('This prize draw could not be found. The link may be out of date.');
  }

  const winnerCount = draw.winnerCount || 1;
  const alreadyDrawn = draw.winners || [];

  if (alreadyDrawn.length >= winnerCount) {
    throw ApiError.conflict(
      'This draw is already complete. Reset it if you need to draw again.',
    );
  }

  // Everyone who entered, minus anyone who has already won a slot.
  const { items: entries } = await entryRepo.findByPrizeDrawId(id, 1, 100000);
  if (entries.length === 0) {
    throw ApiError.badRequest('No one has entered this draw yet, so there is nobody to draw.');
  }

  const wonIds = new Set(alreadyDrawn.map((winner) => String(winner.entryId)));
  const nonWonEntries = entries.filter((entry) => !wonIds.has(String(entry._id)));

  if (nonWonEntries.length === 0) {
    throw ApiError.badRequest(
      'Everyone who entered has already won a slot, so there is nobody left to draw.',
    );
  }

  // Filter candidates who are not excluded/blocked from winning
  const eligibleCandidates = nonWonEntries.filter((entry) => !entry.isBlocked);

  if (eligibleCandidates.length === 0) {
    throw ApiError.badRequest(
      'No eligible participants available to win (all remaining participants are marked as excluded from winning).',
    );
  }

  const winningEntry = eligibleCandidates[randomInt(eligibleCandidates.length)];

  const cleanEmployeeId = (empId) => (empId && !empId.startsWith('__manual_') ? empId : '');

  const winningEmployeeId = cleanEmployeeId(winningEntry.employeeId);

  const updated = await prizeDrawRepo.pushWinnerIfSlotFree(id, {
    entryId: winningEntry._id,
    name: winningEntry.name,
    // $push skips subdocument validation, so an entry predating employee IDs
    // would otherwise store a winner with the field missing entirely.
    employeeId: winningEmployeeId,
    drawnAt: new Date(),
  });

  // The guard failed: another spin filled the last slot between our read and
  // our write, so this spin does not count.
  if (!updated) {
    throw ApiError.conflict(
      'This draw is already complete. Reset it if you need to draw again.',
    );
  }

  // Every non-won entrant gets a wedge on the wheel (including excluded entrants,
  // so their presence is completely stealthy and seamless to viewers).
  const segments = nonWonEntries.map((entry) => ({
    entryId: String(entry._id),
    name: entry.name,
    employeeId: cleanEmployeeId(entry.employeeId),
  }));

  return {
    winner: {
      entryId: String(winningEntry._id),
      name: winningEntry.name,
      employeeId: winningEmployeeId,
    },
    segments,
    winnerIndex: segments.findIndex((segment) => segment.entryId === String(winningEntry._id)),
    spinNumber: updated.winners.length,
    winnerCount,
    totalEntries: entries.length,
    isComplete: updated.winners.length >= winnerCount,
    winners: updated.winners,
  };
}

/**
 * Clears every winner so the draw can be run again.
 * The confirmation step lives in the UI; by the time this is called the
 * creator has already confirmed.
 * @param {string} id
 * @returns {Promise<object>}
 * @throws {ApiError} 404 if the draw does not exist.
 */
export async function resetWinners(id) {
  const draw = await prizeDrawRepo.findById(id);
  if (!draw) {
    throw ApiError.notFound('This prize draw could not be found. The link may be out of date.');
  }

  return prizeDrawRepo.clearWinners(id);
}

/**
 * The names the wheel should show right now: every entrant who has not
 * already won a slot, in the same order a spin would lay them out.
 *
 * Lets the wheel be populated before the first spin, rather than sitting empty
 * until a result arrives.
 *
 * @param {string} id - Prize draw ID.
 * @returns {Promise<{segments: Array, eligible: number, total: number}>}
 * @throws {ApiError} 404 if the draw does not exist.
 */
export async function getWheel(id) {
  const draw = await prizeDrawRepo.findById(id);
  if (!draw) {
    throw ApiError.notFound('This prize draw could not be found. The link may be out of date.');
  }

  const { items: entries } = await entryRepo.findByPrizeDrawId(id, 1, 100000);
  const wonIds = new Set((draw.winners || []).map((winner) => String(winner.entryId)));
  const nonWonEntries = entries.filter((entry) => !wonIds.has(String(entry._id)));

  const cleanEmployeeId = (empId) => (empId && !empId.startsWith('__manual_') ? empId : '');

  return {
    segments: nonWonEntries.map((entry) => ({
      entryId: String(entry._id),
      name: entry.name,
      employeeId: cleanEmployeeId(entry.employeeId),
    })),
    eligible: nonWonEntries.filter((e) => !e.isBlocked).length,
    total: entries.length,
  };
}



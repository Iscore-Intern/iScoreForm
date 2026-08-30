/**
 * Prize Draw controller — handles HTTP request/response only.
 * @module modules/prize-draw/prize-draw.controller
 */

import { sendPaginated, sendSuccess } from '../../utils/responseHelper.js';
import * as prizeDrawService from './prize-draw.service.js';

/**
 * POST /api/prize-draws
 */
export async function create(req, res) {
  const draw = await prizeDrawService.createPrizeDraw(req.body);
  sendSuccess(res, draw, 'Prize draw created', 201);
}

/**
 * GET /api/prize-draws
 */
export async function list(req, res) {
  const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 10, 1), 100);
  const { status } = req.query;

  const result = await prizeDrawService.listPrizeDraws({ page, limit, status });
  sendPaginated(res, result.items, result.total, result.page, result.limit);
}

/**
 * GET /api/prize-draws/:id
 */
export async function getById(req, res) {
  const draw = await prizeDrawService.getPrizeDrawById(req.params.id);
  sendSuccess(res, draw);
}

/**
 * PUT /api/prize-draws/:id
 */
export async function update(req, res) {
  const draw = await prizeDrawService.updatePrizeDraw(req.params.id, req.body);
  sendSuccess(res, draw, 'Prize draw updated');
}

/**
 * DELETE /api/prize-draws/:id
 */
export async function remove(req, res) {
  const draw = await prizeDrawService.deletePrizeDraw(req.params.id);
  sendSuccess(res, draw, 'Prize draw moved to Recently Deleted');
}

/**
 * POST /api/prize-draws/:id/restore
 */
export async function restore(req, res) {
  const draw = await prizeDrawService.restorePrizeDraw(req.params.id);
  sendSuccess(res, draw, 'Prize draw restored');
}

/**
 * POST /api/prize-draws/:id/draw
 * Draws the next winner and returns the wheel it should be revealed on.
 */
export async function draw(req, res) {
  const result = await prizeDrawService.drawWinner(req.params.id);
  sendSuccess(res, result, 'Winner drawn');
}

/**
 * POST /api/prize-draws/:id/draw/reset
 * Clears every winner so the draw can be run again.
 */
export async function resetDraw(req, res) {
  const drawDoc = await prizeDrawService.resetWinners(req.params.id);
  sendSuccess(res, drawDoc, 'Draw reset');
}

/**
 * GET /api/prize-draws/:id/wheel
 * The names to render on the wheel before a spin has been made.
 */
export async function wheel(req, res) {
  const result = await prizeDrawService.getWheel(req.params.id);
  sendSuccess(res, result);
}

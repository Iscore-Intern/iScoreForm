/**
 * Prize Draw routes.
 * @module modules/prize-draw/prize-draw.routes
 */

import { Router } from 'express';
import asyncHandler from '../../middlewares/asyncHandler.js';
import validateRequest from '../../middlewares/validateRequest.js';
import * as controller from './prize-draw.controller.js';
import { createPrizeDrawSchema, updatePrizeDrawSchema } from './prize-draw.validation.js';

const router = Router();

router.post('/', validateRequest(createPrizeDrawSchema), asyncHandler(controller.create));
router.get('/', asyncHandler(controller.list));
router.get('/:id', asyncHandler(controller.getById));
router.put('/:id', validateRequest(updatePrizeDrawSchema), asyncHandler(controller.update));

// Spinning the wheel. The winner is decided here so the result is recorded
// before the animation runs; reset is what unlocks a completed draw.
router.get('/:id/wheel', asyncHandler(controller.wheel));
router.post('/:id/draw', asyncHandler(controller.draw));
router.post('/:id/draw/reset', asyncHandler(controller.resetDraw));
router.delete('/:id', asyncHandler(controller.remove));
router.post('/:id/restore', asyncHandler(controller.restore));

export default router;

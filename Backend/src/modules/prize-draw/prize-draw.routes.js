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
router.delete('/:id', asyncHandler(controller.remove));

export default router;

/**
 * Prize Draw Entry routes.
 * Mounted at /api/prize-draws/:id/entries
 * @module modules/prize-draw-entry/prize-draw-entry.routes
 */

import { Router } from 'express';
import asyncHandler from '../../middlewares/asyncHandler.js';
import validateRequest from '../../middlewares/validateRequest.js';
import * as controller from './prize-draw-entry.controller.js';
import { createEntrySchema } from './prize-draw-entry.validation.js';

const router = Router({ mergeParams: true });

router.post('/', validateRequest(createEntrySchema), asyncHandler(controller.create));
router.get('/', asyncHandler(controller.list));

export default router;

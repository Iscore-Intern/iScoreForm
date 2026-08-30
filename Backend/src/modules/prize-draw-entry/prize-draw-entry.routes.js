/**
 * Prize Draw Entry routes.
 * Mounted at /api/prize-draws/:id/entries
 * @module modules/prize-draw-entry/prize-draw-entry.routes
 */

import { Router } from 'express';
import asyncHandler from '../../middlewares/asyncHandler.js';
import validateRequest from '../../middlewares/validateRequest.js';
import { uploadResponseFiles } from '../../middlewares/upload.js';
import * as controller from './prize-draw-entry.controller.js';
import { createEntrySchema, createManualEntrySchema } from './prize-draw-entry.validation.js';

const router = Router({ mergeParams: true });

// Questionnaire-gated draws submit the entry and the answers together, which
// may include file uploads — so entries arrive as multipart/form-data.
router.post(
  '/',
  uploadResponseFiles.any(),
  validateRequest(createEntrySchema),
  asyncHandler(controller.create),
);

// Manual entry by an administrator (name by name)
router.post(
  '/manual',
  validateRequest(createManualEntrySchema),
  asyncHandler(controller.createManual),
);

router.get('/', asyncHandler(controller.list));
router.get('/check', asyncHandler(controller.checkDuplicate));
router.delete('/:entryId', asyncHandler(controller.remove));

export default router;




/**
 * Questionnaire routes.
 * @module modules/questionnaire/questionnaire.routes
 */

import { Router } from 'express';
import asyncHandler from '../../middlewares/asyncHandler.js';
import validateRequest from '../../middlewares/validateRequest.js';
import { uploadBanner, uploadBackground } from '../../middlewares/upload.js';
import * as controller from './questionnaire.controller.js';
import {
  createQuestionnaireSchema,
  updateQuestionnaireSchema,
} from './questionnaire.validation.js';

const router = Router();

router.post('/', validateRequest(createQuestionnaireSchema), asyncHandler(controller.create));
router.get('/', asyncHandler(controller.list));
router.get('/:id', asyncHandler(controller.getById));
router.put('/:id', validateRequest(updateQuestionnaireSchema), asyncHandler(controller.update));
router.delete('/:id', asyncHandler(controller.remove));
router.post('/:id/restore', asyncHandler(controller.restore));

// Banner upload
router.post(
  '/:id/banner',
  uploadBanner.single('banner'),
  asyncHandler(controller.uploadBanner)
);

// Background upload & removal
router.post(
  '/:id/background',
  uploadBackground.single('background'),
  asyncHandler(controller.uploadBackground)
);
router.delete('/:id/background', asyncHandler(controller.deleteBackground));

export default router;


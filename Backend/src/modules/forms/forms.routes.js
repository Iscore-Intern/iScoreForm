/**
 * Forms routes.
 * @module modules/forms/forms.routes
 */

import { Router } from 'express';
import asyncHandler from '../../middlewares/asyncHandler.js';
import * as controller from './forms.controller.js';

const router = Router();

router.get('/', asyncHandler(controller.list));
// Ahead of the survey module's '/:formId/survey-dashboard', which is mounted
// on this same path and would otherwise swallow 'deleted' as an id.
router.get('/deleted', asyncHandler(controller.listDeleted));

export default router;

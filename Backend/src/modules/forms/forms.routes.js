/**
 * Forms routes.
 * @module modules/forms/forms.routes
 */

import { Router } from 'express';
import asyncHandler from '../../middlewares/asyncHandler.js';
import * as controller from './forms.controller.js';

const router = Router();

router.get('/', asyncHandler(controller.list));

export default router;

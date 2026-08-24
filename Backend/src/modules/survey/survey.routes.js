import { Router } from 'express';
import * as surveyController from './survey.controller.js';

const router = Router();

// Endpoint will be mounted at /api/forms/:formId/survey-dashboard
// But actually, app.js routes /api/forms to forms.routes.js
// So we'll mount it on /api/forms/:formId/survey-dashboard inside forms.routes.js or app.js
router.get('/:formId/survey-dashboard', surveyController.getDashboard);

export default router;

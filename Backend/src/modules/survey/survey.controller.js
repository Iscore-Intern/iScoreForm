import * as surveyService from './survey.service.js';

export async function getDashboard(req, res, next) {
  try {
    const data = await surveyService.getDashboardData(req.params.formId);
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

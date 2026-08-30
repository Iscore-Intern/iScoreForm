import * as surveyRepo from './survey.repository.js';
import * as questionnaireRepo from '../questionnaire/questionnaire.repository.js';
import ApiError from '../../utils/ApiError.js';

export async function getDashboardData(formId) {
  const form = await questionnaireRepo.findById(formId);
  if (!form) {
    throw ApiError.notFound('This form could not be found. The link may be out of date.');
  }

  if (form.formType !== 'survey') {
    throw ApiError.badRequest('The results dashboard is only available for surveys.');
  }

  const [totalResponses, aggregations] = await Promise.all([
    surveyRepo.countTotalResponses(formId),
    surveyRepo.aggregateSurveyResponses(formId)
  ]);

  const questions = [];

  for (const question of form.questions) {
    if (question.type === 'scale') {
      const agg = aggregations.find(a => a._id === question.text);
      const counts = {
        very_happy: 0,
        happy: 0,
        neutral: 0,
        not_happy: 0,
        very_unhappy: 0
      };

      if (agg && agg.answers) {
        for (const ans of agg.answers) {
          if (counts[ans.answer] !== undefined) {
            counts[ans.answer] = ans.count;
          }
        }
      }

      questions.push({
        questionId: question._id,
        questionText: question.text,
        counts
      });
    }
  }

  return {
    formId,
    totalResponses,
    questions
  };
}

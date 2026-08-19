import QuestionnaireResponse from '../questionnaire-response/questionnaire-response.model.js';
import mongoose from 'mongoose';

/**
 * Aggregates responses for survey scale questions.
 * @param {string} formId 
 * @returns {Promise<Array>}
 */
export async function aggregateSurveyResponses(formId) {
  const result = await QuestionnaireResponse.aggregate([
    { $match: { questionnaireId: new mongoose.Types.ObjectId(formId) } },
    { $unwind: "$responses" },
    { $match: { "responses.type": "scale" } },
    {
      $group: {
        _id: {
          question: "$responses.question",
          answer: "$responses.answer"
        },
        count: { $sum: 1 }
      }
    },
    {
      $group: {
        _id: "$_id.question",
        answers: {
          $push: {
            answer: "$_id.answer",
            count: "$count"
          }
        }
      }
    }
  ]);
  return result;
}

/**
 * Counts total responses for a form.
 * @param {string} formId 
 * @returns {Promise<number>}
 */
export async function countTotalResponses(formId) {
  return QuestionnaireResponse.countDocuments({ questionnaireId: formId });
}

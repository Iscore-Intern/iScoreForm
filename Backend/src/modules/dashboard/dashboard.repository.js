/**
 * Dashboard repository — the only layer that runs the results aggregation.
 * @module modules/dashboard/dashboard.repository
 */

import mongoose from 'mongoose';
import QuestionnaireResponse from '../questionnaire-response/questionnaire-response.model.js';

/** Question types the dashboard charts. Everything else is text/file and is only counted. */
const CHARTED_TYPES = ['multipleChoice', 'checkbox', 'rating', 'scale', 'number', 'date'];
const CATEGORICAL_TYPES = ['multipleChoice', 'checkbox', 'rating', 'scale'];
/** BSON types an individual answer value is allowed to be once unwound. */
const CATEGORICAL_VALUE_TYPES = ['string', 'int', 'long', 'double', 'decimal', 'bool'];

/**
 * Runs the results aggregation for a questionnaire in one round trip: a
 * shared match/unwind/project prefix feeds a $facet with one branch per
 * chart family, alongside a plain count of every response the form has.
 *
 * Responses stored before `questionId` existed carry none, so `key` comes
 * back `null` for them and every row also carries the raw question `text` —
 * the service falls back to matching on that.
 *
 * Checkbox answers have no server-side shape validation and land in a
 * `Mixed` field, so `categorical` wraps bare (non-array) answers into a
 * single-item array before unwinding, then drops anything that unwinds to
 * something other than a plain scalar (an object, a nested array, null).
 * An empty array answer counts toward `answered` but unwinds to nothing, so
 * it produces no bucket rows — that is expected, not a bug.
 * `hiddenQuestionKeys` is per-response, not per-answer-row, so it cannot be
 * read off the `$unwind`ed `responses` pipeline the rest of this aggregation
 * shares — it is grouped in its own promise instead.
 * @param {string} formId
 * @returns {Promise<{ totalResponses: number, answered: Array, categorical: Array, numeric: Array, dates: Array, hiddenCounts: Array }>}
 */
export async function aggregateDashboard(formId) {
  const questionnaireId = new mongoose.Types.ObjectId(formId);

  const [totalResponses, [facets], hiddenCounts] = await Promise.all([
    QuestionnaireResponse.countDocuments({ questionnaireId }),
    QuestionnaireResponse.aggregate([
      { $match: { questionnaireId } },
      { $unwind: '$responses' },
      { $match: { 'responses.type': { $in: CHARTED_TYPES } } },
      {
        $project: {
          _id: 0,
          // questionKey survives an edit; questionId does not, but is all that
          // answers stored before the key existed have. The service treats an
          // identity that matches no live question as absent and falls back to
          // the text, which is how those older answers stay attached.
          key: {
            $ifNull: [
              '$responses.questionKey',
              { $cond: [{ $ifNull: ['$responses.questionId', false] }, { $toString: '$responses.questionId' }, null] },
            ],
          },
          text: '$responses.question',
          type: '$responses.type',
          answer: '$responses.answer',
        },
      },
      {
        $facet: {
          answered: [
            { $group: { _id: { key: '$key', text: '$text', type: '$type' }, count: { $sum: 1 } } },
            { $project: { _id: 0, key: '$_id.key', text: '$_id.text', type: '$_id.type', count: 1 } },
          ],
          categorical: [
            { $match: { type: { $in: CATEGORICAL_TYPES } } },
            {
              $project: {
                key: 1,
                text: 1,
                type: 1,
                value: { $cond: [{ $isArray: '$answer' }, '$answer', ['$answer']] },
              },
            },
            { $unwind: '$value' },
            { $match: { $expr: { $in: [{ $type: '$value' }, CATEGORICAL_VALUE_TYPES] } } },
            {
              $group: {
                _id: { key: '$key', text: '$text', type: '$type', value: '$value' },
                count: { $sum: 1 },
              },
            },
            {
              $project: {
                _id: 0,
                key: '$_id.key',
                text: '$_id.text',
                type: '$_id.type',
                value: '$_id.value',
                count: 1,
              },
            },
          ],
          numeric: [
            { $match: { type: 'number' } },
            {
              $project: {
                key: 1,
                text: 1,
                type: 1,
                num: { $convert: { input: '$answer', to: 'double', onError: null, onNull: null } },
              },
            },
            { $match: { num: { $ne: null } } },
            {
              $group: {
                _id: { key: '$key', text: '$text', type: '$type' },
                count: { $sum: 1 },
                min: { $min: '$num' },
                max: { $max: '$num' },
                sum: { $sum: '$num' },
              },
            },
            {
              $project: {
                _id: 0,
                key: '$_id.key',
                text: '$_id.text',
                type: '$_id.type',
                count: 1,
                min: 1,
                max: 1,
                sum: 1,
              },
            },
          ],
          dates: [
            { $match: { type: 'date' } },
            {
              $project: {
                key: 1,
                text: 1,
                type: 1,
                date: { $convert: { input: '$answer', to: 'date', onError: null, onNull: null } },
              },
            },
            { $match: { date: { $ne: null } } },
            {
              $project: {
                key: 1,
                text: 1,
                type: 1,
                month: { $dateToString: { format: '%Y-%m', date: '$date' } },
              },
            },
            {
              $group: {
                _id: { key: '$key', text: '$text', type: '$type', month: '$month' },
                count: { $sum: 1 },
              },
            },
            {
              $project: {
                _id: 0,
                key: '$_id.key',
                text: '$_id.text',
                type: '$_id.type',
                month: '$_id.month',
                count: 1,
              },
            },
          ],
        },
      },
    ]),
    QuestionnaireResponse.aggregate([
      { $match: { questionnaireId } },
      { $unwind: '$hiddenQuestionKeys' },
      { $group: { _id: '$hiddenQuestionKeys', count: { $sum: 1 } } },
      { $project: { _id: 0, key: '$_id', count: 1 } },
    ]),
  ]);

  // A form with no responses at all leaves nothing for $facet to emit.
  return { totalResponses, answered: [], categorical: [], numeric: [], dates: [], ...facets, hiddenCounts };
}

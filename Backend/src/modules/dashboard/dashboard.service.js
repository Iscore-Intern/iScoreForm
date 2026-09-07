/**
 * Dashboard service — turns the raw aggregation into chart-ready data.
 * @module modules/dashboard/dashboard.service
 */

import ApiError from '../../utils/ApiError.js';
import * as questionnaireRepo from '../questionnaire/questionnaire.repository.js';
import * as dashboardRepo from './dashboard.repository.js';
import { buildRowResolver, questionKeyOf } from '../../shared/branching.js';

/** Question types free-text or file — never charted, only counted toward excludedCount. */
const EXCLUDED_TYPES = ['short', 'long', 'email', 'file'];
const CATEGORICAL_TYPES = ['multipleChoice', 'checkbox', 'rating', 'scale'];

const RATING_VALUES = ['1', '2', '3', '4', '5'];
const SCALE_VALUES = ['very_happy', 'happy', 'neutral', 'not_happy', 'very_unhappy'];

function round1(n) {
  return Math.round(n * 10) / 10;
}

function round2(n) {
  return Math.round(n * 100) / 100;
}

/**
 * Author-ordered bucket keys for a categorical question, with any answer
 * value that does not match an option (e.g. an option renamed after
 * responses came in) appended at the end.
 * @param {object} question
 * @param {Map<string, number>} counts - value -> count
 * @returns {Array<string>}
 */
function orderedBucketValues(question, counts) {
  let known;
  if (question.type === 'multipleChoice' || question.type === 'checkbox') {
    known = (question.options || []).filter((option) => option && option.trim());
  } else if (question.type === 'rating') {
    known = RATING_VALUES;
  } else {
    known = SCALE_VALUES;
  }

  const extra = [...counts.keys()].filter((value) => !known.includes(value));
  return [...known, ...extra];
}

/** Every month from `from` to `to` inclusive, as 'YYYY-MM' strings. */
function fillMonthGaps(from, to) {
  if (!from || !to) return [];

  const months = [];
  let [year, month] = from.split('-').map(Number);
  const [endYear, endMonth] = to.split('-').map(Number);

  while (year < endYear || (year === endYear && month <= endMonth)) {
    months.push(`${year}-${String(month).padStart(2, '0')}`);
    month += 1;
    if (month > 12) {
      month = 1;
      year += 1;
    }
  }
  return months;
}

/**
 * Builds the results dashboard for a questionnaire: one chart-ready summary
 * per closed-ended question, plus response totals. Every questionnaire gets
 * one — there is no formType gate, and a closed or soft-deleted form still
 * reports, since its responses stay readable through retention.
 * @param {string} formId
 * @returns {Promise<object>}
 * @throws {ApiError} 404 if the form does not exist.
 */
export async function getDashboardData(formId) {
  const form = await questionnaireRepo.findById(formId);
  if (!form) {
    throw ApiError.notFound('This form could not be found. The link may be out of date.');
  }

  const { totalResponses, answered, categorical, numeric, dates, hiddenCounts } =
    await dashboardRepo.aggregateDashboard(formId);

  // Each row is resolved to one question rather than filtered per question, so
  // two questions sharing the same wording cannot both claim the same answers.
  const resolveRow = buildRowResolver(form.questions);
  const rowsFor = (rows, question) => rows.filter((row) => resolveRow(row) === question);

  // hiddenCounts is keyed by questionKey directly (it comes from
  // hiddenQuestionKeys, not from an answer row), so it is looked up by key
  // rather than through resolveRow.
  const notShownCountByKey = new Map(hiddenCounts.map((row) => [row.key, row.count]));

  const questions = [];
  let excludedCount = 0;

  for (const question of form.questions) {
    if (EXCLUDED_TYPES.includes(question.type)) {
      excludedCount += 1;
      continue;
    }

    const answeredCount = answered
      .filter((row) => resolveRow(row) === question)
      .reduce((sum, row) => sum + row.count, 0);
    const notShownCount = notShownCountByKey.get(questionKeyOf(question)) || 0;
    const shownCount = Math.max(totalResponses - notShownCount, 0);
    // Skipped means "saw it and left it blank" — someone it was never shown
    // to was never given the chance to skip it.
    const skippedCount = Math.max(shownCount - answeredCount, 0);

    const base = {
      questionId: String(question._id),
      text: question.text,
      type: question.type,
      answeredCount,
      skippedCount,
      notShownCount,
      shownCount,
    };

    if (CATEGORICAL_TYPES.includes(question.type)) {
      const counts = new Map();
      for (const row of rowsFor(categorical, question)) {
        const value = String(row.value);
        counts.set(value, (counts.get(value) || 0) + row.count);
      }

      const buckets = orderedBucketValues(question, counts).map((value) => {
        const count = counts.get(value) || 0;
        return {
          value,
          label: value,
          count,
          percentage: answeredCount > 0 ? round1((count / answeredCount) * 100) : 0,
        };
      });

      const entry = { ...base, buckets };
      if (question.type === 'rating') {
        entry.average =
          answeredCount > 0
            ? round2(buckets.reduce((sum, bucket) => sum + Number(bucket.value) * bucket.count, 0) / answeredCount)
            : null;
      }
      questions.push(entry);
    } else if (question.type === 'number') {
      const matched = rowsFor(numeric, question);
      const count = matched.reduce((sum, row) => sum + row.count, 0);
      const sum = matched.reduce((total, row) => total + row.sum, 0);

      questions.push({
        ...base,
        stats: {
          count,
          min: matched.length ? Math.min(...matched.map((row) => row.min)) : null,
          max: matched.length ? Math.max(...matched.map((row) => row.max)) : null,
          avg: count > 0 ? round2(sum / count) : null,
          sum: round2(sum),
        },
      });
    } else if (question.type === 'date') {
      const monthCounts = new Map();
      for (const row of rowsFor(dates, question)) {
        monthCounts.set(row.month, (monthCounts.get(row.month) || 0) + row.count);
      }

      const months = [...monthCounts.keys()].sort();
      const from = months[0] || null;
      const to = months[months.length - 1] || null;

      questions.push({
        ...base,
        range: { from, to },
        buckets: fillMonthGaps(from, to).map((month) => ({ month, count: monthCounts.get(month) || 0 })),
      });
    }
  }

  return {
    formId: String(form._id),
    title: form.title,
    totalResponses,
    generatedAt: new Date().toISOString(),
    excludedCount,
    questions,
  };
}

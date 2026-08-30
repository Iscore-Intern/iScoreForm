/**
 * Forms repository — combining questionnaires and prize draws.
 * @module modules/forms/forms.repository
 */

import Questionnaire from '../questionnaire/questionnaire.model.js';

/**
 * Lists all forms across collections with pagination.
 * @param {number} page
 * @param {number} limit
 * @returns {Promise<{ items: Array, total: number }>}
 */
export async function findAll(page, limit) {
  const skip = (page - 1) * limit;
  
  const pipeline = [
    // Forms in Recently Deleted are listed by their own endpoint, not here.
    { $match: { deletedAt: null } },
    { $project: { _id: 1, title: 1, status: 1, createdAt: 1, endDate: 1, formType: { $ifNull: ["$formType", "standard"] } } },
    { $unionWith: { 
        coll: "prizedraws", 
        pipeline: [
          { $match: { deletedAt: null } },
          { $project: { _id: 1, title: 1, status: 1, createdAt: 1, endDate: 1, formType: { $literal: 'prizeDraw' } } },
        ] 
      } 
    },
    { $sort: { createdAt: -1 } },
  ];

  // We need the total count before skipping/limiting
  const [totalResult, items] = await Promise.all([
    Questionnaire.aggregate([...pipeline, { $count: 'total' }]),
    Questionnaire.aggregate([...pipeline, { $skip: skip }, { $limit: limit }])
  ]);

  const total = totalResult[0]?.total || 0;
  return { items, total };
}

import axiosClient from './axiosClient';

/**
 * Gets the response analytics dashboard for a form: totals plus per-question
 * buckets for every closed-ended question type.
 * @param {string} formId
 * @returns {Promise<Object>}
 */
export const getDashboard = (formId) => {
  return axiosClient.get(`/forms/${formId}/dashboard`);
};

import axiosClient from './axiosClient';

/**
 * Lists all forms (questionnaires and prize draws).
 * @param {Object} params - { page, limit }
 * @returns {Promise<Object>}
 */
export const listForms = (params) => {
  return axiosClient.get('/forms', { params });
};

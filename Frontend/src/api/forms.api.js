import axiosClient from './axiosClient';

/**
 * Lists all forms (questionnaires and prize draws).
 * @param {Object} params - { page, limit }
 * @returns {Promise<Object>}
 */
export const listForms = (params) => {
  return axiosClient.get('/forms', { params });
};

/**
 * Lists the forms in Recently Deleted, with how long each has left.
 * @returns {Promise<{ items: Array, retentionDays: number }>}
 */
export const listDeletedForms = () => {
  return axiosClient.get('/forms/deleted');
};

/** Questionnaires and prize draws live in different collections. */
const basePathFor = (formType) =>
  formType === 'prizeDraw' ? '/prize-draws' : '/questionnaires';

/**
 * Moves a form to Recently Deleted. It stays recoverable, and its responses
 * stay readable, for the retention window.
 * @param {string} id
 * @param {string} formType - 'prizeDraw' | 'survey' | 'standard'
 * @returns {Promise<Object>}
 */
export const deleteForm = (id, formType) => {
  return axiosClient.delete(`${basePathFor(formType)}/${id}`);
};

/**
 * Brings a form back out of Recently Deleted.
 * @param {string} id
 * @param {string} formType - 'prizeDraw' | 'survey' | 'standard'
 * @returns {Promise<Object>}
 */
export const restoreForm = (id, formType) => {
  return axiosClient.post(`${basePathFor(formType)}/${id}/restore`);
};


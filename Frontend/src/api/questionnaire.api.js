import axiosClient from './axiosClient';

/**
 * Creates a new questionnaire.
 * @param {Object} payload 
 * @returns {Promise<Object>}
 */
export const createQuestionnaire = (payload) => {
  return axiosClient.post('/questionnaires', payload);
};

/**
 * Lists questionnaires (used to pick the one that gates a prize draw).
 * @param {Object} params - { page, limit, status }
 * @returns {Promise<Object>}
 */
export const listQuestionnaires = (params) => {
  return axiosClient.get('/questionnaires', { params });
};

/**
 * Saves changes to an existing questionnaire.
 * @param {string} id
 * @param {Object} payload - Only the fields being changed.
 * @returns {Promise<Object>}
 */
export const updateQuestionnaire = (id, payload) => {
  return axiosClient.put(`/questionnaires/${id}`, payload);
};

/**
 * Gets a single questionnaire by ID.
 * @param {string} id 
 * @returns {Promise<Object>}
 */
export const getQuestionnaireById = (id) => {
  return axiosClient.get(`/questionnaires/${id}`);
};

/**
 * Submits a response to a questionnaire.
 * @param {string} id - Questionnaire ID
 * @param {Object} payload - { responses: [{ question, type, answer }] } or FormData
 * @returns {Promise<Object>}
 */
export const submitQuestionnaireResponse = (id, payload) => {
  return axiosClient.post(`/questionnaires/${id}/responses`, payload);
};

/**
 * Checks whether an employee has already answered a questionnaire, so the
 * responder is told before they fill the form in rather than after.
 * @param {string} id - Questionnaire ID
 * @param {string} employeeId
 * @returns {Promise<{ hasResponded: boolean }>}
 */
export const checkQuestionnaireResponse = (id, employeeId) => {
  return axiosClient.get(`/questionnaires/${id}/responses/check`, {
    params: { employeeId },
  });
};

/**
 * Uploads a banner image for a questionnaire.
 * @param {string} id
 * @param {FormData} formData - Contains the 'banner' file
 * @returns {Promise<Object>}
 */
export const uploadQuestionnaireBanner = (id, formData) => {
  return axiosClient.post(`/questionnaires/${id}/banner`, formData);
};

/**
 * Lists responses for a questionnaire (paginated/filtered).
 * @param {string} id 
 * @param {Object} params - { page, limit, employeeId, fileName }
 * @returns {Promise<Object>}
 */
export const listQuestionnaireResponses = (id, params) => {
  return axiosClient.get(`/questionnaires/${id}/responses`, { params });
};

/**
 * Uploads a background image for a questionnaire.
 * @param {string} id
 * @param {FormData} formData - Contains the 'background' file
 * @returns {Promise<Object>}
 */
export const uploadQuestionnaireBackground = (id, formData) => {
  return axiosClient.post(`/questionnaires/${id}/background`, formData);
};

/**
 * Removes the custom background image for a questionnaire.
 * @param {string} id
 * @returns {Promise<Object>}
 */
export const deleteQuestionnaireBackground = (id) => {
  return axiosClient.delete(`/questionnaires/${id}/background`);
};

/**
 * Exports all responses for a questionnaire as an XLSX file.
 * Returns a Blob (responseType: 'blob' bypasses the JSON unwrapper).
 * @param {string} id - Questionnaire ID
 * @returns {Promise<Blob>}
 */
export const exportQuestionnaireResponses = (id) => {
  return axiosClient.get(`/questionnaires/${id}/responses/export`, {
    responseType: 'blob',
  });
};


import axiosClient from './axiosClient';

/**
 * Creates a new prize draw.
 * @param {Object} payload 
 * @returns {Promise<Object>}
 */
export const createPrizeDraw = (payload) => {
  return axiosClient.post('/prize-draws', payload);
};

/**
 * Gets a single prize draw by ID.
 * @param {string} id 
 * @returns {Promise<Object>}
 */
export const getPrizeDrawById = (id) => {
  return axiosClient.get(`/prize-draws/${id}`);
};

/**
 * Enters a prize draw.
 * @param {string} id - Prize Draw ID
 * @param {Object} payload - { name, email, phone, consent }
 * @returns {Promise<Object>}
 */
export const submitPrizeDrawEntry = (id, payload) => {
  return axiosClient.post(`/prize-draws/${id}/entries`, payload);
};

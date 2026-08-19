import axiosClient from './axiosClient';

export const getSurveyDashboard = (formId) => {
  return axiosClient.get(`/forms/${formId}/survey-dashboard`);
};

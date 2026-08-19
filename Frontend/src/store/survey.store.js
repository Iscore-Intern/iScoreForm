import { create } from 'zustand';
import * as surveyApi from '../api/survey.api';

export const useSurveyStore = create((set) => ({
  dashboardData: null,
  isLoading: false,
  error: null,

  fetchDashboard: async (formId) => {
    set({ isLoading: true, error: null });
    try {
      const data = await surveyApi.getSurveyDashboard(formId);
      set({ dashboardData: data, isLoading: false });
    } catch (error) {
      set({ error: error.message, isLoading: false });
    }
  },

  clearDashboard: () => set({ dashboardData: null, error: null })
}));

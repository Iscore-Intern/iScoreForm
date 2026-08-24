import { create } from 'zustand';
import * as api from '../api/questionnaire.api';

export const useQuestionnaireStore = create((set) => ({
  activeItem: null,
  questionnairesData: null,
  responsesData: null,
  isLoading: false,
  error: null,

  // UI Actions
  clearError: () => set({ error: null }),
  
  // Async Actions
  fetchQuestionnaireById: async (id) => {
    set({ isLoading: true, error: null });
    try {
      const data = await api.getQuestionnaireById(id);
      set({ activeItem: data, isLoading: false });
      return data;
    } catch (error) {
      set({ error: error.message, isLoading: false });
      throw error;
    }
  },

  listQuestionnaires: async (params) => {
    set({ isLoading: true, error: null });
    try {
      const data = await api.listQuestionnaires(params);
      set({ questionnairesData: data, isLoading: false });
      return data;
    } catch (error) {
      set({ error: error.message, isLoading: false });
      throw error;
    }
  },

  createQuestionnaire: async (payload) => {
    set({ isLoading: true, error: null });
    try {
      const data = await api.createQuestionnaire(payload);
      set({ isLoading: false });
      return data; // Return the created item so the UI can use its ID
    } catch (error) {
      set({ error: error.message, isLoading: false });
      throw error;
    }
  },

  submitResponse: async (id, payload) => {
    set({ isLoading: true, error: null });
    try {
      const data = await api.submitQuestionnaireResponse(id, payload);
      set({ isLoading: false });
      return data;
    } catch (error) {
      set({ error: error.message, isLoading: false });
      throw error;
    }
  },

  uploadBanner: async (id, formData) => {
    set({ isLoading: true, error: null });
    try {
      const data = await api.uploadQuestionnaireBanner(id, formData);
      set({ isLoading: false });
      return data;
    } catch (error) {
      set({ error: error.message, isLoading: false });
      throw error;
    }
  },

  listResponses: async (id, params) => {
    set({ isLoading: true, error: null, responsesData: null });
    try {
      const data = await api.listQuestionnaireResponses(id, params);
      set({ responsesData: data, isLoading: false });
      return data;
    } catch (error) {
      set({ error: error.message, isLoading: false });
      throw error;
    }
  }
}));

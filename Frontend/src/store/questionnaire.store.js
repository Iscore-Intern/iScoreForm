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

  // Deliberately leaves isLoading and error alone: this runs in the background
  // while the responder is still filling the form, and flipping either would
  // flash the error banner and disable the submit button. The server-side
  // 409 is the real guard, so a failed check is treated as "not a duplicate".
  checkDuplicate: async (id, employeeId) => {
    try {
      const data = await api.checkQuestionnaireResponse(id, employeeId);
      return Boolean(data?.hasResponded);
    } catch {
      return false;
    }
  },

  updateQuestionnaire: async (id, payload) => {
    set({ isLoading: true, error: null });
    try {
      const data = await api.updateQuestionnaire(id, payload);
      set({ activeItem: data, isLoading: false });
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

  uploadBackground: async (id, formData) => {
    set({ isLoading: true, error: null });
    try {
      const data = await api.uploadQuestionnaireBackground(id, formData);
      set((state) => ({
        isLoading: false,
        activeItem: state.activeItem ? { ...state.activeItem, backgroundImage: data?.backgroundImage } : state.activeItem,
      }));
      return data;
    } catch (error) {
      set({ error: error.message, isLoading: false });
      throw error;
    }
  },

  deleteBackground: async (id) => {
    set({ isLoading: true, error: null });
    try {
      const data = await api.deleteQuestionnaireBackground(id);
      set((state) => ({
        isLoading: false,
        activeItem: state.activeItem ? { ...state.activeItem, backgroundImage: null } : state.activeItem,
      }));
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

import { create } from 'zustand';
import * as api from '../api/forms.api';

export const useFormsStore = create((set) => ({
  formsData: null,
  isLoading: false,
  error: null,

  deletedData: null,

  listDeletedForms: async () => {
    set({ isLoading: true, error: null });
    try {
      const data = await api.listDeletedForms();
      set({ deletedData: data, isLoading: false });
      return data;
    } catch (error) {
      set({ error: error.message, isLoading: false });
      throw error;
    }
  },

  deleteForm: async (id, formType) => {
    set({ isLoading: true, error: null });
    try {
      const data = await api.deleteForm(id, formType);
      set({ isLoading: false });
      return data;
    } catch (error) {
      set({ error: error.message, isLoading: false });
      throw error;
    }
  },

  restoreForm: async (id, formType) => {
    set({ isLoading: true, error: null });
    try {
      const data = await api.restoreForm(id, formType);
      set({ isLoading: false });
      return data;
    } catch (error) {
      set({ error: error.message, isLoading: false });
      throw error;
    }
  },

  listForms: async (params) => {
    set({ isLoading: true, error: null });
    try {
      const data = await api.listForms(params);
      set({ formsData: data, isLoading: false });
      return data;
    } catch (error) {
      set({ error: error.message, isLoading: false });
      throw error;
    }
  }
}));

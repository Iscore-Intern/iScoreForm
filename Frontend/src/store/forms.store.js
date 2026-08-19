import { create } from 'zustand';
import * as api from '../api/forms.api';

export const useFormsStore = create((set) => ({
  formsData: null,
  isLoading: false,
  error: null,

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

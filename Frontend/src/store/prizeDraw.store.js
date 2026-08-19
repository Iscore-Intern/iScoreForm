import { create } from 'zustand';
import * as api from '../api/prizeDraw.api';

export const usePrizeDrawStore = create((set) => ({
  activeItem: null,
  isLoading: false,
  error: null,

  // UI Actions
  clearError: () => set({ error: null }),

  // Async Actions
  fetchPrizeDrawById: async (id) => {
    set({ isLoading: true, error: null });
    try {
      const data = await api.getPrizeDrawById(id);
      set({ activeItem: data, isLoading: false });
      return data;
    } catch (error) {
      set({ error: error.message, isLoading: false });
      throw error;
    }
  },

  createPrizeDraw: async (payload) => {
    set({ isLoading: true, error: null });
    try {
      const data = await api.createPrizeDraw(payload);
      set({ isLoading: false });
      return data; 
    } catch (error) {
      set({ error: error.message, isLoading: false });
      throw error;
    }
  },

  submitEntry: async (id, payload) => {
    set({ isLoading: true, error: null });
    try {
      const data = await api.submitPrizeDrawEntry(id, payload);
      set({ isLoading: false });
      return data;
    } catch (error) {
      set({ error: error.message, isLoading: false });
      throw error;
    }
  },
}));

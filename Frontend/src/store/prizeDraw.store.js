import { create } from 'zustand';
import * as api from '../api/prizeDraw.api';

export const usePrizeDrawStore = create((set) => ({
  activeItem: null,
  entriesData: null,
  isDrawing: false,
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

  listEntries: async (id, params) => {
    set({ isLoading: true, error: null });
    try {
      const data = await api.listPrizeDrawEntries(id, params);
      set({ entriesData: data, isLoading: false });
      return data;
    } catch (error) {
      set({ error: error.message, isLoading: false });
      throw error;
    }
  },

  clearEntries: () => set({ entriesData: null }),

  fetchWheel: async (id) => {
    const data = await api.getPrizeDrawWheel(id);
    return data;
  },

  drawWinner: async (id) => {
    set({ isDrawing: true, error: null });
    try {
      const data = await api.drawPrizeDrawWinner(id);
      // Keep the draw in sync so the winners list and lock state follow along.
      set((state) => ({
        isDrawing: false,
        activeItem: state.activeItem ? { ...state.activeItem, winners: data.winners } : state.activeItem,
      }));
      return data;
    } catch (error) {
      set({ error: error.message, isDrawing: false });
      throw error;
    }
  },

  resetWinners: async (id) => {
    set({ isDrawing: true, error: null });
    try {
      const data = await api.resetPrizeDrawWinners(id);
      set((state) => ({
        isDrawing: false,
        activeItem: state.activeItem ? { ...state.activeItem, winners: [] } : state.activeItem,
      }));
      return data;
    } catch (error) {
      set({ error: error.message, isDrawing: false });
      throw error;
    }
  },
}));

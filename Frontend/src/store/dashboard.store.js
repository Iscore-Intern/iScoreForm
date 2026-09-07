import { create } from 'zustand';
import * as dashboardApi from '../api/dashboard.api';

export const useDashboardStore = create((set) => ({
  dashboardData: null,
  isLoading: false,
  error: null,

  fetchDashboard: async (formId) => {
    set({ isLoading: true, error: null });
    try {
      const data = await dashboardApi.getDashboard(formId);
      set({ dashboardData: data, isLoading: false });
    } catch (error) {
      set({ error: error.message, isLoading: false });
    }
  },

  clearDashboard: () => set({ dashboardData: null, error: null }),
}));

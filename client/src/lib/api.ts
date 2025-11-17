import axios from 'axios';
import type {
  BudgetCategory,
  BudgetLine,
  ActualLine,
  VarianceAnalysis,
  MonthlyPerformance,
  TrendAnalysis,
  LongTermPlan,
  LongTermPlanLine,
  DashboardSummary
} from '../../../shared/types';

const API_BASE = '/api';

const api = axios.create({
  baseURL: API_BASE,
  headers: {
    'Content-Type': 'application/json'
  }
});

// Budget API
export const budgetAPI = {
  getCategories: () => api.get<BudgetCategory[]>('/budget/categories'),
  createCategory: (category: Omit<BudgetCategory, 'id'>) =>
    api.post<BudgetCategory>('/budget/categories', category),
  getBudgetLines: (fiscalYear: number, categoryId?: number) =>
    api.get<BudgetLine[]>(`/budget/lines/${fiscalYear}`, { params: { categoryId } }),
  saveBudgetLine: (line: Omit<BudgetLine, 'id' | 'createdAt' | 'updatedAt'>) =>
    api.post<BudgetLine>('/budget/lines', line),
  deleteBudgetLine: (id: number) => api.delete(`/budget/lines/${id}`),
  getSummary: (fiscalYear: number) =>
    api.get<{ totalRevenue: number; totalExpense: number; netBudget: number }>(
      `/budget/summary/${fiscalYear}`
    )
};

// Actuals API
export const actualsAPI = {
  getActualLines: (fiscalYear: number, categoryId?: number, month?: number) =>
    api.get<ActualLine[]>(`/actuals/lines/${fiscalYear}`, { params: { categoryId, month } }),
  createActualLine: (line: Omit<ActualLine, 'id' | 'createdAt' | 'updatedAt'>) =>
    api.post<ActualLine>('/actuals/lines', line),
  updateActualLine: (id: number, updates: Partial<Omit<ActualLine, 'id' | 'createdAt' | 'updatedAt'>>) =>
    api.put<ActualLine>(`/actuals/lines/${id}`, updates),
  deleteActualLine: (id: number) => api.delete(`/actuals/lines/${id}`),
  getSummary: (fiscalYear: number) =>
    api.get<{ totalRevenue: number; totalExpense: number; netActual: number }>(
      `/actuals/summary/${fiscalYear}`
    )
};

// Variance API
export const varianceAPI = {
  getAnalysis: (fiscalYear: number, month?: number) =>
    api.get<VarianceAnalysis[]>(`/variance/analysis/${fiscalYear}`, { params: { month } }),
  getMonthlyPerformance: (fiscalYear: number) =>
    api.get<MonthlyPerformance[]>(`/variance/monthly/${fiscalYear}`),
  getTopVariances: (fiscalYear: number, limit?: number) =>
    api.get<VarianceAnalysis[]>(`/variance/top/${fiscalYear}`, { params: { limit } }),
  getYTDVariance: (fiscalYear: number, month: number) =>
    api.get(`/variance/ytd/${fiscalYear}/${month}`)
};

// Forecast API
export const forecastAPI = {
  getTrend: (categoryId: number, fiscalYear: number, lookback?: number) =>
    api.get<TrendAnalysis>(`/forecast/trend/${categoryId}/${fiscalYear}`, { params: { lookback } }),
  getAllTrends: (fiscalYear: number) =>
    api.get<TrendAnalysis[]>(`/forecast/trends/${fiscalYear}`),
  getForecast: (categoryId: number, fiscalYear: number, months?: number) =>
    api.get(`/forecast/forecast/${categoryId}/${fiscalYear}`, { params: { months } }),
  getCostOfService: (categoryId: number, fiscalYear: number) =>
    api.get(`/forecast/cost-of-service/${categoryId}/${fiscalYear}`)
};

// Planning API
export const planningAPI = {
  getAllPlans: () => api.get<LongTermPlan[]>('/planning/plans'),
  getPlan: (id: number) => api.get<LongTermPlan>(`/planning/plans/${id}`),
  createPlan: (plan: Omit<LongTermPlan, 'id' | 'createdAt' | 'updatedAt'>) =>
    api.post<LongTermPlan>('/planning/plans', plan),
  updatePlan: (id: number, updates: Partial<Omit<LongTermPlan, 'id' | 'createdAt' | 'updatedAt'>>) =>
    api.put<LongTermPlan>(`/planning/plans/${id}`, updates),
  deletePlan: (id: number) => api.delete(`/planning/plans/${id}`),
  getPlanLines: (planId: number) =>
    api.get<LongTermPlanLine[]>(`/planning/plans/${planId}/lines`),
  savePlanLine: (planId: number, line: Omit<LongTermPlanLine, 'id'>) =>
    api.post<LongTermPlanLine>(`/planning/plans/${planId}/lines`, line),
  deletePlanLine: (id: number) => api.delete(`/planning/lines/${id}`),
  generatePlan: (data: {
    planName: string;
    description: string;
    baseFiscalYear: number;
    startYear: number;
    endYear: number;
    assumptions: string;
  }) => api.post<LongTermPlan>('/planning/plans/generate', data)
};

// Dashboard API
export const dashboardAPI = {
  getSummary: (fiscalYear: number, month: number) =>
    api.get<DashboardSummary>(`/dashboard/${fiscalYear}/${month}`)
};

export default api;

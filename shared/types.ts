// Shared types for both client and server

export interface BudgetCategory {
  id: number;
  name: string;
  type: 'revenue' | 'expense';
  description?: string;
  parentCategoryId?: number;
}

export interface BudgetLine {
  id: number;
  fiscalYear: number;
  categoryId: number;
  month: number;
  amount: number;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ActualLine {
  id: number;
  fiscalYear: number;
  categoryId: number;
  month: number;
  amount: number;
  description?: string;
  transactionDate: string;
  createdAt: string;
  updatedAt: string;
}

export interface VarianceAnalysis {
  categoryId: number;
  categoryName: string;
  type: 'revenue' | 'expense';
  budgeted: number;
  actual: number;
  variance: number;
  variancePercent: number;
  month: number;
  fiscalYear: number;
}

export interface MonthlyPerformance {
  month: number;
  fiscalYear: number;
  totalRevenueBudget: number;
  totalRevenueActual: number;
  totalExpenseBudget: number;
  totalExpenseActual: number;
  netBudget: number;
  netActual: number;
  revenueVariance: number;
  expenseVariance: number;
  netVariance: number;
}

export interface TrendAnalysis {
  categoryId: number;
  categoryName: string;
  dataPoints: {
    month: number;
    fiscalYear: number;
    amount: number;
  }[];
  trend: 'increasing' | 'decreasing' | 'stable';
  avgMonthlyChange: number;
  projectedNext: number;
}

export interface LongTermPlan {
  id: number;
  name: string;
  description?: string;
  startYear: number;
  endYear: number;
  assumptions: string;
  createdAt: string;
  updatedAt: string;
}

export interface LongTermPlanLine {
  id: number;
  planId: number;
  categoryId: number;
  fiscalYear: number;
  projectedAmount: number;
  growthRate?: number;
  notes?: string;
}

export interface FiscalYear {
  year: number;
  startDate: string;
  endDate: string;
  isActive: boolean;
}

export interface DashboardSummary {
  currentFiscalYear: number;
  currentMonth: number;
  ytdRevenueBudget: number;
  ytdRevenueActual: number;
  ytdExpenseBudget: number;
  ytdExpenseActual: number;
  ytdNetBudget: number;
  ytdNetActual: number;
  monthlyPerformance: MonthlyPerformance[];
  topVariances: VarianceAnalysis[];
}

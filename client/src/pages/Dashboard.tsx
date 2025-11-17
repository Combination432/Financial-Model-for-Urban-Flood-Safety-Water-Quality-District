import { useEffect, useState } from 'react';
import { dashboardAPI } from '../lib/api';
import { formatCurrency, formatPercent, getMonthName, getVarianceColor } from '../lib/utils';
import { LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import type { DashboardSummary } from '../../../shared/types';
import { TrendingUp, TrendingDown, DollarSign, AlertCircle } from 'lucide-react';

export default function Dashboard() {
  const [dashboard, setDashboard] = useState<DashboardSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [fiscalYear, setFiscalYear] = useState(2024);
  const [currentMonth, setCurrentMonth] = useState(5);

  useEffect(() => {
    loadDashboard();
  }, [fiscalYear, currentMonth]);

  const loadDashboard = async () => {
    try {
      setLoading(true);
      const response = await dashboardAPI.getSummary(fiscalYear, currentMonth);
      setDashboard(response.data);
    } catch (error) {
      console.error('Failed to load dashboard:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-lg text-gray-600">Loading dashboard...</div>
      </div>
    );
  }

  if (!dashboard) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-lg text-red-600">Failed to load dashboard data</div>
      </div>
    );
  }

  const revenueVariance = dashboard.ytdRevenueActual - dashboard.ytdRevenueBudget;
  const expenseVariance = dashboard.ytdExpenseActual - dashboard.ytdExpenseBudget;
  const netVariance = dashboard.ytdNetActual - dashboard.ytdNetBudget;

  const monthlyChartData = dashboard.monthlyPerformance.map(mp => ({
    month: getMonthName(mp.month).substring(0, 3),
    'Revenue Budget': mp.totalRevenueBudget,
    'Revenue Actual': mp.totalRevenueActual,
    'Expense Budget': mp.totalExpenseBudget,
    'Expense Actual': mp.totalExpenseActual,
  }));

  return (
    <div className="px-4 py-6 space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Financial Dashboard</h1>
          <p className="text-gray-600 mt-1">FY {fiscalYear} - YTD through {getMonthName(currentMonth)}</p>
        </div>
        <div className="flex gap-4">
          <div>
            <label className="label">Fiscal Year</label>
            <select
              value={fiscalYear}
              onChange={(e) => setFiscalYear(Number(e.target.value))}
              className="input"
            >
              <option value={2024}>FY 2024</option>
              <option value={2025}>FY 2025</option>
              <option value={2026}>FY 2026</option>
            </select>
          </div>
          <div>
            <label className="label">Through Month</label>
            <select
              value={currentMonth}
              onChange={(e) => setCurrentMonth(Number(e.target.value))}
              className="input"
            >
              {Array.from({ length: 12 }, (_, i) => i + 1).map(m => (
                <option key={m} value={m}>{getMonthName(m)}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {/* Revenue Card */}
        <div className="card">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">YTD Revenue</p>
              <p className="text-2xl font-bold text-gray-900 mt-1">
                {formatCurrency(dashboard.ytdRevenueActual)}
              </p>
              <p className="text-sm text-gray-500 mt-1">
                Budget: {formatCurrency(dashboard.ytdRevenueBudget)}
              </p>
            </div>
            <div className={`p-3 rounded-full ${revenueVariance >= 0 ? 'bg-green-100' : 'bg-red-100'}`}>
              {revenueVariance >= 0 ? (
                <TrendingUp className="text-green-600" size={24} />
              ) : (
                <TrendingDown className="text-red-600" size={24} />
              )}
            </div>
          </div>
          <div className="mt-4">
            <span className={`text-sm font-semibold ${getVarianceColor(revenueVariance, 'revenue')}`}>
              {formatPercent((revenueVariance / dashboard.ytdRevenueBudget) * 100)}
            </span>
            <span className="text-sm text-gray-600 ml-2">vs budget</span>
          </div>
        </div>

        {/* Expense Card */}
        <div className="card">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">YTD Expenses</p>
              <p className="text-2xl font-bold text-gray-900 mt-1">
                {formatCurrency(dashboard.ytdExpenseActual)}
              </p>
              <p className="text-sm text-gray-500 mt-1">
                Budget: {formatCurrency(dashboard.ytdExpenseBudget)}
              </p>
            </div>
            <div className={`p-3 rounded-full ${expenseVariance <= 0 ? 'bg-green-100' : 'bg-red-100'}`}>
              <DollarSign className={expenseVariance <= 0 ? 'text-green-600' : 'text-red-600'} size={24} />
            </div>
          </div>
          <div className="mt-4">
            <span className={`text-sm font-semibold ${getVarianceColor(expenseVariance, 'expense')}`}>
              {formatPercent((expenseVariance / dashboard.ytdExpenseBudget) * 100)}
            </span>
            <span className="text-sm text-gray-600 ml-2">vs budget</span>
          </div>
        </div>

        {/* Net Position Card */}
        <div className="card">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">YTD Net Position</p>
              <p className="text-2xl font-bold text-gray-900 mt-1">
                {formatCurrency(dashboard.ytdNetActual)}
              </p>
              <p className="text-sm text-gray-500 mt-1">
                Budget: {formatCurrency(dashboard.ytdNetBudget)}
              </p>
            </div>
            <div className={`p-3 rounded-full ${netVariance >= 0 ? 'bg-green-100' : 'bg-red-100'}`}>
              {netVariance >= 0 ? (
                <TrendingUp className="text-green-600" size={24} />
              ) : (
                <TrendingDown className="text-red-600" size={24} />
              )}
            </div>
          </div>
          <div className="mt-4">
            <span className={`text-sm font-semibold ${netVariance >= 0 ? 'text-green-600' : 'text-red-600'}`}>
              {formatCurrency(netVariance)}
            </span>
            <span className="text-sm text-gray-600 ml-2">variance</span>
          </div>
        </div>

        {/* Variance Alert Card */}
        <div className="card bg-yellow-50 border border-yellow-200">
          <div className="flex items-center gap-3">
            <AlertCircle className="text-yellow-600" size={24} />
            <div>
              <p className="text-sm font-medium text-gray-900">Top Variances</p>
              <p className="text-2xl font-bold text-gray-900 mt-1">
                {dashboard.topVariances.length}
              </p>
              <p className="text-sm text-gray-600 mt-1">items require attention</p>
            </div>
          </div>
        </div>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Monthly Performance Chart */}
        <div className="card">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Monthly Performance - Revenue</h2>
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={monthlyChartData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="month" />
              <YAxis tickFormatter={(value) => `$${(value / 1000).toFixed(0)}k`} />
              <Tooltip formatter={(value: number) => formatCurrency(value)} />
              <Legend />
              <Line type="monotone" dataKey="Revenue Budget" stroke="#3b82f6" strokeWidth={2} />
              <Line type="monotone" dataKey="Revenue Actual" stroke="#10b981" strokeWidth={2} />
            </LineChart>
          </ResponsiveContainer>
        </div>

        <div className="card">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Monthly Performance - Expenses</h2>
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={monthlyChartData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="month" />
              <YAxis tickFormatter={(value) => `$${(value / 1000).toFixed(0)}k`} />
              <Tooltip formatter={(value: number) => formatCurrency(value)} />
              <Legend />
              <Line type="monotone" dataKey="Expense Budget" stroke="#f59e0b" strokeWidth={2} />
              <Line type="monotone" dataKey="Expense Actual" stroke="#ef4444" strokeWidth={2} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Top Variances Table */}
      <div className="card">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Top Variances</h2>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Category
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Type
                </th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Budget
                </th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Actual
                </th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Variance
                </th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Variance %
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {dashboard.topVariances.slice(0, 10).map((variance, idx) => (
                <tr key={idx}>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                    {variance.categoryName}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 capitalize">
                    {variance.type}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 text-right">
                    {formatCurrency(variance.budgeted)}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 text-right">
                    {formatCurrency(variance.actual)}
                  </td>
                  <td className={`px-6 py-4 whitespace-nowrap text-sm font-medium text-right ${getVarianceColor(variance.variance, variance.type)}`}>
                    {formatCurrency(variance.variance)}
                  </td>
                  <td className={`px-6 py-4 whitespace-nowrap text-sm font-medium text-right ${getVarianceColor(variance.variance, variance.type)}`}>
                    {formatPercent(variance.variancePercent)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

import { useEffect, useState } from 'react';
import { varianceAPI } from '../lib/api';
import { formatCurrency, formatPercent, getMonthName, getVarianceColor, exportToCSV } from '../lib/utils';
import type { VarianceAnalysis, MonthlyPerformance } from '../../../shared/types';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, LineChart, Line } from 'recharts';
import { Download, TrendingUp, TrendingDown } from 'lucide-react';

export default function Variance() {
  const [variances, setVariances] = useState<VarianceAnalysis[]>([]);
  const [monthlyPerformance, setMonthlyPerformance] = useState<MonthlyPerformance[]>([]);
  const [fiscalYear, setFiscalYear] = useState(2024);
  const [selectedMonth, setSelectedMonth] = useState<number | undefined>();
  const [filterType, setFilterType] = useState<'all' | 'revenue' | 'expense'>('all');

  useEffect(() => {
    loadData();
  }, [fiscalYear, selectedMonth]);

  const loadData = async () => {
    try {
      const [varianceRes, monthlyRes] = await Promise.all([
        varianceAPI.getAnalysis(fiscalYear, selectedMonth),
        varianceAPI.getMonthlyPerformance(fiscalYear)
      ]);
      setVariances(varianceRes.data);
      setMonthlyPerformance(monthlyRes.data);
    } catch (error) {
      console.error('Failed to load variance data:', error);
    }
  };

  const handleExport = () => {
    const exportData = filteredVariances.map(v => ({
      Category: v.categoryName,
      Type: v.type,
      Month: getMonthName(v.month),
      Budget: v.budgeted,
      Actual: v.actual,
      Variance: v.variance,
      'Variance %': v.variancePercent.toFixed(2)
    }));
    exportToCSV(exportData, `variance_analysis_fy${fiscalYear}_${Date.now()}.csv`);
  };

  const filteredVariances = variances.filter(v =>
    filterType === 'all' ? true : v.type === filterType
  );

  const revenueVariances = variances.filter(v => v.type === 'revenue');
  const expenseVariances = variances.filter(v => v.type === 'expense');

  const totalRevenueBudget = revenueVariances.reduce((sum, v) => sum + v.budgeted, 0);
  const totalRevenueActual = revenueVariances.reduce((sum, v) => sum + v.actual, 0);
  const totalExpenseBudget = expenseVariances.reduce((sum, v) => sum + v.budgeted, 0);
  const totalExpenseActual = expenseVariances.reduce((sum, v) => sum + v.actual, 0);

  const revenueVariance = totalRevenueActual - totalRevenueBudget;
  const expenseVariance = totalExpenseActual - totalExpenseBudget;

  const monthlyChartData = monthlyPerformance.map(mp => ({
    month: getMonthName(mp.month).substring(0, 3),
    'Revenue Variance': mp.revenueVariance,
    'Expense Variance': -mp.expenseVariance, // Negative for better visualization
    'Net Variance': mp.netVariance
  }));

  return (
    <div className="px-4 py-6 space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Budget Variance Analysis</h1>
          <p className="text-gray-600 mt-1">Compare budgeted vs actual performance</p>
        </div>
        <div className="flex gap-4">
          <select
            value={fiscalYear}
            onChange={(e) => setFiscalYear(Number(e.target.value))}
            className="input"
          >
            <option value={2024}>FY 2024</option>
            <option value={2025}>FY 2025</option>
            <option value={2026}>FY 2026</option>
          </select>
          <select
            value={selectedMonth || ''}
            onChange={(e) => setSelectedMonth(e.target.value ? Number(e.target.value) : undefined)}
            className="input"
          >
            <option value="">All Months</option>
            {Array.from({ length: 12 }, (_, i) => i + 1).map(m => (
              <option key={m} value={m}>{getMonthName(m)}</option>
            ))}
          </select>
          <button onClick={handleExport} className="btn-secondary flex items-center gap-2">
            <Download size={18} />
            Export
          </button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="card">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Revenue Variance</p>
              <p className="text-2xl font-bold text-gray-900 mt-1">
                {formatCurrency(Math.abs(revenueVariance))}
              </p>
              <p className="text-sm text-gray-500 mt-1">
                {formatPercent((revenueVariance / totalRevenueBudget) * 100)}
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
        </div>

        <div className="card">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Expense Variance</p>
              <p className="text-2xl font-bold text-gray-900 mt-1">
                {formatCurrency(Math.abs(expenseVariance))}
              </p>
              <p className="text-sm text-gray-500 mt-1">
                {formatPercent((expenseVariance / totalExpenseBudget) * 100)}
              </p>
            </div>
            <div className={`p-3 rounded-full ${expenseVariance <= 0 ? 'bg-green-100' : 'bg-red-100'}`}>
              {expenseVariance <= 0 ? (
                <TrendingDown className="text-green-600" size={24} />
              ) : (
                <TrendingUp className="text-red-600" size={24} />
              )}
            </div>
          </div>
        </div>

        <div className="card">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Net Variance</p>
              <p className="text-2xl font-bold text-gray-900 mt-1">
                {formatCurrency(Math.abs(revenueVariance - expenseVariance))}
              </p>
              <p className="text-sm text-gray-500 mt-1">
                {revenueVariance - expenseVariance >= 0 ? 'Favorable' : 'Unfavorable'}
              </p>
            </div>
            <div className={`p-3 rounded-full ${revenueVariance - expenseVariance >= 0 ? 'bg-green-100' : 'bg-red-100'}`}>
              {revenueVariance - expenseVariance >= 0 ? (
                <TrendingUp className="text-green-600" size={24} />
              ) : (
                <TrendingDown className="text-red-600" size={24} />
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Variance Trend Chart */}
      <div className="card">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Monthly Variance Trends</h2>
        <ResponsiveContainer width="100%" height={300}>
          <LineChart data={monthlyChartData}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="month" />
            <YAxis tickFormatter={(value) => `$${(value / 1000).toFixed(0)}k`} />
            <Tooltip formatter={(value: number) => formatCurrency(value)} />
            <Legend />
            <Line type="monotone" dataKey="Revenue Variance" stroke="#10b981" strokeWidth={2} />
            <Line type="monotone" dataKey="Expense Variance" stroke="#ef4444" strokeWidth={2} />
            <Line type="monotone" dataKey="Net Variance" stroke="#3b82f6" strokeWidth={2} />
          </LineChart>
        </ResponsiveContainer>
      </div>

      {/* Variance Table */}
      <div className="card">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-lg font-semibold text-gray-900">Detailed Variance Analysis</h2>
          <div className="flex gap-2">
            <button
              onClick={() => setFilterType('all')}
              className={`px-4 py-2 rounded-md ${filterType === 'all' ? 'bg-primary-600 text-white' : 'bg-gray-200'}`}
            >
              All
            </button>
            <button
              onClick={() => setFilterType('revenue')}
              className={`px-4 py-2 rounded-md ${filterType === 'revenue' ? 'bg-green-600 text-white' : 'bg-gray-200'}`}
            >
              Revenue
            </button>
            <button
              onClick={() => setFilterType('expense')}
              className={`px-4 py-2 rounded-md ${filterType === 'expense' ? 'bg-blue-600 text-white' : 'bg-gray-200'}`}
            >
              Expense
            </button>
          </div>
        </div>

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
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Month
                </th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Budgeted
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
              {filteredVariances.map((variance, idx) => (
                <tr key={idx} className={Math.abs(variance.variancePercent) > 10 ? 'bg-yellow-50' : ''}>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                    {variance.categoryName}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm">
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                      variance.type === 'revenue' ? 'bg-green-100 text-green-800' : 'bg-blue-100 text-blue-800'
                    }`}>
                      {variance.type.charAt(0).toUpperCase() + variance.type.slice(1)}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {getMonthName(variance.month)}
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

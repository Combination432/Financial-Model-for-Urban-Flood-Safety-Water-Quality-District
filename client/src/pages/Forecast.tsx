import { useEffect, useState } from 'react';
import { forecastAPI, budgetAPI } from '../lib/api';
import { formatCurrency, getMonthName } from '../lib/utils';
import type { TrendAnalysis, BudgetCategory } from '../../../shared/types';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { TrendingUp, TrendingDown, Minus } from 'lucide-react';

export default function Forecast() {
  const [categories, setCategories] = useState<BudgetCategory[]>([]);
  const [trends, setTrends] = useState<TrendAnalysis[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<number | null>(null);
  const [selectedTrend, setSelectedTrend] = useState<TrendAnalysis | null>(null);
  const [fiscalYear, setFiscalYear] = useState(2024);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadCategories();
    loadTrends();
  }, [fiscalYear]);

  useEffect(() => {
    if (selectedCategory) {
      loadTrendForCategory();
    }
  }, [selectedCategory, fiscalYear]);

  const loadCategories = async () => {
    try {
      const response = await budgetAPI.getCategories();
      setCategories(response.data);
      if (response.data.length > 0 && !selectedCategory) {
        setSelectedCategory(response.data[0].id);
      }
    } catch (error) {
      console.error('Failed to load categories:', error);
    }
  };

  const loadTrends = async () => {
    try {
      setLoading(true);
      const response = await forecastAPI.getAllTrends(fiscalYear);
      setTrends(response.data);
    } catch (error) {
      console.error('Failed to load trends:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadTrendForCategory = async () => {
    if (!selectedCategory) return;

    try {
      const response = await forecastAPI.getTrend(selectedCategory, fiscalYear, 12);
      setSelectedTrend(response.data);
    } catch (error) {
      console.error('Failed to load trend:', error);
      setSelectedTrend(null);
    }
  };

  const getTrendIcon = (trend: string) => {
    switch (trend) {
      case 'increasing':
        return <TrendingUp className="text-blue-600" size={20} />;
      case 'decreasing':
        return <TrendingDown className="text-red-600" size={20} />;
      default:
        return <Minus className="text-gray-600" size={20} />;
    }
  };

  const getTrendColor = (trend: string) => {
    switch (trend) {
      case 'increasing':
        return 'text-blue-600';
      case 'decreasing':
        return 'text-red-600';
      default:
        return 'text-gray-600';
    }
  };

  const chartData = selectedTrend?.dataPoints.map(dp => ({
    label: `${getMonthName(dp.month).substring(0, 3)} ${dp.fiscalYear}`,
    amount: dp.amount
  })) || [];

  // Add projected value to chart
  if (selectedTrend && chartData.length > 0) {
    chartData.push({
      label: 'Projected',
      amount: selectedTrend.projectedNext
    });
  }

  return (
    <div className="px-4 py-6 space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Forecasting & Trends</h1>
          <p className="text-gray-600 mt-1">Statistical analysis and future projections</p>
        </div>
        <div>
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
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Category Selection */}
        <div className="card lg:col-span-1">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Categories</h2>
          <div className="space-y-2 max-h-96 overflow-y-auto">
            {categories.map(category => {
              const categoryTrend = trends.find(t => t.categoryId === category.id);
              return (
                <button
                  key={category.id}
                  onClick={() => setSelectedCategory(category.id)}
                  className={`w-full text-left px-4 py-3 rounded-md transition-colors ${
                    selectedCategory === category.id
                      ? 'bg-primary-100 border-2 border-primary-500'
                      : 'bg-gray-50 border-2 border-transparent hover:bg-gray-100'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="font-medium text-gray-900">{category.name}</div>
                      <div className={`text-sm ${category.type === 'revenue' ? 'text-green-600' : 'text-blue-600'}`}>
                        {category.type.charAt(0).toUpperCase() + category.type.slice(1)}
                      </div>
                    </div>
                    {categoryTrend && getTrendIcon(categoryTrend.trend)}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Trend Analysis */}
        <div className="card lg:col-span-2">
          {selectedTrend ? (
            <>
              <div className="mb-6">
                <h2 className="text-xl font-semibold text-gray-900">{selectedTrend.categoryName}</h2>
                <p className="text-gray-600 mt-1">Historical trend and projection</p>
              </div>

              {/* Trend Summary Cards */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
                <div className="bg-gray-50 rounded-lg p-4">
                  <div className="text-sm text-gray-600">Trend Direction</div>
                  <div className={`text-lg font-semibold mt-1 flex items-center gap-2 ${getTrendColor(selectedTrend.trend)}`}>
                    {getTrendIcon(selectedTrend.trend)}
                    {selectedTrend.trend.charAt(0).toUpperCase() + selectedTrend.trend.slice(1)}
                  </div>
                </div>

                <div className="bg-gray-50 rounded-lg p-4">
                  <div className="text-sm text-gray-600">Avg Monthly Change</div>
                  <div className="text-lg font-semibold text-gray-900 mt-1">
                    {formatCurrency(selectedTrend.avgMonthlyChange)}
                  </div>
                </div>

                <div className="bg-primary-50 rounded-lg p-4">
                  <div className="text-sm text-gray-600">Next Month Projection</div>
                  <div className="text-lg font-semibold text-primary-900 mt-1">
                    {formatCurrency(selectedTrend.projectedNext)}
                  </div>
                </div>
              </div>

              {/* Trend Chart */}
              <div className="bg-gray-50 rounded-lg p-4">
                <h3 className="text-sm font-medium text-gray-900 mb-4">Historical Data & Projection</h3>
                <ResponsiveContainer width="100%" height={300}>
                  <LineChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="label" angle={-45} textAnchor="end" height={80} />
                    <YAxis tickFormatter={(value) => `$${(value / 1000).toFixed(0)}k`} />
                    <Tooltip formatter={(value: number) => formatCurrency(value)} />
                    <Line
                      type="monotone"
                      dataKey="amount"
                      stroke="#3b82f6"
                      strokeWidth={2}
                      dot={{ fill: '#3b82f6' }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>

              {/* Data Points Table */}
              <div className="mt-6">
                <h3 className="text-sm font-medium text-gray-900 mb-3">Historical Data Points</h3>
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">
                          Period
                        </th>
                        <th className="px-4 py-2 text-right text-xs font-medium text-gray-500 uppercase">
                          Amount
                        </th>
                      </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                      {selectedTrend.dataPoints.map((dp, idx) => (
                        <tr key={idx}>
                          <td className="px-4 py-2 text-sm text-gray-900">
                            {getMonthName(dp.month)} {dp.fiscalYear}
                          </td>
                          <td className="px-4 py-2 text-sm text-gray-900 text-right font-medium">
                            {formatCurrency(dp.amount)}
                          </td>
                        </tr>
                      ))}
                      <tr className="bg-primary-50">
                        <td className="px-4 py-2 text-sm font-semibold text-gray-900">
                          Projected Next Month
                        </td>
                        <td className="px-4 py-2 text-sm font-semibold text-primary-900 text-right">
                          {formatCurrency(selectedTrend.projectedNext)}
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          ) : (
            <div className="text-center text-gray-500 py-12">
              {selectedCategory ? 'Insufficient data for trend analysis' : 'Select a category to view trends'}
            </div>
          )}
        </div>
      </div>

      {/* All Trends Summary */}
      <div className="card">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">All Categories Trend Summary</h2>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Category
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Trend
                </th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Avg Monthly Change
                </th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Next Month Projection
                </th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Data Points
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {trends.map((trend, idx) => (
                <tr
                  key={idx}
                  className="hover:bg-gray-50 cursor-pointer"
                  onClick={() => setSelectedCategory(trend.categoryId)}
                >
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                    {trend.categoryName}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm">
                    <div className={`flex items-center gap-2 ${getTrendColor(trend.trend)}`}>
                      {getTrendIcon(trend.trend)}
                      <span className="font-medium">
                        {trend.trend.charAt(0).toUpperCase() + trend.trend.slice(1)}
                      </span>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 text-right">
                    {formatCurrency(trend.avgMonthlyChange)}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900 text-right">
                    {formatCurrency(trend.projectedNext)}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 text-right">
                    {trend.dataPoints.length} months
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

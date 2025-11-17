import { useEffect, useState } from 'react';
import { planningAPI, budgetAPI } from '../lib/api';
import { formatCurrency } from '../lib/utils';
import type { LongTermPlan, LongTermPlanLine, BudgetCategory } from '../../../shared/types';
import { Plus, Save, Trash2, FileText } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';

export default function Planning() {
  const [plans, setPlans] = useState<LongTermPlan[]>([]);
  const [selectedPlan, setSelectedPlan] = useState<LongTermPlan | null>(null);
  const [planLines, setPlanLines] = useState<LongTermPlanLine[]>([]);
  const [categories, setCategories] = useState<BudgetCategory[]>([]);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    startYear: 2024,
    endYear: 2028,
    assumptions: '',
    baseFiscalYear: 2024
  });

  useEffect(() => {
    loadPlans();
    loadCategories();
  }, []);

  useEffect(() => {
    if (selectedPlan) {
      loadPlanLines();
    }
  }, [selectedPlan]);

  const loadPlans = async () => {
    try {
      const response = await planningAPI.getAllPlans();
      setPlans(response.data);
      if (response.data.length > 0 && !selectedPlan) {
        setSelectedPlan(response.data[0]);
      }
    } catch (error) {
      console.error('Failed to load plans:', error);
    }
  };

  const loadCategories = async () => {
    try {
      const response = await budgetAPI.getCategories();
      setCategories(response.data);
    } catch (error) {
      console.error('Failed to load categories:', error);
    }
  };

  const loadPlanLines = async () => {
    if (!selectedPlan) return;

    try {
      const response = await planningAPI.getPlanLines(selectedPlan.id);
      setPlanLines(response.data);
    } catch (error) {
      console.error('Failed to load plan lines:', error);
    }
  };

  const handleCreatePlan = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      const response = await planningAPI.generatePlan({
        planName: formData.name,
        description: formData.description,
        baseFiscalYear: formData.baseFiscalYear,
        startYear: formData.startYear,
        endYear: formData.endYear,
        assumptions: formData.assumptions
      });

      await loadPlans();
      setSelectedPlan(response.data);
      setShowCreateForm(false);
      setFormData({
        name: '',
        description: '',
        startYear: 2024,
        endYear: 2028,
        assumptions: '',
        baseFiscalYear: 2024
      });
    } catch (error) {
      console.error('Failed to create plan:', error);
      alert('Failed to create plan');
    }
  };

  const handleDeletePlan = async (id: number) => {
    if (!confirm('Are you sure you want to delete this plan?')) return;

    try {
      await planningAPI.deletePlan(id);
      if (selectedPlan?.id === id) {
        setSelectedPlan(null);
      }
      await loadPlans();
    } catch (error) {
      console.error('Failed to delete plan:', error);
      alert('Failed to delete plan');
    }
  };

  // Prepare chart data
  const chartData = selectedPlan ? (() => {
    const yearData: { [year: number]: { revenue: number; expense: number } } = {};

    for (let year = selectedPlan.startYear; year <= selectedPlan.endYear; year++) {
      yearData[year] = { revenue: 0, expense: 0 };
    }

    planLines.forEach(line => {
      const category = categories.find(c => c.id === line.categoryId);
      if (!category) return;

      if (!yearData[line.fiscalYear]) return;

      if (category.type === 'revenue') {
        yearData[line.fiscalYear].revenue += line.projectedAmount;
      } else {
        yearData[line.fiscalYear].expense += line.projectedAmount;
      }
    });

    return Object.entries(yearData).map(([year, data]) => ({
      year: `FY ${year}`,
      Revenue: data.revenue,
      Expenses: data.expense,
      Net: data.revenue - data.expense
    }));
  })() : [];

  return (
    <div className="px-4 py-6 space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Long-Term Financial Planning</h1>
          <p className="text-gray-600 mt-1">Develop multi-year financial projections and scenarios</p>
        </div>
        <button
          onClick={() => setShowCreateForm(true)}
          className="btn-primary flex items-center gap-2"
        >
          <Plus size={18} />
          Create Plan
        </button>
      </div>

      {/* Create Plan Form */}
      {showCreateForm && (
        <div className="card border-2 border-primary-200">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Create New Long-Term Plan</h2>
          <form onSubmit={handleCreatePlan} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="md:col-span-2">
                <label className="label">Plan Name</label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="input w-full"
                  required
                  placeholder="e.g., 5-Year Capital Plan 2024-2028"
                />
              </div>

              <div>
                <label className="label">Base Fiscal Year</label>
                <select
                  value={formData.baseFiscalYear}
                  onChange={(e) => setFormData({ ...formData, baseFiscalYear: Number(e.target.value) })}
                  className="input w-full"
                  required
                >
                  <option value={2024}>FY 2024</option>
                  <option value={2025}>FY 2025</option>
                  <option value={2026}>FY 2026</option>
                </select>
              </div>

              <div>
                <label className="label">Start Year</label>
                <input
                  type="number"
                  value={formData.startYear}
                  onChange={(e) => setFormData({ ...formData, startYear: Number(e.target.value) })}
                  className="input w-full"
                  min="2024"
                  required
                />
              </div>

              <div className="md:col-span-2">
                <label className="label">End Year</label>
                <input
                  type="number"
                  value={formData.endYear}
                  onChange={(e) => setFormData({ ...formData, endYear: Number(e.target.value) })}
                  className="input w-full"
                  min={formData.startYear + 1}
                  required
                />
              </div>

              <div className="md:col-span-2">
                <label className="label">Description</label>
                <textarea
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="input w-full"
                  rows={3}
                  placeholder="Brief description of the plan's purpose"
                />
              </div>

              <div className="md:col-span-2">
                <label className="label">Assumptions</label>
                <textarea
                  value={formData.assumptions}
                  onChange={(e) => setFormData({ ...formData, assumptions: e.target.value })}
                  className="input w-full"
                  rows={3}
                  placeholder="e.g., 3% annual growth rate, inflation assumptions, etc."
                  required
                />
              </div>
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowCreateForm(false)}
                className="btn-secondary"
              >
                Cancel
              </button>
              <button type="submit" className="btn-primary flex items-center gap-2">
                <Save size={18} />
                Generate Plan
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Plans List */}
        <div className="card lg:col-span-1">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Plans</h2>
          <div className="space-y-2 max-h-96 overflow-y-auto">
            {plans.map(plan => (
              <div
                key={plan.id}
                className={`p-4 rounded-md border-2 transition-colors ${
                  selectedPlan?.id === plan.id
                    ? 'bg-primary-100 border-primary-500'
                    : 'bg-gray-50 border-transparent hover:bg-gray-100'
                }`}
              >
                <button
                  onClick={() => setSelectedPlan(plan)}
                  className="w-full text-left"
                >
                  <div className="font-medium text-gray-900">{plan.name}</div>
                  <div className="text-sm text-gray-600 mt-1">
                    FY {plan.startYear} - FY {plan.endYear}
                  </div>
                </button>
                <button
                  onClick={() => handleDeletePlan(plan.id)}
                  className="text-red-600 hover:text-red-800 mt-2"
                >
                  <Trash2 size={16} />
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Plan Details */}
        <div className="card lg:col-span-3">
          {selectedPlan ? (
            <>
              <div className="mb-6">
                <h2 className="text-xl font-semibold text-gray-900">{selectedPlan.name}</h2>
                <p className="text-gray-600 mt-1">
                  {selectedPlan.description || 'No description provided'}
                </p>
                <div className="mt-3 p-4 bg-gray-50 rounded-lg">
                  <div className="text-sm font-medium text-gray-700">Assumptions:</div>
                  <div className="text-sm text-gray-600 mt-1">{selectedPlan.assumptions}</div>
                </div>
              </div>

              {/* Summary Chart */}
              <div className="bg-gray-50 rounded-lg p-4 mb-6">
                <h3 className="text-sm font-medium text-gray-900 mb-4">Financial Projections</h3>
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="year" />
                    <YAxis tickFormatter={(value) => `$${(value / 1000000).toFixed(1)}M`} />
                    <Tooltip formatter={(value: number) => formatCurrency(value)} />
                    <Legend />
                    <Bar dataKey="Revenue" fill="#10b981" />
                    <Bar dataKey="Expenses" fill="#ef4444" />
                    <Bar dataKey="Net" fill="#3b82f6" />
                  </BarChart>
                </ResponsiveContainer>
              </div>

              {/* Yearly Summary Table */}
              <div className="overflow-x-auto">
                <h3 className="text-sm font-medium text-gray-900 mb-3">Yearly Projections</h3>
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Fiscal Year
                      </th>
                      <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Projected Revenue
                      </th>
                      <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Projected Expenses
                      </th>
                      <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Net Position
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {chartData.map((data, idx) => (
                      <tr key={idx}>
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                          {data.year}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 text-right">
                          {formatCurrency(data.Revenue)}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 text-right">
                          {formatCurrency(data.Expenses)}
                        </td>
                        <td className={`px-6 py-4 whitespace-nowrap text-sm font-medium text-right ${
                          data.Net >= 0 ? 'text-green-600' : 'text-red-600'
                        }`}>
                          {formatCurrency(data.Net)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          ) : (
            <div className="text-center text-gray-500 py-12 flex flex-col items-center gap-4">
              <FileText size={48} className="text-gray-400" />
              <div>
                <p className="text-lg font-medium">No plan selected</p>
                <p className="text-sm mt-1">Select a plan or create a new one to get started</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

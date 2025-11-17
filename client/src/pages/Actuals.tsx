import { useEffect, useState } from 'react';
import { actualsAPI, budgetAPI } from '../lib/api';
import { formatCurrency, getMonthName } from '../lib/utils';
import type { ActualLine, BudgetCategory } from '../../../shared/types';
import { Plus, Edit, Trash2, Save, X } from 'lucide-react';
import { format } from 'date-fns';

export default function Actuals() {
  const [categories, setCategories] = useState<BudgetCategory[]>([]);
  const [actuals, setActuals] = useState<ActualLine[]>([]);
  const [fiscalYear, setFiscalYear] = useState(2024);
  const [selectedMonth, setSelectedMonth] = useState<number | undefined>();
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [formData, setFormData] = useState({
    categoryId: 0,
    month: 1,
    amount: 0,
    description: '',
    transactionDate: format(new Date(), 'yyyy-MM-dd')
  });

  useEffect(() => {
    loadCategories();
    loadActuals();
  }, [fiscalYear, selectedMonth]);

  const loadCategories = async () => {
    try {
      const response = await budgetAPI.getCategories();
      setCategories(response.data);
      if (response.data.length > 0 && formData.categoryId === 0) {
        setFormData({ ...formData, categoryId: response.data[0].id });
      }
    } catch (error) {
      console.error('Failed to load categories:', error);
    }
  };

  const loadActuals = async () => {
    try {
      const response = await actualsAPI.getActualLines(fiscalYear, undefined, selectedMonth);
      setActuals(response.data);
    } catch (error) {
      console.error('Failed to load actuals:', error);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      if (editingId) {
        await actualsAPI.updateActualLine(editingId, {
          amount: formData.amount,
          description: formData.description,
          transactionDate: formData.transactionDate
        });
      } else {
        await actualsAPI.createActualLine({
          fiscalYear,
          categoryId: formData.categoryId,
          month: formData.month,
          amount: formData.amount,
          description: formData.description,
          transactionDate: formData.transactionDate
        });
      }

      setShowAddForm(false);
      setEditingId(null);
      resetForm();
      await loadActuals();
    } catch (error) {
      console.error('Failed to save actual:', error);
      alert('Failed to save actual');
    }
  };

  const handleEdit = (actual: ActualLine) => {
    setFormData({
      categoryId: actual.categoryId,
      month: actual.month,
      amount: actual.amount,
      description: actual.description || '',
      transactionDate: actual.transactionDate
    });
    setEditingId(actual.id);
    setShowAddForm(true);
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Are you sure you want to delete this actual entry?')) return;

    try {
      await actualsAPI.deleteActualLine(id);
      await loadActuals();
    } catch (error) {
      console.error('Failed to delete actual:', error);
      alert('Failed to delete actual');
    }
  };

  const resetForm = () => {
    setFormData({
      categoryId: categories[0]?.id || 0,
      month: 1,
      amount: 0,
      description: '',
      transactionDate: format(new Date(), 'yyyy-MM-dd')
    });
  };

  const totalActuals = actuals.reduce((sum, a) => sum + a.amount, 0);

  return (
    <div className="px-4 py-6 space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Actuals Tracking</h1>
          <p className="text-gray-600 mt-1">Record and manage actual revenues and expenses</p>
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
          <button
            onClick={() => {
              resetForm();
              setShowAddForm(true);
              setEditingId(null);
            }}
            className="btn-primary flex items-center gap-2"
          >
            <Plus size={18} />
            Add Actual
          </button>
        </div>
      </div>

      {/* Summary Card */}
      <div className="card bg-primary-50">
        <div className="text-sm text-gray-600">
          Total Actuals {selectedMonth ? `for ${getMonthName(selectedMonth)}` : 'Year to Date'}
        </div>
        <div className="text-3xl font-bold text-gray-900 mt-1">
          {formatCurrency(totalActuals)}
        </div>
        <div className="text-sm text-gray-600 mt-1">{actuals.length} transactions</div>
      </div>

      {/* Add/Edit Form */}
      {showAddForm && (
        <div className="card border-2 border-primary-200">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-lg font-semibold text-gray-900">
              {editingId ? 'Edit' : 'Add'} Actual Entry
            </h2>
            <button
              onClick={() => {
                setShowAddForm(false);
                setEditingId(null);
              }}
              className="text-gray-500 hover:text-gray-700"
            >
              <X size={24} />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="label">Category</label>
              <select
                value={formData.categoryId}
                onChange={(e) => setFormData({ ...formData, categoryId: Number(e.target.value) })}
                className="input w-full"
                disabled={!!editingId}
                required
              >
                {categories.map(cat => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name} ({cat.type})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="label">Month</label>
              <select
                value={formData.month}
                onChange={(e) => setFormData({ ...formData, month: Number(e.target.value) })}
                className="input w-full"
                disabled={!!editingId}
                required
              >
                {Array.from({ length: 12 }, (_, i) => i + 1).map(m => (
                  <option key={m} value={m}>{getMonthName(m)}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="label">Amount</label>
              <input
                type="number"
                value={formData.amount}
                onChange={(e) => setFormData({ ...formData, amount: Number(e.target.value) })}
                className="input w-full"
                min="0"
                step="0.01"
                required
              />
            </div>

            <div>
              <label className="label">Transaction Date</label>
              <input
                type="date"
                value={formData.transactionDate}
                onChange={(e) => setFormData({ ...formData, transactionDate: e.target.value })}
                className="input w-full"
                required
              />
            </div>

            <div className="md:col-span-2">
              <label className="label">Description</label>
              <input
                type="text"
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                className="input w-full"
                placeholder="Optional description"
              />
            </div>

            <div className="md:col-span-2 flex justify-end gap-2">
              <button type="button" onClick={() => {
                setShowAddForm(false);
                setEditingId(null);
              }} className="btn-secondary">
                Cancel
              </button>
              <button type="submit" className="btn-primary flex items-center gap-2">
                <Save size={18} />
                Save
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Actuals Table */}
      <div className="card">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Actual Transactions</h2>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Date
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Category
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Month
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Description
                </th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Amount
                </th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {actuals.map(actual => {
                const category = categories.find(c => c.id === actual.categoryId);
                return (
                  <tr key={actual.id}>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {format(new Date(actual.transactionDate), 'MMM dd, yyyy')}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {category?.name}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {getMonthName(actual.month)}
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-500">
                      {actual.description || '-'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 text-right font-medium">
                      {formatCurrency(actual.amount)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-right">
                      <button
                        onClick={() => handleEdit(actual)}
                        className="text-primary-600 hover:text-primary-900 mr-3"
                      >
                        <Edit size={16} />
                      </button>
                      <button
                        onClick={() => handleDelete(actual.id)}
                        className="text-red-600 hover:text-red-900"
                      >
                        <Trash2 size={16} />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

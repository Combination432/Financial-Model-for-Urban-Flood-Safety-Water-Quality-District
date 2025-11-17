import { useEffect, useState } from 'react';
import { budgetAPI } from '../lib/api';
import { formatCurrency, getMonthName, exportToCSV } from '../lib/utils';
import type { BudgetCategory, BudgetLine } from '../../../shared/types';
import { Plus, Save, Download, Trash2 } from 'lucide-react';

export default function Budget() {
  const [categories, setCategories] = useState<BudgetCategory[]>([]);
  const [budgetLines, setBudgetLines] = useState<BudgetLine[]>([]);
  const [fiscalYear, setFiscalYear] = useState(2024);
  const [selectedCategory, setSelectedCategory] = useState<number | null>(null);
  const [editMode, setEditMode] = useState(false);
  const [budgetData, setBudgetData] = useState<{ [key: string]: number }>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadCategories();
  }, []);

  useEffect(() => {
    if (selectedCategory) {
      loadBudgetLines();
    }
  }, [fiscalYear, selectedCategory]);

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

  const loadBudgetLines = async () => {
    if (!selectedCategory) return;

    try {
      setLoading(true);
      const response = await budgetAPI.getBudgetLines(fiscalYear, selectedCategory);
      setBudgetLines(response.data);

      // Initialize budget data
      const data: { [key: string]: number } = {};
      response.data.forEach(line => {
        data[`${line.month}`] = line.amount;
      });
      setBudgetData(data);
    } catch (error) {
      console.error('Failed to load budget lines:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    if (!selectedCategory) return;

    try {
      const promises = Object.entries(budgetData).map(([month, amount]) => {
        return budgetAPI.saveBudgetLine({
          fiscalYear,
          categoryId: selectedCategory,
          month: parseInt(month),
          amount,
          notes: ''
        });
      });

      await Promise.all(promises);
      await loadBudgetLines();
      setEditMode(false);
      alert('Budget saved successfully!');
    } catch (error) {
      console.error('Failed to save budget:', error);
      alert('Failed to save budget');
    }
  };

  const handleExport = () => {
    const exportData = budgetLines.map(line => ({
      'Fiscal Year': line.fiscalYear,
      'Category': categories.find(c => c.id === line.categoryId)?.name || '',
      'Month': getMonthName(line.month),
      'Amount': line.amount
    }));
    exportToCSV(exportData, `budget_fy${fiscalYear}_${Date.now()}.csv`);
  };

  const selectedCategoryData = categories.find(c => c.id === selectedCategory);
  const totalBudget = Object.values(budgetData).reduce((sum, val) => sum + val, 0);

  return (
    <div className="px-4 py-6 space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Budget Management</h1>
          <p className="text-gray-600 mt-1">Create and manage annual budgets by category</p>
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
          <button onClick={handleExport} className="btn-secondary flex items-center gap-2">
            <Download size={18} />
            Export
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Categories List */}
        <div className="card lg:col-span-1">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Categories</h2>
          <div className="space-y-2 max-h-96 overflow-y-auto">
            {categories.map(category => (
              <button
                key={category.id}
                onClick={() => setSelectedCategory(category.id)}
                className={`w-full text-left px-4 py-3 rounded-md transition-colors ${
                  selectedCategory === category.id
                    ? 'bg-primary-100 border-2 border-primary-500'
                    : 'bg-gray-50 border-2 border-transparent hover:bg-gray-100'
                }`}
              >
                <div className="font-medium text-gray-900">{category.name}</div>
                <div className={`text-sm ${category.type === 'revenue' ? 'text-green-600' : 'text-blue-600'}`}>
                  {category.type.charAt(0).toUpperCase() + category.type.slice(1)}
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Budget Entry */}
        <div className="card lg:col-span-3">
          {selectedCategoryData ? (
            <>
              <div className="flex justify-between items-center mb-6">
                <div>
                  <h2 className="text-xl font-semibold text-gray-900">{selectedCategoryData.name}</h2>
                  <p className="text-gray-600 mt-1">FY {fiscalYear} Budget</p>
                </div>
                <div className="flex gap-2">
                  {editMode ? (
                    <>
                      <button onClick={handleSave} className="btn-primary flex items-center gap-2">
                        <Save size={18} />
                        Save
                      </button>
                      <button onClick={() => {
                        setEditMode(false);
                        loadBudgetLines();
                      }} className="btn-secondary">
                        Cancel
                      </button>
                    </>
                  ) : (
                    <button onClick={() => setEditMode(true)} className="btn-primary">
                      Edit Budget
                    </button>
                  )}
                </div>
              </div>

              {/* Summary Card */}
              <div className="bg-primary-50 rounded-lg p-4 mb-6">
                <div className="text-sm text-gray-600">Total Annual Budget</div>
                <div className="text-3xl font-bold text-gray-900 mt-1">
                  {formatCurrency(totalBudget)}
                </div>
                <div className="text-sm text-gray-600 mt-1">
                  Monthly Average: {formatCurrency(totalBudget / 12)}
                </div>
              </div>

              {/* Monthly Budget Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {Array.from({ length: 12 }, (_, i) => i + 1).map(month => (
                  <div key={month} className="border border-gray-200 rounded-lg p-4">
                    <label className="label">{getMonthName(month)}</label>
                    <input
                      type="number"
                      value={budgetData[month] || 0}
                      onChange={(e) => setBudgetData({ ...budgetData, [month]: Number(e.target.value) })}
                      disabled={!editMode}
                      className="input w-full"
                      min="0"
                      step="1000"
                    />
                  </div>
                ))}
              </div>
            </>
          ) : (
            <div className="text-center text-gray-500 py-12">
              Select a category to manage its budget
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

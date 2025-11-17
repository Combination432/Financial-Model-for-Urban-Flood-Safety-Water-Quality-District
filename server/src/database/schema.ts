import Database from 'better-sqlite3';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const dbPath = path.join(__dirname, '../../data/financial.db');
export const db = new Database(dbPath);

// Enable foreign keys
db.pragma('foreign_keys = ON');

export function initializeDatabase() {
  // Create tables
  db.exec(`
    CREATE TABLE IF NOT EXISTS budget_categories (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      type TEXT NOT NULL CHECK(type IN ('revenue', 'expense')),
      description TEXT,
      parent_category_id INTEGER,
      FOREIGN KEY (parent_category_id) REFERENCES budget_categories(id)
    );

    CREATE TABLE IF NOT EXISTS budget_lines (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      fiscal_year INTEGER NOT NULL,
      category_id INTEGER NOT NULL,
      month INTEGER NOT NULL CHECK(month >= 1 AND month <= 12),
      amount REAL NOT NULL,
      notes TEXT,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (category_id) REFERENCES budget_categories(id),
      UNIQUE(fiscal_year, category_id, month)
    );

    CREATE TABLE IF NOT EXISTS actual_lines (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      fiscal_year INTEGER NOT NULL,
      category_id INTEGER NOT NULL,
      month INTEGER NOT NULL CHECK(month >= 1 AND month <= 12),
      amount REAL NOT NULL,
      description TEXT,
      transaction_date TEXT NOT NULL,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (category_id) REFERENCES budget_categories(id)
    );

    CREATE TABLE IF NOT EXISTS long_term_plans (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      description TEXT,
      start_year INTEGER NOT NULL,
      end_year INTEGER NOT NULL,
      assumptions TEXT,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS long_term_plan_lines (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      plan_id INTEGER NOT NULL,
      category_id INTEGER NOT NULL,
      fiscal_year INTEGER NOT NULL,
      projected_amount REAL NOT NULL,
      growth_rate REAL,
      notes TEXT,
      FOREIGN KEY (plan_id) REFERENCES long_term_plans(id) ON DELETE CASCADE,
      FOREIGN KEY (category_id) REFERENCES budget_categories(id),
      UNIQUE(plan_id, category_id, fiscal_year)
    );

    CREATE TABLE IF NOT EXISTS fiscal_years (
      year INTEGER PRIMARY KEY,
      start_date TEXT NOT NULL,
      end_date TEXT NOT NULL,
      is_active INTEGER DEFAULT 0
    );

    CREATE INDEX IF NOT EXISTS idx_budget_lines_fiscal_year ON budget_lines(fiscal_year);
    CREATE INDEX IF NOT EXISTS idx_budget_lines_category ON budget_lines(category_id);
    CREATE INDEX IF NOT EXISTS idx_actual_lines_fiscal_year ON actual_lines(fiscal_year);
    CREATE INDEX IF NOT EXISTS idx_actual_lines_category ON actual_lines(category_id);
    CREATE INDEX IF NOT EXISTS idx_actual_lines_date ON actual_lines(transaction_date);
  `);

  // Insert sample data if tables are empty
  const categoryCount = db.prepare('SELECT COUNT(*) as count FROM budget_categories').get() as { count: number };

  if (categoryCount.count === 0) {
    insertSampleData();
  }
}

function insertSampleData() {
  const insertCategory = db.prepare(`
    INSERT INTO budget_categories (name, type, description)
    VALUES (?, ?, ?)
  `);

  const insertFiscalYear = db.prepare(`
    INSERT INTO fiscal_years (year, start_date, end_date, is_active)
    VALUES (?, ?, ?, ?)
  `);

  const insertBudgetLine = db.prepare(`
    INSERT INTO budget_lines (fiscal_year, category_id, month, amount, notes)
    VALUES (?, ?, ?, ?, ?)
  `);

  const insertActualLine = db.prepare(`
    INSERT INTO actual_lines (fiscal_year, category_id, month, amount, description, transaction_date)
    VALUES (?, ?, ?, ?, ?, ?)
  `);

  // Insert fiscal years
  insertFiscalYear.run(2024, '2024-07-01', '2025-06-30', 1);
  insertFiscalYear.run(2025, '2025-07-01', '2026-06-30', 0);
  insertFiscalYear.run(2026, '2026-07-01', '2027-06-30', 0);

  // Revenue categories
  insertCategory.run('Property Tax Revenue', 'revenue', 'Revenue from property taxes');
  insertCategory.run('System Development Charges', 'revenue', 'Fees for new development connections');
  insertCategory.run('Stormwater Management Fees', 'revenue', 'Monthly stormwater service fees');
  insertCategory.run('Grant Revenue', 'revenue', 'Federal and state grants');
  insertCategory.run('Interest Income', 'revenue', 'Investment interest earnings');

  // Expense categories
  insertCategory.run('Salaries and Wages', 'expense', 'Employee compensation');
  insertCategory.run('Benefits', 'expense', 'Employee benefits and insurance');
  insertCategory.run('Professional Services', 'expense', 'Consulting and professional services');
  insertCategory.run('Infrastructure Maintenance', 'expense', 'Maintenance of flood control systems');
  insertCategory.run('Capital Projects', 'expense', 'Major capital improvement projects');
  insertCategory.run('Water Quality Testing', 'expense', 'Laboratory testing and monitoring');
  insertCategory.run('Utilities', 'expense', 'Electricity, gas, water, etc.');
  insertCategory.run('Equipment and Supplies', 'expense', 'Tools, materials, and supplies');
  insertCategory.run('Debt Service', 'expense', 'Principal and interest payments');

  // Insert sample budget data for FY 2024 (months 1-12)
  const budgetData = [
    // Revenue
    { categoryId: 1, monthlyAmount: 450000 },  // Property Tax
    { categoryId: 2, monthlyAmount: 75000 },   // Development Charges
    { categoryId: 3, monthlyAmount: 180000 },  // Stormwater Fees
    { categoryId: 4, monthlyAmount: 100000 },  // Grants
    { categoryId: 5, monthlyAmount: 15000 },   // Interest
    // Expenses
    { categoryId: 6, monthlyAmount: 285000 },  // Salaries
    { categoryId: 7, monthlyAmount: 95000 },   // Benefits
    { categoryId: 8, monthlyAmount: 45000 },   // Professional Services
    { categoryId: 9, monthlyAmount: 120000 },  // Infrastructure Maintenance
    { categoryId: 10, monthlyAmount: 150000 }, // Capital Projects
    { categoryId: 11, monthlyAmount: 25000 },  // Water Quality Testing
    { categoryId: 12, monthlyAmount: 18000 },  // Utilities
    { categoryId: 13, monthlyAmount: 35000 },  // Equipment
    { categoryId: 14, monthlyAmount: 42000 },  // Debt Service
  ];

  for (let month = 1; month <= 12; month++) {
    for (const item of budgetData) {
      // Add some variation to monthly budgets
      const variation = month === 1 || month === 7 ? 1.1 : 1.0; // Higher in July (start of fiscal year)
      insertBudgetLine.run(
        2024,
        item.categoryId,
        month,
        Math.round(item.monthlyAmount * variation),
        month === 1 ? 'Annual budget allocation' : null
      );
    }
  }

  // Insert sample actual data for first 5 months of FY 2024
  for (let month = 1; month <= 5; month++) {
    for (const item of budgetData) {
      // Actuals vary from budget by -10% to +5%
      const varianceFactor = 0.9 + Math.random() * 0.15;
      const actualAmount = Math.round(item.monthlyAmount * varianceFactor);

      insertActualLine.run(
        2024,
        item.categoryId,
        month,
        actualAmount,
        `Month ${month} actual`,
        `2024-${String(month).padStart(2, '0')}-15`
      );
    }
  }

  console.log('Sample data inserted successfully');
}

import { db } from '../database/schema.js';
import type { BudgetCategory, BudgetLine } from '../../../shared/types.js';

export class BudgetService {
  getAllCategories(): BudgetCategory[] {
    const rows = db.prepare(`
      SELECT id, name, type, description, parent_category_id as parentCategoryId
      FROM budget_categories
      ORDER BY type, name
    `).all();
    return rows as BudgetCategory[];
  }

  getCategoryById(id: number): BudgetCategory | null {
    const row = db.prepare(`
      SELECT id, name, type, description, parent_category_id as parentCategoryId
      FROM budget_categories
      WHERE id = ?
    `).get(id);
    return row as BudgetCategory | null;
  }

  createCategory(category: Omit<BudgetCategory, 'id'>): BudgetCategory {
    const result = db.prepare(`
      INSERT INTO budget_categories (name, type, description, parent_category_id)
      VALUES (?, ?, ?, ?)
    `).run(category.name, category.type, category.description || null, category.parentCategoryId || null);

    return this.getCategoryById(result.lastInsertRowid as number)!;
  }

  getBudgetLines(fiscalYear: number, categoryId?: number): BudgetLine[] {
    let query = `
      SELECT
        id,
        fiscal_year as fiscalYear,
        category_id as categoryId,
        month,
        amount,
        notes,
        created_at as createdAt,
        updated_at as updatedAt
      FROM budget_lines
      WHERE fiscal_year = ?
    `;
    const params: any[] = [fiscalYear];

    if (categoryId) {
      query += ' AND category_id = ?';
      params.push(categoryId);
    }

    query += ' ORDER BY month, category_id';

    const rows = db.prepare(query).all(...params);
    return rows as BudgetLine[];
  }

  createOrUpdateBudgetLine(budgetLine: Omit<BudgetLine, 'id' | 'createdAt' | 'updatedAt'>): BudgetLine {
    const existing = db.prepare(`
      SELECT id FROM budget_lines
      WHERE fiscal_year = ? AND category_id = ? AND month = ?
    `).get(budgetLine.fiscalYear, budgetLine.categoryId, budgetLine.month) as { id: number } | undefined;

    if (existing) {
      db.prepare(`
        UPDATE budget_lines
        SET amount = ?, notes = ?, updated_at = CURRENT_TIMESTAMP
        WHERE id = ?
      `).run(budgetLine.amount, budgetLine.notes || null, existing.id);

      return this.getBudgetLineById(existing.id)!;
    } else {
      const result = db.prepare(`
        INSERT INTO budget_lines (fiscal_year, category_id, month, amount, notes)
        VALUES (?, ?, ?, ?, ?)
      `).run(
        budgetLine.fiscalYear,
        budgetLine.categoryId,
        budgetLine.month,
        budgetLine.amount,
        budgetLine.notes || null
      );

      return this.getBudgetLineById(result.lastInsertRowid as number)!;
    }
  }

  getBudgetLineById(id: number): BudgetLine | null {
    const row = db.prepare(`
      SELECT
        id,
        fiscal_year as fiscalYear,
        category_id as categoryId,
        month,
        amount,
        notes,
        created_at as createdAt,
        updated_at as updatedAt
      FROM budget_lines
      WHERE id = ?
    `).get(id);
    return row as BudgetLine | null;
  }

  deleteBudgetLine(id: number): boolean {
    const result = db.prepare('DELETE FROM budget_lines WHERE id = ?').run(id);
    return result.changes > 0;
  }

  getBudgetSummary(fiscalYear: number): {
    totalRevenue: number;
    totalExpense: number;
    netBudget: number;
  } {
    const summary = db.prepare(`
      SELECT
        COALESCE(SUM(CASE WHEN bc.type = 'revenue' THEN bl.amount ELSE 0 END), 0) as totalRevenue,
        COALESCE(SUM(CASE WHEN bc.type = 'expense' THEN bl.amount ELSE 0 END), 0) as totalExpense
      FROM budget_lines bl
      JOIN budget_categories bc ON bl.category_id = bc.id
      WHERE bl.fiscal_year = ?
    `).get(fiscalYear) as { totalRevenue: number; totalExpense: number };

    return {
      ...summary,
      netBudget: summary.totalRevenue - summary.totalExpense
    };
  }
}

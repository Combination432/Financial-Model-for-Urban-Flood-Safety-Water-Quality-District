import { db } from '../database/schema.js';
import type { ActualLine } from '../../../shared/types.js';

export class ActualService {
  getActualLines(fiscalYear: number, categoryId?: number, month?: number): ActualLine[] {
    let query = `
      SELECT
        id,
        fiscal_year as fiscalYear,
        category_id as categoryId,
        month,
        amount,
        description,
        transaction_date as transactionDate,
        created_at as createdAt,
        updated_at as updatedAt
      FROM actual_lines
      WHERE fiscal_year = ?
    `;
    const params: any[] = [fiscalYear];

    if (categoryId) {
      query += ' AND category_id = ?';
      params.push(categoryId);
    }

    if (month) {
      query += ' AND month = ?';
      params.push(month);
    }

    query += ' ORDER BY transaction_date DESC, category_id';

    const rows = db.prepare(query).all(...params);
    return rows as ActualLine[];
  }

  createActualLine(actualLine: Omit<ActualLine, 'id' | 'createdAt' | 'updatedAt'>): ActualLine {
    const result = db.prepare(`
      INSERT INTO actual_lines (fiscal_year, category_id, month, amount, description, transaction_date)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(
      actualLine.fiscalYear,
      actualLine.categoryId,
      actualLine.month,
      actualLine.amount,
      actualLine.description || null,
      actualLine.transactionDate
    );

    return this.getActualLineById(result.lastInsertRowid as number)!;
  }

  getActualLineById(id: number): ActualLine | null {
    const row = db.prepare(`
      SELECT
        id,
        fiscal_year as fiscalYear,
        category_id as categoryId,
        month,
        amount,
        description,
        transaction_date as transactionDate,
        created_at as createdAt,
        updated_at as updatedAt
      FROM actual_lines
      WHERE id = ?
    `).get(id);
    return row as ActualLine | null;
  }

  updateActualLine(id: number, updates: Partial<Omit<ActualLine, 'id' | 'createdAt' | 'updatedAt'>>): ActualLine | null {
    const existing = this.getActualLineById(id);
    if (!existing) return null;

    const fields: string[] = [];
    const values: any[] = [];

    if (updates.amount !== undefined) {
      fields.push('amount = ?');
      values.push(updates.amount);
    }
    if (updates.description !== undefined) {
      fields.push('description = ?');
      values.push(updates.description);
    }
    if (updates.transactionDate !== undefined) {
      fields.push('transaction_date = ?');
      values.push(updates.transactionDate);
    }

    if (fields.length === 0) return existing;

    fields.push('updated_at = CURRENT_TIMESTAMP');
    values.push(id);

    db.prepare(`
      UPDATE actual_lines
      SET ${fields.join(', ')}
      WHERE id = ?
    `).run(...values);

    return this.getActualLineById(id);
  }

  deleteActualLine(id: number): boolean {
    const result = db.prepare('DELETE FROM actual_lines WHERE id = ?').run(id);
    return result.changes > 0;
  }

  getActualSummary(fiscalYear: number): {
    totalRevenue: number;
    totalExpense: number;
    netActual: number;
  } {
    const summary = db.prepare(`
      SELECT
        COALESCE(SUM(CASE WHEN bc.type = 'revenue' THEN al.amount ELSE 0 END), 0) as totalRevenue,
        COALESCE(SUM(CASE WHEN bc.type = 'expense' THEN al.amount ELSE 0 END), 0) as totalExpense
      FROM actual_lines al
      JOIN budget_categories bc ON al.category_id = bc.id
      WHERE al.fiscal_year = ?
    `).get(fiscalYear) as { totalRevenue: number; totalExpense: number };

    return {
      ...summary,
      netActual: summary.totalRevenue - summary.totalExpense
    };
  }

  getMonthlyActualSummary(fiscalYear: number, categoryId: number): { month: number; total: number }[] {
    const rows = db.prepare(`
      SELECT month, SUM(amount) as total
      FROM actual_lines
      WHERE fiscal_year = ? AND category_id = ?
      GROUP BY month
      ORDER BY month
    `).all(fiscalYear, categoryId);
    return rows as { month: number; total: number }[];
  }
}

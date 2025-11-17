import { db } from '../database/schema.js';
import type { VarianceAnalysis, MonthlyPerformance } from '../../../shared/types.js';

export class VarianceService {
  getVarianceAnalysis(fiscalYear: number, month?: number): VarianceAnalysis[] {
    let query = `
      SELECT
        bc.id as categoryId,
        bc.name as categoryName,
        bc.type,
        bl.month,
        bl.fiscal_year as fiscalYear,
        COALESCE(bl.amount, 0) as budgeted,
        COALESCE(SUM(al.amount), 0) as actual
      FROM budget_categories bc
      LEFT JOIN budget_lines bl ON bc.id = bl.category_id AND bl.fiscal_year = ?
      LEFT JOIN actual_lines al ON bc.id = al.category_id AND al.fiscal_year = ? AND al.month = bl.month
    `;

    const params: any[] = [fiscalYear, fiscalYear];

    if (month) {
      query += ' WHERE bl.month = ?';
      params.push(month);
    }

    query += `
      GROUP BY bc.id, bc.name, bc.type, bl.month, bl.fiscal_year, bl.amount
      HAVING bl.amount IS NOT NULL
      ORDER BY bl.month, bc.type, bc.name
    `;

    const rows = db.prepare(query).all(...params) as any[];

    return rows.map(row => {
      const variance = row.actual - row.budgeted;
      const variancePercent = row.budgeted !== 0 ? (variance / row.budgeted) * 100 : 0;

      return {
        categoryId: row.categoryId,
        categoryName: row.categoryName,
        type: row.type,
        month: row.month,
        fiscalYear: row.fiscalYear,
        budgeted: row.budgeted,
        actual: row.actual,
        variance,
        variancePercent
      };
    });
  }

  getMonthlyPerformance(fiscalYear: number): MonthlyPerformance[] {
    const rows = db.prepare(`
      SELECT
        month,
        SUM(CASE WHEN bc.type = 'revenue' AND source = 'budget' THEN amount ELSE 0 END) as totalRevenueBudget,
        SUM(CASE WHEN bc.type = 'revenue' AND source = 'actual' THEN amount ELSE 0 END) as totalRevenueActual,
        SUM(CASE WHEN bc.type = 'expense' AND source = 'budget' THEN amount ELSE 0 END) as totalExpenseBudget,
        SUM(CASE WHEN bc.type = 'expense' AND source = 'actual' THEN amount ELSE 0 END) as totalExpenseActual
      FROM (
        SELECT bl.month, bc.type, bl.amount, 'budget' as source
        FROM budget_lines bl
        JOIN budget_categories bc ON bl.category_id = bc.id
        WHERE bl.fiscal_year = ?

        UNION ALL

        SELECT al.month, bc.type, SUM(al.amount) as amount, 'actual' as source
        FROM actual_lines al
        JOIN budget_categories bc ON al.category_id = bc.id
        WHERE al.fiscal_year = ?
        GROUP BY al.month, bc.type
      ) combined
      JOIN budget_categories bc ON 1=1
      GROUP BY month
      ORDER BY month
    `).all(fiscalYear, fiscalYear) as any[];

    return rows.map(row => {
      const netBudget = row.totalRevenueBudget - row.totalExpenseBudget;
      const netActual = row.totalRevenueActual - row.totalExpenseActual;
      const revenueVariance = row.totalRevenueActual - row.totalRevenueBudget;
      const expenseVariance = row.totalExpenseActual - row.totalExpenseBudget;
      const netVariance = netActual - netBudget;

      return {
        month: row.month,
        fiscalYear,
        totalRevenueBudget: row.totalRevenueBudget,
        totalRevenueActual: row.totalRevenueActual,
        totalExpenseBudget: row.totalExpenseBudget,
        totalExpenseActual: row.totalExpenseActual,
        netBudget,
        netActual,
        revenueVariance,
        expenseVariance,
        netVariance
      };
    });
  }

  getTopVariances(fiscalYear: number, limit: number = 10): VarianceAnalysis[] {
    const variances = this.getVarianceAnalysis(fiscalYear);

    // Sort by absolute variance amount
    return variances
      .sort((a, b) => Math.abs(b.variance) - Math.abs(a.variance))
      .slice(0, limit);
  }

  getYTDVariance(fiscalYear: number, throughMonth: number): {
    totalRevenueBudget: number;
    totalRevenueActual: number;
    totalExpenseBudget: number;
    totalExpenseActual: number;
    revenueVariance: number;
    expenseVariance: number;
    netVariance: number;
  } {
    const result = db.prepare(`
      SELECT
        COALESCE(SUM(CASE WHEN bc.type = 'revenue' AND source = 'budget' THEN amount ELSE 0 END), 0) as totalRevenueBudget,
        COALESCE(SUM(CASE WHEN bc.type = 'revenue' AND source = 'actual' THEN amount ELSE 0 END), 0) as totalRevenueActual,
        COALESCE(SUM(CASE WHEN bc.type = 'expense' AND source = 'budget' THEN amount ELSE 0 END), 0) as totalExpenseBudget,
        COALESCE(SUM(CASE WHEN bc.type = 'expense' AND source = 'actual' THEN amount ELSE 0 END), 0) as totalExpenseActual
      FROM (
        SELECT bc.type, bl.amount, 'budget' as source
        FROM budget_lines bl
        JOIN budget_categories bc ON bl.category_id = bc.id
        WHERE bl.fiscal_year = ? AND bl.month <= ?

        UNION ALL

        SELECT bc.type, al.amount, 'actual' as source
        FROM actual_lines al
        JOIN budget_categories bc ON al.category_id = bc.id
        WHERE al.fiscal_year = ? AND al.month <= ?
      ) combined
      JOIN budget_categories bc ON 1=1
    `).get(fiscalYear, throughMonth, fiscalYear, throughMonth) as any;

    return {
      totalRevenueBudget: result.totalRevenueBudget,
      totalRevenueActual: result.totalRevenueActual,
      totalExpenseBudget: result.totalExpenseBudget,
      totalExpenseActual: result.totalExpenseActual,
      revenueVariance: result.totalRevenueActual - result.totalRevenueBudget,
      expenseVariance: result.totalExpenseActual - result.totalExpenseBudget,
      netVariance: (result.totalRevenueActual - result.totalExpenseActual) -
                   (result.totalRevenueBudget - result.totalExpenseBudget)
    };
  }
}

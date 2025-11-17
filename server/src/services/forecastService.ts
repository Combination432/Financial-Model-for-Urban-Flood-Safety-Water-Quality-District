import { db } from '../database/schema.js';
import * as ss from 'simple-statistics';
import type { TrendAnalysis } from '../../../shared/types.js';

export class ForecastService {
  getTrendAnalysis(categoryId: number, fiscalYear: number, lookbackMonths: number = 12): TrendAnalysis | null {
    // Get historical actual data
    const dataPoints = db.prepare(`
      SELECT
        al.month,
        al.fiscal_year as fiscalYear,
        SUM(al.amount) as amount
      FROM actual_lines al
      WHERE al.category_id = ?
        AND (
          al.fiscal_year = ?
          OR (al.fiscal_year = ? - 1 AND al.month > (12 - ?))
        )
      GROUP BY al.fiscal_year, al.month
      ORDER BY al.fiscal_year, al.month
      LIMIT ?
    `).all(categoryId, fiscalYear, fiscalYear, lookbackMonths, lookbackMonths) as any[];

    if (dataPoints.length < 3) {
      return null;
    }

    const category = db.prepare('SELECT name FROM budget_categories WHERE id = ?').get(categoryId) as { name: string };

    // Prepare data for linear regression
    const xValues = dataPoints.map((_, idx) => idx);
    const yValues = dataPoints.map(dp => dp.amount);

    // Calculate linear regression
    const regression = ss.linearRegression([xValues, yValues].map((_, i) => [xValues[i], yValues[i]]));
    const slope = regression.m;

    // Determine trend
    let trend: 'increasing' | 'decreasing' | 'stable';
    const avgAmount = ss.mean(yValues);
    const slopePercent = (slope / avgAmount) * 100;

    if (slopePercent > 2) {
      trend = 'increasing';
    } else if (slopePercent < -2) {
      trend = 'decreasing';
    } else {
      trend = 'stable';
    }

    // Calculate average monthly change
    const changes = [];
    for (let i = 1; i < yValues.length; i++) {
      changes.push(yValues[i] - yValues[i - 1]);
    }
    const avgMonthlyChange = changes.length > 0 ? ss.mean(changes) : 0;

    // Project next month
    const nextX = dataPoints.length;
    const projectedNext = regression.m * nextX + regression.b;

    return {
      categoryId,
      categoryName: category.name,
      dataPoints: dataPoints.map(dp => ({
        month: dp.month,
        fiscalYear: dp.fiscalYear,
        amount: dp.amount
      })),
      trend,
      avgMonthlyChange,
      projectedNext: Math.max(0, projectedNext) // Ensure non-negative
    };
  }

  getAllTrendAnalyses(fiscalYear: number): TrendAnalysis[] {
    const categories = db.prepare('SELECT id FROM budget_categories').all() as { id: number }[];

    const trends: TrendAnalysis[] = [];
    for (const cat of categories) {
      const trend = this.getTrendAnalysis(cat.id, fiscalYear);
      if (trend) {
        trends.push(trend);
      }
    }

    return trends;
  }

  getForecast(categoryId: number, fiscalYear: number, monthsAhead: number = 6): {
    categoryId: number;
    categoryName: string;
    forecasts: { month: number; fiscalYear: number; projectedAmount: number }[];
  } | null {
    const trend = this.getTrendAnalysis(categoryId, fiscalYear, 12);
    if (!trend) return null;

    // Use linear regression for simple forecasting
    const xValues = trend.dataPoints.map((_, idx) => idx);
    const yValues = trend.dataPoints.map(dp => dp.amount);
    const regression = ss.linearRegression([xValues, yValues].map((_, i) => [xValues[i], yValues[i]]));

    const forecasts = [];
    const lastDataPoint = trend.dataPoints[trend.dataPoints.length - 1];
    let currentMonth = lastDataPoint.month;
    let currentYear = lastDataPoint.fiscalYear;

    for (let i = 1; i <= monthsAhead; i++) {
      currentMonth++;
      if (currentMonth > 12) {
        currentMonth = 1;
        currentYear++;
      }

      const x = trend.dataPoints.length + i - 1;
      const projectedAmount = Math.max(0, regression.m * x + regression.b);

      forecasts.push({
        month: currentMonth,
        fiscalYear: currentYear,
        projectedAmount: Math.round(projectedAmount)
      });
    }

    return {
      categoryId,
      categoryName: trend.categoryName,
      forecasts
    };
  }

  getCostOfService(categoryId: number, fiscalYear: number): {
    categoryId: number;
    categoryName: string;
    totalCost: number;
    monthlyAverage: number;
    perUnitMetrics?: {
      costPerMonth: number;
      trend: string;
    };
  } | null {
    const category = db.prepare('SELECT name, type FROM budget_categories WHERE id = ?').get(categoryId) as
      { name: string; type: string } | null;

    if (!category || category.type !== 'expense') {
      return null;
    }

    const actuals = db.prepare(`
      SELECT SUM(amount) as totalCost, COUNT(DISTINCT month) as monthCount
      FROM actual_lines
      WHERE category_id = ? AND fiscal_year = ?
    `).get(categoryId, fiscalYear) as { totalCost: number; monthCount: number };

    const monthlyAverage = actuals.monthCount > 0 ? actuals.totalCost / actuals.monthCount : 0;

    const trend = this.getTrendAnalysis(categoryId, fiscalYear);

    return {
      categoryId,
      categoryName: category.name,
      totalCost: actuals.totalCost || 0,
      monthlyAverage,
      perUnitMetrics: trend ? {
        costPerMonth: monthlyAverage,
        trend: trend.trend
      } : undefined
    };
  }
}

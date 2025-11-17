import { db } from '../database/schema.js';
import type { LongTermPlan, LongTermPlanLine } from '../../../shared/types.js';

export class PlanningService {
  getAllPlans(): LongTermPlan[] {
    const rows = db.prepare(`
      SELECT
        id,
        name,
        description,
        start_year as startYear,
        end_year as endYear,
        assumptions,
        created_at as createdAt,
        updated_at as updatedAt
      FROM long_term_plans
      ORDER BY created_at DESC
    `).all();
    return rows as LongTermPlan[];
  }

  getPlanById(id: number): LongTermPlan | null {
    const row = db.prepare(`
      SELECT
        id,
        name,
        description,
        start_year as startYear,
        end_year as endYear,
        assumptions,
        created_at as createdAt,
        updated_at as updatedAt
      FROM long_term_plans
      WHERE id = ?
    `).get(id);
    return row as LongTermPlan | null;
  }

  createPlan(plan: Omit<LongTermPlan, 'id' | 'createdAt' | 'updatedAt'>): LongTermPlan {
    const result = db.prepare(`
      INSERT INTO long_term_plans (name, description, start_year, end_year, assumptions)
      VALUES (?, ?, ?, ?, ?)
    `).run(plan.name, plan.description || null, plan.startYear, plan.endYear, plan.assumptions || null);

    return this.getPlanById(result.lastInsertRowid as number)!;
  }

  updatePlan(id: number, updates: Partial<Omit<LongTermPlan, 'id' | 'createdAt' | 'updatedAt'>>): LongTermPlan | null {
    const existing = this.getPlanById(id);
    if (!existing) return null;

    const fields: string[] = [];
    const values: any[] = [];

    if (updates.name !== undefined) {
      fields.push('name = ?');
      values.push(updates.name);
    }
    if (updates.description !== undefined) {
      fields.push('description = ?');
      values.push(updates.description);
    }
    if (updates.startYear !== undefined) {
      fields.push('start_year = ?');
      values.push(updates.startYear);
    }
    if (updates.endYear !== undefined) {
      fields.push('end_year = ?');
      values.push(updates.endYear);
    }
    if (updates.assumptions !== undefined) {
      fields.push('assumptions = ?');
      values.push(updates.assumptions);
    }

    if (fields.length === 0) return existing;

    fields.push('updated_at = CURRENT_TIMESTAMP');
    values.push(id);

    db.prepare(`
      UPDATE long_term_plans
      SET ${fields.join(', ')}
      WHERE id = ?
    `).run(...values);

    return this.getPlanById(id);
  }

  deletePlan(id: number): boolean {
    const result = db.prepare('DELETE FROM long_term_plans WHERE id = ?').run(id);
    return result.changes > 0;
  }

  getPlanLines(planId: number): LongTermPlanLine[] {
    const rows = db.prepare(`
      SELECT
        id,
        plan_id as planId,
        category_id as categoryId,
        fiscal_year as fiscalYear,
        projected_amount as projectedAmount,
        growth_rate as growthRate,
        notes
      FROM long_term_plan_lines
      WHERE plan_id = ?
      ORDER BY fiscal_year, category_id
    `).all(planId);
    return rows as LongTermPlanLine[];
  }

  createOrUpdatePlanLine(planLine: Omit<LongTermPlanLine, 'id'>): LongTermPlanLine {
    const existing = db.prepare(`
      SELECT id FROM long_term_plan_lines
      WHERE plan_id = ? AND category_id = ? AND fiscal_year = ?
    `).get(planLine.planId, planLine.categoryId, planLine.fiscalYear) as { id: number } | undefined;

    if (existing) {
      db.prepare(`
        UPDATE long_term_plan_lines
        SET projected_amount = ?, growth_rate = ?, notes = ?
        WHERE id = ?
      `).run(planLine.projectedAmount, planLine.growthRate || null, planLine.notes || null, existing.id);

      return this.getPlanLineById(existing.id)!;
    } else {
      const result = db.prepare(`
        INSERT INTO long_term_plan_lines (plan_id, category_id, fiscal_year, projected_amount, growth_rate, notes)
        VALUES (?, ?, ?, ?, ?, ?)
      `).run(
        planLine.planId,
        planLine.categoryId,
        planLine.fiscalYear,
        planLine.projectedAmount,
        planLine.growthRate || null,
        planLine.notes || null
      );

      return this.getPlanLineById(result.lastInsertRowid as number)!;
    }
  }

  getPlanLineById(id: number): LongTermPlanLine | null {
    const row = db.prepare(`
      SELECT
        id,
        plan_id as planId,
        category_id as categoryId,
        fiscal_year as fiscalYear,
        projected_amount as projectedAmount,
        growth_rate as growthRate,
        notes
      FROM long_term_plan_lines
      WHERE id = ?
    `).get(id);
    return row as LongTermPlanLine | null;
  }

  deletePlanLine(id: number): boolean {
    const result = db.prepare('DELETE FROM long_term_plan_lines WHERE id = ?').run(id);
    return result.changes > 0;
  }

  generatePlanFromBudget(
    planName: string,
    description: string,
    baseFiscalYear: number,
    startYear: number,
    endYear: number,
    assumptions: string
  ): LongTermPlan {
    // Create the plan
    const plan = this.createPlan({
      name: planName,
      description,
      startYear,
      endYear,
      assumptions
    });

    // Get budget data from base year
    const budgetLines = db.prepare(`
      SELECT category_id, SUM(amount) as totalAmount
      FROM budget_lines
      WHERE fiscal_year = ?
      GROUP BY category_id
    `).all(baseFiscalYear) as { category_id: number; totalAmount: number }[];

    // Project forward with assumed growth rates
    const defaultGrowthRate = 0.03; // 3% annual growth

    for (const budgetLine of budgetLines) {
      for (let year = startYear; year <= endYear; year++) {
        const yearsFromBase = year - baseFiscalYear;
        const projectedAmount = budgetLine.totalAmount * Math.pow(1 + defaultGrowthRate, yearsFromBase);

        this.createOrUpdatePlanLine({
          planId: plan.id,
          categoryId: budgetLine.category_id,
          fiscalYear: year,
          projectedAmount: Math.round(projectedAmount),
          growthRate: defaultGrowthRate,
          notes: `Projected from FY ${baseFiscalYear} budget`
        });
      }
    }

    return plan;
  }
}

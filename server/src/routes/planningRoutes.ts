import { Router } from 'express';
import { PlanningService } from '../services/planningService.js';

const router = Router();
const planningService = new PlanningService();

// Get all plans
router.get('/plans', (req, res) => {
  try {
    const plans = planningService.getAllPlans();
    res.json(plans);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch plans' });
  }
});

// Get a plan by ID
router.get('/plans/:id', (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const plan = planningService.getPlanById(id);
    if (plan) {
      res.json(plan);
    } else {
      res.status(404).json({ error: 'Plan not found' });
    }
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch plan' });
  }
});

// Create a new plan
router.post('/plans', (req, res) => {
  try {
    const plan = planningService.createPlan(req.body);
    res.status(201).json(plan);
  } catch (error) {
    res.status(500).json({ error: 'Failed to create plan' });
  }
});

// Update a plan
router.put('/plans/:id', (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const plan = planningService.updatePlan(id, req.body);
    if (plan) {
      res.json(plan);
    } else {
      res.status(404).json({ error: 'Plan not found' });
    }
  } catch (error) {
    res.status(500).json({ error: 'Failed to update plan' });
  }
});

// Delete a plan
router.delete('/plans/:id', (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const success = planningService.deletePlan(id);
    if (success) {
      res.json({ success: true });
    } else {
      res.status(404).json({ error: 'Plan not found' });
    }
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete plan' });
  }
});

// Get plan lines
router.get('/plans/:planId/lines', (req, res) => {
  try {
    const planId = parseInt(req.params.planId);
    const lines = planningService.getPlanLines(planId);
    res.json(lines);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch plan lines' });
  }
});

// Create or update a plan line
router.post('/plans/:planId/lines', (req, res) => {
  try {
    const planId = parseInt(req.params.planId);
    const line = planningService.createOrUpdatePlanLine({
      ...req.body,
      planId
    });
    res.json(line);
  } catch (error) {
    res.status(500).json({ error: 'Failed to save plan line' });
  }
});

// Delete a plan line
router.delete('/lines/:id', (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const success = planningService.deletePlanLine(id);
    if (success) {
      res.json({ success: true });
    } else {
      res.status(404).json({ error: 'Plan line not found' });
    }
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete plan line' });
  }
});

// Generate a plan from existing budget
router.post('/plans/generate', (req, res) => {
  try {
    const { planName, description, baseFiscalYear, startYear, endYear, assumptions } = req.body;
    const plan = planningService.generatePlanFromBudget(
      planName,
      description,
      baseFiscalYear,
      startYear,
      endYear,
      assumptions
    );
    res.status(201).json(plan);
  } catch (error) {
    res.status(500).json({ error: 'Failed to generate plan' });
  }
});

export default router;

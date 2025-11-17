import { Router } from 'express';
import { BudgetService } from '../services/budgetService.js';

const router = Router();
const budgetService = new BudgetService();

// Get all budget categories
router.get('/categories', (req, res) => {
  try {
    const categories = budgetService.getAllCategories();
    res.json(categories);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch categories' });
  }
});

// Create a new category
router.post('/categories', (req, res) => {
  try {
    const category = budgetService.createCategory(req.body);
    res.status(201).json(category);
  } catch (error) {
    res.status(500).json({ error: 'Failed to create category' });
  }
});

// Get budget lines for a fiscal year
router.get('/lines/:fiscalYear', (req, res) => {
  try {
    const fiscalYear = parseInt(req.params.fiscalYear);
    const categoryId = req.query.categoryId ? parseInt(req.query.categoryId as string) : undefined;
    const lines = budgetService.getBudgetLines(fiscalYear, categoryId);
    res.json(lines);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch budget lines' });
  }
});

// Create or update a budget line
router.post('/lines', (req, res) => {
  try {
    const line = budgetService.createOrUpdateBudgetLine(req.body);
    res.json(line);
  } catch (error) {
    res.status(500).json({ error: 'Failed to save budget line' });
  }
});

// Delete a budget line
router.delete('/lines/:id', (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const success = budgetService.deleteBudgetLine(id);
    if (success) {
      res.json({ success: true });
    } else {
      res.status(404).json({ error: 'Budget line not found' });
    }
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete budget line' });
  }
});

// Get budget summary
router.get('/summary/:fiscalYear', (req, res) => {
  try {
    const fiscalYear = parseInt(req.params.fiscalYear);
    const summary = budgetService.getBudgetSummary(fiscalYear);
    res.json(summary);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch budget summary' });
  }
});

export default router;

import { Router } from 'express';
import { ActualService } from '../services/actualService.js';

const router = Router();
const actualService = new ActualService();

// Get actual lines
router.get('/lines/:fiscalYear', (req, res) => {
  try {
    const fiscalYear = parseInt(req.params.fiscalYear);
    const categoryId = req.query.categoryId ? parseInt(req.query.categoryId as string) : undefined;
    const month = req.query.month ? parseInt(req.query.month as string) : undefined;
    const lines = actualService.getActualLines(fiscalYear, categoryId, month);
    res.json(lines);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch actual lines' });
  }
});

// Create a new actual line
router.post('/lines', (req, res) => {
  try {
    const line = actualService.createActualLine(req.body);
    res.status(201).json(line);
  } catch (error) {
    res.status(500).json({ error: 'Failed to create actual line' });
  }
});

// Update an actual line
router.put('/lines/:id', (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const line = actualService.updateActualLine(id, req.body);
    if (line) {
      res.json(line);
    } else {
      res.status(404).json({ error: 'Actual line not found' });
    }
  } catch (error) {
    res.status(500).json({ error: 'Failed to update actual line' });
  }
});

// Delete an actual line
router.delete('/lines/:id', (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const success = actualService.deleteActualLine(id);
    if (success) {
      res.json({ success: true });
    } else {
      res.status(404).json({ error: 'Actual line not found' });
    }
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete actual line' });
  }
});

// Get actual summary
router.get('/summary/:fiscalYear', (req, res) => {
  try {
    const fiscalYear = parseInt(req.params.fiscalYear);
    const summary = actualService.getActualSummary(fiscalYear);
    res.json(summary);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch actual summary' });
  }
});

export default router;

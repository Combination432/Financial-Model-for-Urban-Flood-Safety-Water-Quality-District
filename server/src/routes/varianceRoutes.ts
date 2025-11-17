import { Router } from 'express';
import { VarianceService } from '../services/varianceService.js';

const router = Router();
const varianceService = new VarianceService();

// Get variance analysis
router.get('/analysis/:fiscalYear', (req, res) => {
  try {
    const fiscalYear = parseInt(req.params.fiscalYear);
    const month = req.query.month ? parseInt(req.query.month as string) : undefined;
    const analysis = varianceService.getVarianceAnalysis(fiscalYear, month);
    res.json(analysis);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch variance analysis' });
  }
});

// Get monthly performance
router.get('/monthly/:fiscalYear', (req, res) => {
  try {
    const fiscalYear = parseInt(req.params.fiscalYear);
    const performance = varianceService.getMonthlyPerformance(fiscalYear);
    res.json(performance);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch monthly performance' });
  }
});

// Get top variances
router.get('/top/:fiscalYear', (req, res) => {
  try {
    const fiscalYear = parseInt(req.params.fiscalYear);
    const limit = req.query.limit ? parseInt(req.query.limit as string) : 10;
    const topVariances = varianceService.getTopVariances(fiscalYear, limit);
    res.json(topVariances);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch top variances' });
  }
});

// Get YTD variance
router.get('/ytd/:fiscalYear/:month', (req, res) => {
  try {
    const fiscalYear = parseInt(req.params.fiscalYear);
    const month = parseInt(req.params.month);
    const ytd = varianceService.getYTDVariance(fiscalYear, month);
    res.json(ytd);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch YTD variance' });
  }
});

export default router;

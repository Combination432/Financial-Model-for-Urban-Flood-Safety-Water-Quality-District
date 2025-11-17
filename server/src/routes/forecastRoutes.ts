import { Router } from 'express';
import { ForecastService } from '../services/forecastService.js';

const router = Router();
const forecastService = new ForecastService();

// Get trend analysis for a category
router.get('/trend/:categoryId/:fiscalYear', (req, res) => {
  try {
    const categoryId = parseInt(req.params.categoryId);
    const fiscalYear = parseInt(req.params.fiscalYear);
    const lookbackMonths = req.query.lookback ? parseInt(req.query.lookback as string) : 12;
    const trend = forecastService.getTrendAnalysis(categoryId, fiscalYear, lookbackMonths);
    if (trend) {
      res.json(trend);
    } else {
      res.status(404).json({ error: 'Insufficient data for trend analysis' });
    }
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch trend analysis' });
  }
});

// Get all trend analyses
router.get('/trends/:fiscalYear', (req, res) => {
  try {
    const fiscalYear = parseInt(req.params.fiscalYear);
    const trends = forecastService.getAllTrendAnalyses(fiscalYear);
    res.json(trends);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch trend analyses' });
  }
});

// Get forecast for a category
router.get('/forecast/:categoryId/:fiscalYear', (req, res) => {
  try {
    const categoryId = parseInt(req.params.categoryId);
    const fiscalYear = parseInt(req.params.fiscalYear);
    const monthsAhead = req.query.months ? parseInt(req.query.months as string) : 6;
    const forecast = forecastService.getForecast(categoryId, fiscalYear, monthsAhead);
    if (forecast) {
      res.json(forecast);
    } else {
      res.status(404).json({ error: 'Insufficient data for forecasting' });
    }
  } catch (error) {
    res.status(500).json({ error: 'Failed to generate forecast' });
  }
});

// Get cost of service analysis
router.get('/cost-of-service/:categoryId/:fiscalYear', (req, res) => {
  try {
    const categoryId = parseInt(req.params.categoryId);
    const fiscalYear = parseInt(req.params.fiscalYear);
    const analysis = forecastService.getCostOfService(categoryId, fiscalYear);
    if (analysis) {
      res.json(analysis);
    } else {
      res.status(404).json({ error: 'Category not found or not an expense category' });
    }
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch cost of service analysis' });
  }
});

export default router;

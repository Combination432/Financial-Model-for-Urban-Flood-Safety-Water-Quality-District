import express from 'express';
import cors from 'cors';
import { initializeDatabase } from './database/schema.js';
import budgetRoutes from './routes/budgetRoutes.js';
import actualRoutes from './routes/actualRoutes.js';
import varianceRoutes from './routes/varianceRoutes.js';
import forecastRoutes from './routes/forecastRoutes.js';
import planningRoutes from './routes/planningRoutes.js';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3001;

// Ensure data directory exists
const dataDir = path.join(__dirname, '../data');
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

// Initialize database
initializeDatabase();

// Middleware
app.use(cors());
app.use(express.json());

// Routes
app.use('/api/budget', budgetRoutes);
app.use('/api/actuals', actualRoutes);
app.use('/api/variance', varianceRoutes);
app.use('/api/forecast', forecastRoutes);
app.use('/api/planning', planningRoutes);

// Dashboard summary endpoint
app.get('/api/dashboard/:fiscalYear/:month', async (req, res) => {
  try {
    const { VarianceService } = await import('./services/varianceService.js');
    const varianceService = new VarianceService();

    const fiscalYear = parseInt(req.params.fiscalYear);
    const month = parseInt(req.params.month);

    const ytd = varianceService.getYTDVariance(fiscalYear, month);
    const monthlyPerformance = varianceService.getMonthlyPerformance(fiscalYear);
    const topVariances = varianceService.getTopVariances(fiscalYear, 5);

    const dashboard = {
      currentFiscalYear: fiscalYear,
      currentMonth: month,
      ytdRevenueBudget: ytd.totalRevenueBudget,
      ytdRevenueActual: ytd.totalRevenueActual,
      ytdExpenseBudget: ytd.totalExpenseBudget,
      ytdExpenseActual: ytd.totalExpenseActual,
      ytdNetBudget: ytd.totalRevenueBudget - ytd.totalExpenseBudget,
      ytdNetActual: ytd.totalRevenueActual - ytd.totalExpenseActual,
      monthlyPerformance,
      topVariances
    };

    res.json(dashboard);
  } catch (error) {
    console.error('Dashboard error:', error);
    res.status(500).json({ error: 'Failed to fetch dashboard data' });
  }
});

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok' });
});

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
  console.log(`API available at http://localhost:${PORT}/api`);
});

# Urban Flood Safety & Water Quality District - Financial Modeling Application

A comprehensive financial modeling and budgeting application designed specifically for the Urban Flood Safety & Water Quality District in Portland, OR. This application provides robust tools for budgeting, actuals tracking, variance analysis, forecasting, and long-term financial planning.

## Features

### 1. Financial Dashboard
- Real-time year-to-date (YTD) performance metrics
- Visual comparison of budgeted vs actual revenue and expenses
- Interactive charts showing monthly performance trends
- Top variance alerts for items requiring attention
- Customizable fiscal year and month filters

### 2. Budget Management
- Create and manage annual budgets by category
- Monthly budget allocation for revenue and expense categories
- Budget summary and totals
- Easy-to-use interface for budget entry and editing
- Export budget data to CSV

### 3. Actuals Tracking
- Record actual revenues and expenses as they occur
- Detailed transaction-level tracking
- Filter by fiscal year, month, and category
- Edit and delete actual entries
- Transaction date tracking for accurate reporting

### 4. Variance Analysis
- Comprehensive budget vs actual variance reporting
- Monthly and year-to-date variance calculations
- Visual variance trends with charts
- Favorable/unfavorable variance indicators
- Detailed variance percentage calculations
- Filter by revenue, expense, or all categories

### 5. Forecasting & Trend Analysis
- Statistical trend analysis using linear regression
- Automatic trend detection (increasing, decreasing, stable)
- Future projection calculations
- Historical data visualization
- Cost of service analysis
- Multi-month forecasting capabilities

### 6. Long-Term Financial Planning
- Multi-year financial planning (5+ years)
- Scenario-based planning with customizable assumptions
- Automatic plan generation from existing budgets
- Growth rate modeling
- Visual projection charts
- Comprehensive yearly summaries

## Technology Stack

### Frontend
- **React 18** with TypeScript
- **Vite** for fast development and building
- **Tailwind CSS** for styling
- **Recharts** for data visualization
- **React Router** for navigation
- **Axios** for API communication
- **date-fns** for date manipulation

### Backend
- **Node.js** with Express
- **TypeScript** for type safety
- **SQLite** with better-sqlite3 for database
- **simple-statistics** for statistical analysis
- **CORS** enabled for cross-origin requests

## Project Structure

```
.
├── client/                 # React frontend application
│   ├── src/
│   │   ├── components/    # Reusable React components
│   │   ├── pages/         # Page components
│   │   │   ├── Dashboard.tsx
│   │   │   ├── Budget.tsx
│   │   │   ├── Actuals.tsx
│   │   │   ├── Variance.tsx
│   │   │   ├── Forecast.tsx
│   │   │   └── Planning.tsx
│   │   ├── lib/
│   │   │   ├── api.ts     # API client functions
│   │   │   └── utils.ts   # Utility functions
│   │   ├── App.tsx        # Main application component
│   │   └── main.tsx       # Application entry point
│   └── package.json
│
├── server/                # Express backend API
│   ├── src/
│   │   ├── database/
│   │   │   └── schema.ts  # Database schema and initialization
│   │   ├── services/      # Business logic services
│   │   │   ├── budgetService.ts
│   │   │   ├── actualService.ts
│   │   │   ├── varianceService.ts
│   │   │   ├── forecastService.ts
│   │   │   └── planningService.ts
│   │   ├── routes/        # API route handlers
│   │   │   ├── budgetRoutes.ts
│   │   │   ├── actualRoutes.ts
│   │   │   ├── varianceRoutes.ts
│   │   │   ├── forecastRoutes.ts
│   │   │   └── planningRoutes.ts
│   │   └── index.ts       # Server entry point
│   └── package.json
│
├── shared/                # Shared TypeScript types
│   └── types.ts
│
└── package.json          # Root package.json for workspaces
```

## Installation

### Prerequisites
- Node.js (v18 or higher)
- npm (v8 or higher)

### Setup Instructions

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd Financial-Model-for-Urban-Flood-Safety-Water-Quality-District
   ```

2. **Install dependencies**
   ```bash
   npm install
   npm install --workspace=client
   npm install --workspace=server
   ```

   Or use the convenience script:
   ```bash
   npm run install:all
   ```

3. **Start the development servers**
   ```bash
   npm run dev
   ```

   This will start both the frontend (port 3000) and backend (port 3001) concurrently.

   Alternatively, start them separately:
   ```bash
   # Terminal 1 - Backend
   npm run dev:server

   # Terminal 2 - Frontend
   npm run dev:client
   ```

4. **Access the application**
   - Frontend: http://localhost:3000
   - Backend API: http://localhost:3001/api

## Database

The application uses SQLite for data storage. The database is automatically created and initialized with sample data on first run.

### Database Location
- Development: `server/data/financial.db`

### Sample Data
The application includes sample data for FY 2024 with:
- 14 budget categories (5 revenue, 9 expense)
- 12 months of budget data
- 5 months of actual transaction data
- Multiple fiscal years (2024, 2025, 2026)

### Database Schema

**Tables:**
- `budget_categories` - Revenue and expense categories
- `budget_lines` - Monthly budget allocations
- `actual_lines` - Actual revenue/expense transactions
- `long_term_plans` - Multi-year financial plans
- `long_term_plan_lines` - Projected amounts for plans
- `fiscal_years` - Fiscal year definitions

## API Endpoints

### Budget API
- `GET /api/budget/categories` - Get all categories
- `POST /api/budget/categories` - Create a new category
- `GET /api/budget/lines/:fiscalYear` - Get budget lines for a fiscal year
- `POST /api/budget/lines` - Create or update a budget line
- `DELETE /api/budget/lines/:id` - Delete a budget line
- `GET /api/budget/summary/:fiscalYear` - Get budget summary

### Actuals API
- `GET /api/actuals/lines/:fiscalYear` - Get actual lines
- `POST /api/actuals/lines` - Create an actual line
- `PUT /api/actuals/lines/:id` - Update an actual line
- `DELETE /api/actuals/lines/:id` - Delete an actual line
- `GET /api/actuals/summary/:fiscalYear` - Get actuals summary

### Variance API
- `GET /api/variance/analysis/:fiscalYear` - Get variance analysis
- `GET /api/variance/monthly/:fiscalYear` - Get monthly performance
- `GET /api/variance/top/:fiscalYear` - Get top variances
- `GET /api/variance/ytd/:fiscalYear/:month` - Get YTD variance

### Forecast API
- `GET /api/forecast/trend/:categoryId/:fiscalYear` - Get trend analysis
- `GET /api/forecast/trends/:fiscalYear` - Get all trend analyses
- `GET /api/forecast/forecast/:categoryId/:fiscalYear` - Get forecast
- `GET /api/forecast/cost-of-service/:categoryId/:fiscalYear` - Get cost analysis

### Planning API
- `GET /api/planning/plans` - Get all plans
- `GET /api/planning/plans/:id` - Get a specific plan
- `POST /api/planning/plans` - Create a new plan
- `PUT /api/planning/plans/:id` - Update a plan
- `DELETE /api/planning/plans/:id` - Delete a plan
- `GET /api/planning/plans/:planId/lines` - Get plan lines
- `POST /api/planning/plans/:planId/lines` - Create or update plan line
- `POST /api/planning/plans/generate` - Generate plan from budget

### Dashboard API
- `GET /api/dashboard/:fiscalYear/:month` - Get dashboard summary

## Usage Guide

### Managing Budgets

1. Navigate to the **Budget** page
2. Select a category from the left sidebar
3. Click "Edit Budget" to enter edit mode
4. Enter monthly budget amounts for each month
5. Click "Save" to store the budget
6. Use "Export" to download budget data as CSV

### Recording Actuals

1. Navigate to the **Actuals** page
2. Click "Add Actual" to open the entry form
3. Select category, month, and enter amount
4. Provide a transaction date and optional description
5. Click "Save" to record the actual
6. Edit or delete actuals as needed using the action buttons

### Analyzing Variances

1. Navigate to the **Variance Analysis** page
2. Select fiscal year and optional month filter
3. View summary cards showing revenue, expense, and net variances
4. Examine the variance trend charts
5. Review the detailed variance table
6. Filter by revenue or expense categories
7. Export variance data for reporting

### Forecasting Trends

1. Navigate to the **Forecasting & Trends** page
2. Select a category from the left sidebar
3. View the trend direction (increasing, decreasing, stable)
4. Examine historical data and projections
5. Review the average monthly change
6. Use the projected values for future planning

### Long-Term Planning

1. Navigate to the **Long-Term Planning** page
2. Click "Create Plan" to start a new plan
3. Enter plan name, years, and assumptions
4. Select a base fiscal year to project from
5. Click "Generate Plan" to create projections
6. View the multi-year financial projections
7. Analyze yearly summaries and charts

## Building for Production

```bash
# Build both client and server
npm run build

# Start production server
npm start
```

The production server will serve the built React app and API from port 3001.

## Development Tips

### Adding New Categories

Categories can be added through the API or directly in the database:

```typescript
// Via API
await budgetAPI.createCategory({
  name: 'New Category',
  type: 'revenue', // or 'expense'
  description: 'Category description'
});
```

### Modifying Growth Rates

Edit the `generatePlanFromBudget` function in `planningService.ts` to customize default growth rates:

```typescript
const defaultGrowthRate = 0.03; // 3% annual growth
```

### Customizing Fiscal Year

The application defaults to July-June fiscal years. Modify in `schema.ts`:

```typescript
insertFiscalYear.run(2024, '2024-07-01', '2025-06-30', 1);
```

## Data Export

All major views support data export to CSV format:
- Budget data
- Actual transactions
- Variance analysis
- Forecast projections

Use the "Export" button in each view to download data.

## Security Considerations

### Current Implementation
- SQLite database for development and small deployments
- No authentication/authorization implemented
- CORS enabled for development

### Production Recommendations
1. Implement user authentication (e.g., OAuth, JWT)
2. Add role-based access control
3. Use PostgreSQL or MySQL for production database
4. Enable HTTPS
5. Implement rate limiting
6. Add input validation and sanitization
7. Regular database backups

## Contributing

1. Create a feature branch
2. Make your changes
3. Test thoroughly
4. Submit a pull request

## License

MIT License

## Support

For issues or questions, please contact the development team or create an issue in the repository.

## Future Enhancements

Potential features for future development:
- Multi-user support with authentication
- Role-based permissions
- PDF report generation
- Email notifications for variances
- Integration with accounting systems
- Mobile app version
- Advanced analytics and AI-powered forecasting
- Scenario comparison tools
- Budget approval workflows
- Audit trail and change history

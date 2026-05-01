# Data Migration System - Setup & Configuration Guide

## Overview

This system handles zero-data-loss migrations of 70+ products and expenses from Google Sheets to MongoDB with built-in verification and rollback capabilities.

## Prerequisites

1. **Google Sheets API Access**
   - Create a project in [Google Cloud Console](https://console.cloud.google.com)
   - Enable Google Sheets API v4
   - Create an API Key (not OAuth)
   - Create a public Google Sheets file with your data

2. **Environment Configuration**
   - Create `.env` file in the **server** directory
   - Add configuration variables (see below)

## Environment Variables

Create `server/.env` with the following configuration:

```env
# MongoDB Connection
MONGO_URI=mongodb+srv://username:password@cluster.mongodb.net/db_name

# Google Sheets Configuration
GOOGLE_SHEETS_SPREADSHEET_ID=<your-spreadsheet-id>
GOOGLE_SHEETS_API_KEY=<your-api-key>

# Sheet Names (customize to match your sheet names)
SHEET_PRODUCTS=Products
SHEET_EXPENSES=Expenses
SHEET_STOCK=Stock
SHEET_ACCOUNTING=Accounting

# Product Column Headers (must match your sheet exactly)
PRODUCT_COL_NAME=Product Name
PRODUCT_COL_COUNTRY=Country
PRODUCT_COL_STATUS=Status
PRODUCT_COL_SELLING_PRICE=Selling Price
PRODUCT_COL_COST=Cost Per Unit
PRODUCT_COL_LEADS=Total Leads
PRODUCT_COL_ORDERS=Total Orders
PRODUCT_COL_DELIVERED=Delivered Units
PRODUCT_COL_CONFIRMS=Total Confirms
PRODUCT_COL_AD_SPEND=Total Ad Spend
PRODUCT_COL_STOCK=Initial Stock
PRODUCT_COL_SKU=SKU

# Expense Column Headers (must match your sheet exactly)
EXPENSE_COL_DATE=Date
EXPENSE_COL_CATEGORY=Category
EXPENSE_COL_AMOUNT=Amount
EXPENSE_COL_NOTES=Notes

# Stock Column Headers (optional)
STOCK_COL_SKU=SKU
STOCK_COL_NAME=Product Name
STOCK_COL_REMAINING=Remaining Stock
STOCK_COL_IN_TRANSIT=Stock In Transit
STOCK_COL_LOW_THRESHOLD=Low Stock Threshold

# Migration Settings
MIGRATION_BATCH_SIZE=50
MIGRATION_REQUEST_DELAY=100

# Verification Settings (tolerance for floating point comparisons)
VERIFY_REVENUE_TOLERANCE=0.01
VERIFY_COUNT_TOLERANCE=0
```

## Google Sheets Format

### Products Sheet

Must have columns (case-sensitive):

```
Product Name | Country | Status | Selling Price | Cost Per Unit | Total Leads | Total Orders | Delivered Units | Total Confirms | Total Ad Spend | Initial Stock | SKU
```

Example:

```
Widget A | USA | Active | 99.99 | 45.00 | 150 | 45 | 40 | 12 | 500.00 | 75
```

### Expenses Sheet

Must have columns:

```
Date | Category | Amount | Notes
```

Example:

```
2024-01-15 | Logistics & Shipping | 250.00 | January shipment
```

**Valid Categories:**

- Salaries & Wages
- Logistics & Shipping
- Marketing Tools
- Software & Subscriptions
- Office Rent
- Utilities
- Travel
- Miscellaneous

## API Endpoints

### 1. Start Migration

**POST** `/api/migrate/google-sheets`

Request Body:

```json
{
  "dryRun": true
}
```

Response:

```json
{
  "success": true,
  "message": "Migration started successfully",
  "data": {
    "migrationId": "migration_xxxxx",
    "status": "completed",
    "totalRowsRead": 145,
    "totalRowsProcessed": 145,
    "totalRowsSucceeded": 143,
    "totalRowsFailed": 2,
    "batchesCompleted": 3,
    "failedRows": [
      {
        "rowNumber": 42,
        "rowData": {...},
        "error": "Product name is required"
      }
    ],
    "insertedProductCount": 70,
    "insertedExpenseCount": 73
  }
}
```

### 2. Get Migration Status

**GET** `/api/migrate/status/:migrationId`

Response:

```json
{
  "success": true,
  "data": {
    "migrationId": "migration_xxxxx",
    "status": "completed",
    "totalRowsRead": 145,
    "totalRowsSucceeded": 143,
    "totalRowsFailed": 2,
    "failedRows": [...],
    "insertedProductCount": 70,
    "insertedExpenseCount": 73,
    "verificationResult": null,
    "rollbackInfo": null
  }
}
```

### 3. Resume Paused Migration

**POST** `/api/migrate/resume/:migrationId`

Request Body:

```json
{
  "fromBatch": 2
}
```

### 4. Verify Data Integrity

**GET** `/api/migrate/verify`

Response:

```json
{
  "success": true,
  "message": "Verification passed - data matches",
  "data": {
    "timestamp": "2024-04-27T14:22:00.000Z",
    "googleSheetsData": {
      "totalRevenue": 7499.5,
      "totalExpenses": 3250.75,
      "totalAdSpend": 1500.0,
      "totalProducts": 70,
      "totalExpenseRecords": 73,
      "totalStock": 5420
    },
    "mongoDatabaseData": {
      "totalRevenue": 7499.5,
      "totalExpenses": 3250.75,
      "totalAdSpend": 1500.0,
      "totalProducts": 70,
      "totalExpenseRecords": 73,
      "totalStock": 5420
    },
    "matches": true,
    "mismatches": [],
    "summary": {
      "revenueMatch": true,
      "expensesMatch": true,
      "productsMatch": true,
      "expenseRecordsMatch": true,
      "stockMatch": true
    }
  }
}
```

### 5. Download Reconciliation Report (CSV)

**GET** `/api/migrate/reconciliation-csv`

Returns a CSV file with comparison data.

### 6. Rollback Migration

**POST** `/api/migrate/rollback/:migrationId`

Request Body:

```json
{
  "reason": "Data inconsistency detected"
}
```

Response:

```json
{
  "success": true,
  "message": "Migration rolled back successfully",
  "data": {
    "migrationId": "migration_xxxxx",
    "deletedProducts": 70,
    "deletedExpenses": 73,
    "rollbackInfo": {
      "rollbackedAt": "2024-04-27T14:25:00.000Z",
      "rollbackReason": "Data inconsistency detected",
      "deletedProductIds": [...],
      "deletedExpenseIds": [...]
    }
  }
}
```

### 7. Get Migration History

**GET** `/api/migrate/history?limit=20&status=completed`

Response:

```json
{
  "success": true,
  "data": [
    {
      "migrationId": "migration_xxxxx",
      "status": "completed",
      "dryRun": false,
      "totalRowsRead": 145,
      "totalRowsSucceeded": 143,
      "totalRowsFailed": 2,
      "insertedProductCount": 70,
      "insertedExpenseCount": 73,
      "createdAt": "2024-04-27T14:20:00.000Z",
      "completedAt": "2024-04-27T14:22:00.000Z"
    }
  ]
}
```

## Migration Workflow

### Step 1: Dry Run (Recommended)

```bash
# Test migration without writing to database
POST /api/migrate/google-sheets
Body: { "dryRun": true }
```

### Step 2: Full Migration

```bash
# Execute actual migration
POST /api/migrate/google-sheets
Body: { "dryRun": false }
```

### Step 3: Verify Data

```bash
# Compare Google Sheets totals with MongoDB
GET /api/migrate/verify
```

### Step 4: Review & Rollback (if needed)

```bash
# If mismatches, rollback and fix source data
POST /api/migrate/rollback/:migrationId
Body: { "reason": "Found X discrepancies" }
```

## Key Features

✅ **Zero Data Loss**

- Idempotent upserts using SKU + date keys
- Transaction-aware database operations
- Resumable migrations

✅ **Batch Processing**

- 50 rows per batch (configurable)
- Automatic delay between batches
- Request throttling to prevent API limits

✅ **Error Handling**

- Failed rows logged with specific error messages
- Continues processing on individual row failures
- Batch-level error recovery

✅ **Verification & Reconciliation**

- Automatic data comparison between sources
- CSV export for audit trail
- Tolerance-based matching (configurable)

✅ **Rollback Capability**

- Complete undo of migration by migration ID
- Preserved record IDs for tracking
- Rollback reason logging

## Troubleshooting

### "Column not found" Error

**Cause:** Column names in `.env` don't match Google Sheets headers
**Fix:** Update `.env` with exact column names from your sheet

### "Invalid expense category" Error

**Cause:** Expense category in sheet not in predefined list
**Fix:** Use only: Salaries & Wages, Logistics & Shipping, Marketing Tools, Software & Subscriptions, Office Rent, Utilities, Travel, Miscellaneous

### Verification Failed: Revenue Mismatch

**Cause:** Floating-point precision difference
**Fix:** Adjust `VERIFY_REVENUE_TOLERANCE` in `.env` (default: 0.01 = $0.01)

### API Key Rate Limit Exceeded

**Cause:** Migration processing too fast
**Fix:** Increase `MIGRATION_REQUEST_DELAY` in `.env` (default: 100ms)

## Security Notes

- API Key should be kept secret in `.env` (never commit)
- Use OAuth instead of API Key for sensitive production environments
- Verify Google Sheets is not public before using sensitive data
- MongoDB credentials should use dedicated migration user with limited permissions
- All failed rows and errors are logged to MigrationLog collection

## Database Models

### MigrationLog

Tracks all migration operations with:

- Migration status (pending, in-progress, completed, failed, rolled-back)
- Row-level error tracking
- Inserted document IDs for rollback
- Verification results
- Timing information

### Product

Updated with data from Google Sheets

### Expense

Updated with data from Google Sheets

## Performance Metrics

- **Batch Size:** 50 rows (default)
- **Average Speed:** ~5-10 rows/second
- **70 Products + 75 Expenses:** ~25-30 seconds
- **Verification Time:** ~2-5 seconds

## Support & Debugging

Enable detailed logging by checking server console output and `MigrationLog` collection:

```javascript
// Query failed migrations
db.migrationlogs.find({ status: "failed" });

// View failed rows from specific migration
db.migrationlogs.findOne({ migrationId: "migration_xxxxx" }).failedRows;
```

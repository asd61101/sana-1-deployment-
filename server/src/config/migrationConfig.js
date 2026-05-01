// Google Sheets column mapping and configuration
// All values can be overridden via environment variables

export const MIGRATION_CONFIG = {
  // Google Sheets configuration
  googleSheets: {
    spreadsheetId: process.env.GOOGLE_SHEETS_SPREADSHEET_ID || "",
    apiKey: process.env.GOOGLE_SHEETS_API_KEY || "",
  },

  // Sheet names
  sheetNames: {
    products: process.env.SHEET_PRODUCTS || "Products",
    accounting: process.env.SHEET_ACCOUNTING || "Accounting",
    expenses: process.env.SHEET_EXPENSES || "Expenses",
    stock: process.env.SHEET_STOCK || "Stock",
  },

  // Product sheet column mapping
  productColumns: {
    productName: process.env.PRODUCT_COL_NAME || "Product Name",
    country: process.env.PRODUCT_COL_COUNTRY || "Country",
    status: process.env.PRODUCT_COL_STATUS || "Status",
    sellingPrice: process.env.PRODUCT_COL_SELLING_PRICE || "Selling Price",
    costPerUnit: process.env.PRODUCT_COL_COST || "Cost Per Unit",
    totalLeads: process.env.PRODUCT_COL_LEADS || "Total Leads",
    totalOrders: process.env.PRODUCT_COL_ORDERS || "Total Orders",
    totalDeliveredUnits: process.env.PRODUCT_COL_DELIVERED || "Delivered Units",
    totalConfirms: process.env.PRODUCT_COL_CONFIRMS || "Total Confirms",
    totalAdSpend: process.env.PRODUCT_COL_AD_SPEND || "Total Ad Spend",
    adSpendTikTok: process.env.PRODUCT_COL_AD_SPEND_TIKTOK || "TikTok Ad Spend",
    adSpendFacebook:
      process.env.PRODUCT_COL_AD_SPEND_FACEBOOK || "Facebook Ad Spend",
    adSpendGoogle: process.env.PRODUCT_COL_AD_SPEND_GOOGLE || "Google Ad Spend",
    totalRemittance:
      process.env.PRODUCT_COL_TOTAL_REMITTANCE || "Total Remittance",
    initialStock: process.env.PRODUCT_COL_STOCK || "Initial Stock",
    sku: process.env.PRODUCT_COL_SKU || "SKU",
  },

  // Accounting sheet column mapping
  accountingColumns: {
    date: process.env.ACCOUNTING_COL_DATE || "Date",
    accountName: process.env.ACCOUNTING_COL_NAME || "Account Name",
    category: process.env.ACCOUNTING_COL_CATEGORY || "Category",
    description: process.env.ACCOUNTING_COL_DESCRIPTION || "Description",
    debit: process.env.ACCOUNTING_COL_DEBIT || "Debit",
    credit: process.env.ACCOUNTING_COL_CREDIT || "Credit",
    amount: process.env.ACCOUNTING_COL_AMOUNT || "Amount",
    reference: process.env.ACCOUNTING_COL_REFERENCE || "Reference",
  },

  // Expense sheet column mapping
  expenseColumns: {
    date: process.env.EXPENSE_COL_DATE || "Date",
    category: process.env.EXPENSE_COL_CATEGORY || "Category",
    amount: process.env.EXPENSE_COL_AMOUNT || "Amount",
    notes: process.env.EXPENSE_COL_NOTES || "Notes",
  },

  // Stock sheet column mapping
  stockColumns: {
    sku: process.env.STOCK_COL_SKU || "SKU",
    productName: process.env.STOCK_COL_NAME || "Product Name",
    remainingStock: process.env.STOCK_COL_REMAINING || "Remaining Stock",
    stockInTransit: process.env.STOCK_COL_IN_TRANSIT || "Stock In Transit",
    lowStockThreshold:
      process.env.STOCK_COL_LOW_THRESHOLD || "Low Stock Threshold",
  },

  // Batch processing
  batchSize: parseInt(process.env.MIGRATION_BATCH_SIZE || "50", 10),
  requestDelayMs: parseInt(process.env.MIGRATION_REQUEST_DELAY || "100", 10),

  // Verification thresholds
  verificationThresholds: {
    revenueTolerance: parseFloat(
      process.env.VERIFY_REVENUE_TOLERANCE || "0.01",
    ), // Allow 1 cent difference
    amountTolerance: parseFloat(
      process.env.VERIFY_AMOUNT_TOLERANCE || "0.01",
    ),
    countTolerance: parseInt(process.env.VERIFY_COUNT_TOLERANCE || "0", 10), // Exact count match
  },

  // Expense categories (from backend)
  expenseCategories: [
    "Accounting",
    "Salaries & Wages",
    "Logistics & Shipping",
    "Marketing Tools",
    "Software & Subscriptions",
    "Office Rent",
    "Utilities",
    "Travel",
    "Miscellaneous",
  ],

  // Product statuses
  productStatuses: ["Active", "Testing", "Paused"],
};

export const validateConfig = () => {
  const errors = [];

  if (!MIGRATION_CONFIG.googleSheets.spreadsheetId) {
    errors.push("GOOGLE_SHEETS_SPREADSHEET_ID is not configured");
  }

  if (!MIGRATION_CONFIG.googleSheets.apiKey) {
    errors.push("GOOGLE_SHEETS_API_KEY is not configured");
  }

  if (errors.length > 0) {
    throw new Error(
      `Migration configuration is incomplete:\n${errors.join("\n")}`,
    );
  }

  return true;
};

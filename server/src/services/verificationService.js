import Product from "../models/Product.js";
import Expense from "../models/Expense.js";
import {
  readProductsFromSheet,
  readExpensesFromSheet,
  readAccountingFromSheet,
  readStockFromSheet,
} from "./googleSheetsService.js";
import { MIGRATION_CONFIG } from "../config/migrationConfig.js";

/**
 * Calculate totals from Google Sheets data
 */
export const calculateSheetTotals = async () => {
  const products = await readProductsFromSheet();
  const expenses = await readExpensesFromSheet();
  const accountingRows = await readAccountingFromSheet();
  const stockRows = await readStockFromSheet();

  const productTotals = products.reduce(
    (acc, p) => {
      acc.totalRevenue +=
        (parseFloat(p.sellingPrice) || 0) *
        (parseFloat(p.totalDeliveredUnits) || 0);
      acc.totalAdSpend += parseFloat(p.totalAdSpend) || 0;
      acc.totalStock += parseFloat(p.initialStock) || 0;
      acc.totalRemittance += parseFloat(p.totalRemittance) || 0;
      return acc;
    },
    { totalRevenue: 0, totalAdSpend: 0, totalStock: 0, totalRemittance: 0 },
  );

  const stockRemainingTotalFromSheet = stockRows.reduce(
    (sum, row) => sum + (parseFloat(row.remainingStock) || 0),
    0,
  );

  const expenseTotals = {
    totalExpenses: expenses.reduce(
      (sum, e) => sum + (parseFloat(e.amount) || 0),
      0,
    ),
  };

  const accountingTotals = accountingRows.reduce(
    (acc, row) => {
      acc.totalDebits += Number(row.debit) || 0;
      acc.totalCredits += Number(row.credit) || 0;
      acc.netAmount += Number(row.netAmount) || 0;
      acc.totalTransactions += 1;
      const accountKey = String(
        row.accountName || row.category || row.description || "",
      ).trim();
      if (accountKey) {
        acc.uniqueAccounts.add(accountKey.toLowerCase());
      }
      return acc;
    },
    {
      totalDebits: 0,
      totalCredits: 0,
      netAmount: 0,
      totalTransactions: 0,
      uniqueAccounts: new Set(),
    },
  );

  return {
    googleSheetsData: {
      totalRevenue: productTotals.totalRevenue,
      totalExpenses: expenseTotals.totalExpenses,
      totalDebits: accountingTotals.totalDebits,
      totalCredits: accountingTotals.totalCredits,
      netAmount: accountingTotals.netAmount,
      totalTransactions: accountingTotals.totalTransactions,
      totalUniqueAccounts: accountingTotals.uniqueAccounts.size,
      totalAdSpend: productTotals.totalAdSpend,
      totalProducts: products.length,
      totalExpenseRecords: expenses.length,
      totalStock:
        stockRows.length > 0
          ? stockRemainingTotalFromSheet
          : productTotals.totalStock,
      totalRemittance: productTotals.totalRemittance,
    },
  };
};

/**
 * Calculate totals from MongoDB
 */
export const calculateDatabaseTotals = async () => {
  const products = await Product.find({});
  const expenses = await Expense.find({ sourceType: { $ne: "Accounting" } });
  const accountingRows = await Expense.find({ sourceType: "Accounting" });

  const productTotals = products.reduce(
    (acc, p) => {
      acc.totalRevenue += p.sellingPrice * p.totalDeliveredUnits;
      acc.totalAdSpend += p.totalAdSpend || 0;
      acc.totalStock += p.remainingStock || 0;
      acc.totalRemittance += p.totalRemittance || 0;
      return acc;
    },
    { totalRevenue: 0, totalAdSpend: 0, totalStock: 0, totalRemittance: 0 },
  );

  const expenseTotals = {
    totalExpenses: expenses.reduce((sum, e) => sum + e.amount, 0),
  };

  const accountingTotals = accountingRows.reduce(
    (acc, row) => {
      acc.totalDebits += Number(row.debit) || 0;
      acc.totalCredits += Number(row.credit) || 0;
      acc.netAmount += Number(row.netAmount) || 0;
      acc.totalTransactions += 1;
      const accountKey = String(
        row.accountName || row.category || row.notes || "",
      ).trim();
      if (accountKey) {
        acc.uniqueAccounts.add(accountKey.toLowerCase());
      }
      return acc;
    },
    {
      totalDebits: 0,
      totalCredits: 0,
      netAmount: 0,
      totalTransactions: 0,
      uniqueAccounts: new Set(),
    },
  );

  return {
    mongoDatabaseData: {
      totalRevenue: productTotals.totalRevenue,
      totalExpenses: expenseTotals.totalExpenses,
      totalDebits: accountingTotals.totalDebits,
      totalCredits: accountingTotals.totalCredits,
      netAmount: accountingTotals.netAmount,
      totalTransactions: accountingTotals.totalTransactions,
      totalUniqueAccounts: accountingTotals.uniqueAccounts.size,
      totalAdSpend: productTotals.totalAdSpend,
      totalProducts: products.length,
      totalExpenseRecords: expenses.length,
      totalStock: productTotals.totalStock,
      totalRemittance: productTotals.totalRemittance,
    },
  };
};

/**
 * Compare sheet data with database data
 */
export const compareData = (sheetTotals, dbTotals) => {
  const sheetData = sheetTotals.googleSheetsData;
  const dbData = dbTotals.mongoDatabaseData;
  const tolerance = MIGRATION_CONFIG.verificationThresholds.revenueTolerance;
  const amountTolerance = MIGRATION_CONFIG.verificationThresholds.amountTolerance;
  const countTolerance = MIGRATION_CONFIG.verificationThresholds.countTolerance;

  const mismatches = [];

  // Check revenue
  if (Math.abs(sheetData.totalRevenue - dbData.totalRevenue) > tolerance) {
    mismatches.push(
      `Revenue mismatch: Sheet=${sheetData.totalRevenue.toFixed(2)}, DB=${dbData.totalRevenue.toFixed(2)}`,
    );
  }

  // Check expenses
  if (Math.abs(sheetData.totalExpenses - dbData.totalExpenses) > amountTolerance) {
    mismatches.push(
      `Expenses mismatch: Sheet=${sheetData.totalExpenses.toFixed(2)}, DB=${dbData.totalExpenses.toFixed(2)}`,
    );
  }

  // Check accounting debits
  if (Math.abs(sheetData.totalDebits - dbData.totalDebits) > amountTolerance) {
    mismatches.push(
      `Accounting debits mismatch: Sheet=${sheetData.totalDebits.toFixed(2)}, DB=${dbData.totalDebits.toFixed(2)}`,
    );
  }

  // Check accounting credits
  if (Math.abs(sheetData.totalCredits - dbData.totalCredits) > amountTolerance) {
    mismatches.push(
      `Accounting credits mismatch: Sheet=${sheetData.totalCredits.toFixed(2)}, DB=${dbData.totalCredits.toFixed(2)}`,
    );
  }

  // Check accounting net amount
  if (Math.abs(sheetData.netAmount - dbData.netAmount) > amountTolerance) {
    mismatches.push(
      `Accounting net amount mismatch: Sheet=${sheetData.netAmount.toFixed(2)}, DB=${dbData.netAmount.toFixed(2)}`,
    );
  }

  // Check ad spend
  if (Math.abs(sheetData.totalAdSpend - dbData.totalAdSpend) > tolerance) {
    mismatches.push(
      `Ad Spend mismatch: Sheet=${sheetData.totalAdSpend.toFixed(2)}, DB=${dbData.totalAdSpend.toFixed(2)}`,
    );
  }

  // Check stock
  if (Math.abs(sheetData.totalStock - dbData.totalStock) > countTolerance) {
    mismatches.push(
      `Stock mismatch: Sheet=${sheetData.totalStock}, DB=${dbData.totalStock}`,
    );
  }

  if (
    Math.abs(sheetData.totalRemittance - dbData.totalRemittance) > tolerance
  ) {
    mismatches.push(
      `Remittance mismatch: Sheet=${sheetData.totalRemittance.toFixed(2)}, DB=${dbData.totalRemittance.toFixed(2)}`,
    );
  }

  // Check product count
  if (
    Math.abs(sheetData.totalProducts - dbData.totalProducts) > countTolerance
  ) {
    mismatches.push(
      `Product count mismatch: Sheet=${sheetData.totalProducts}, DB=${dbData.totalProducts}`,
    );
  }

  // Check expense record count
  if (
    Math.abs(sheetData.totalExpenseRecords - dbData.totalExpenseRecords) >
    countTolerance
  ) {
    mismatches.push(
      `Expense record count mismatch: Sheet=${sheetData.totalExpenseRecords}, DB=${dbData.totalExpenseRecords}`,
    );
  }

  if (
    Math.abs(sheetData.totalTransactions - dbData.totalTransactions) >
    countTolerance
  ) {
    mismatches.push(
      `Accounting transaction count mismatch: Sheet=${sheetData.totalTransactions}, DB=${dbData.totalTransactions}`,
    );
  }

  if (
    Math.abs(sheetData.totalUniqueAccounts - dbData.totalUniqueAccounts) >
    countTolerance
  ) {
    mismatches.push(
      `Unique accounting account count mismatch: Sheet=${sheetData.totalUniqueAccounts}, DB=${dbData.totalUniqueAccounts}`,
    );
  }

  return {
    googleSheetsData: sheetData,
    mongoDatabaseData: dbData,
    matches: mismatches.length === 0,
    mismatches,
  };
};

/**
 * Generate full reconciliation report
 */
export const generateReconciliationReport = async () => {
  try {
    const sheetTotals = await calculateSheetTotals();
    const dbTotals = await calculateDatabaseTotals();
    const comparison = compareData(sheetTotals, dbTotals);

    return {
      timestamp: new Date(),
      googleSheetsData: comparison.googleSheetsData,
      mongoDatabaseData: comparison.mongoDatabaseData,
      matches: comparison.matches,
      mismatches: comparison.mismatches,
      summary: {
        revenueMatch:
          Math.abs(
            comparison.googleSheetsData.totalRevenue -
              comparison.mongoDatabaseData.totalRevenue,
          ) <= MIGRATION_CONFIG.verificationThresholds.revenueTolerance,
        expensesMatch:
          Math.abs(
            comparison.googleSheetsData.totalExpenses -
              comparison.mongoDatabaseData.totalExpenses,
          ) <= MIGRATION_CONFIG.verificationThresholds.amountTolerance,
        accountingDebitsMatch:
          Math.abs(
            comparison.googleSheetsData.totalDebits -
              comparison.mongoDatabaseData.totalDebits,
          ) <= MIGRATION_CONFIG.verificationThresholds.amountTolerance,
        accountingCreditsMatch:
          Math.abs(
            comparison.googleSheetsData.totalCredits -
              comparison.mongoDatabaseData.totalCredits,
          ) <= MIGRATION_CONFIG.verificationThresholds.amountTolerance,
        accountingNetAmountMatch:
          Math.abs(
            comparison.googleSheetsData.netAmount -
              comparison.mongoDatabaseData.netAmount,
          ) <= MIGRATION_CONFIG.verificationThresholds.amountTolerance,
        productsMatch:
          comparison.googleSheetsData.totalProducts ===
          comparison.mongoDatabaseData.totalProducts,
        expenseRecordsMatch:
          comparison.googleSheetsData.totalExpenseRecords ===
          comparison.mongoDatabaseData.totalExpenseRecords,
        accountingTransactionsMatch:
          comparison.googleSheetsData.totalTransactions ===
          comparison.mongoDatabaseData.totalTransactions,
        uniqueAccountingAccountsMatch:
          comparison.googleSheetsData.totalUniqueAccounts ===
          comparison.mongoDatabaseData.totalUniqueAccounts,
        stockMatch:
          comparison.googleSheetsData.totalStock ===
          comparison.mongoDatabaseData.totalStock,
        remittanceMatch:
          Math.abs(
            comparison.googleSheetsData.totalRemittance -
              comparison.mongoDatabaseData.totalRemittance,
          ) <= MIGRATION_CONFIG.verificationThresholds.amountTolerance,
      },
    };
  } catch (error) {
    throw new Error(
      `Failed to generate reconciliation report: ${error.message}`,
    );
  }
};

/**
 * Export reconciliation report as CSV
 */
export const exportReconciliationAsCSV = async () => {
  const report = await generateReconciliationReport();

  const csvContent = [
    "Reconciliation Report",
    `Generated: ${report.timestamp}`,
    "",
    "Google Sheets Data",
    "Total Revenue," + report.googleSheetsData.totalRevenue.toFixed(2),
    "Total Expenses," + report.googleSheetsData.totalExpenses.toFixed(2),
    "Total Debits," + report.googleSheetsData.totalDebits.toFixed(2),
    "Total Credits," + report.googleSheetsData.totalCredits.toFixed(2),
    "Net Amount," + report.googleSheetsData.netAmount.toFixed(2),
    "Total Transactions," + report.googleSheetsData.totalTransactions,
    "Unique Accounts," + report.googleSheetsData.totalUniqueAccounts,
    "Total Ad Spend," + report.googleSheetsData.totalAdSpend.toFixed(2),
    "Total Products," + report.googleSheetsData.totalProducts,
    "Total Expense Records," + report.googleSheetsData.totalExpenseRecords,
    "Total Stock," + report.googleSheetsData.totalStock,
    "Total Remittance," + report.googleSheetsData.totalRemittance.toFixed(2),
    "",
    "MongoDB Database Data",
    "Total Revenue," + report.mongoDatabaseData.totalRevenue.toFixed(2),
    "Total Expenses," + report.mongoDatabaseData.totalExpenses.toFixed(2),
    "Total Debits," + report.mongoDatabaseData.totalDebits.toFixed(2),
    "Total Credits," + report.mongoDatabaseData.totalCredits.toFixed(2),
    "Net Amount," + report.mongoDatabaseData.netAmount.toFixed(2),
    "Total Transactions," + report.mongoDatabaseData.totalTransactions,
    "Unique Accounts," + report.mongoDatabaseData.totalUniqueAccounts,
    "Total Ad Spend," + report.mongoDatabaseData.totalAdSpend.toFixed(2),
    "Total Products," + report.mongoDatabaseData.totalProducts,
    "Total Expense Records," + report.mongoDatabaseData.totalExpenseRecords,
    "Total Stock," + report.mongoDatabaseData.totalStock,
    "Total Remittance," + report.mongoDatabaseData.totalRemittance.toFixed(2),
    "",
    "Verification Results",
    "Match Status," + (report.matches ? "PASSED" : "FAILED"),
    ...report.mismatches.map((m) => "Error," + m),
  ].join("\n");

  return csvContent;
};

export default {
  calculateSheetTotals,
  calculateDatabaseTotals,
  compareData,
  generateReconciliationReport,
  exportReconciliationAsCSV,
};

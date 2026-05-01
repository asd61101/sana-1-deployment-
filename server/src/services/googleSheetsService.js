import axios from "axios";
import { MIGRATION_CONFIG } from "../config/migrationConfig.js";

const GOOGLE_SHEETS_API_URL = "https://sheets.googleapis.com/v4/spreadsheets";

/**
 * Read range from Google Sheets
 */
export const readSheetRange = async (sheetName, range = null) => {
  try {
    const { spreadsheetId, apiKey } = MIGRATION_CONFIG.googleSheets;

    const finalRange = range || `${sheetName}!A1:Z1000`;

    const response = await axios.get(
      `${GOOGLE_SHEETS_API_URL}/${spreadsheetId}/values/${finalRange}`,
      {
        params: {
          key: apiKey,
        },
      },
    );

    return response.data.values || [];
  } catch (error) {
    throw new Error(
      `Failed to read Google Sheet "${sheetName}": ${error.message}`,
    );
  }
};

/**
 * Get sheet metadata (all sheet names)
 */
export const getSheetMetadata = async () => {
  try {
    const { spreadsheetId, apiKey } = MIGRATION_CONFIG.googleSheets;

    const response = await axios.get(
      `${GOOGLE_SHEETS_API_URL}/${spreadsheetId}`,
      {
        params: {
          key: apiKey,
        },
      },
    );

    return response.data.sheets || [];
  } catch (error) {
    throw new Error(`Failed to get sheet metadata: ${error.message}`);
  }
};

/**
 * Parse sheet data to objects using header row
 */
export const parseSheetData = (rawData) => {
  if (!rawData || rawData.length < 2) {
    return [];
  }

  const headers = rawData[0].map((h) => h?.trim() || "");
  const rows = rawData.slice(1);

  return rows
    .map((row, index) => {
      const obj = {};
      headers.forEach((header, colIndex) => {
        obj[header] = row[colIndex] || null;
      });
      obj._rowNumber = index + 2; // +2 because row 1 is headers and array is 0-indexed
      return obj;
    })
    .filter((row) => {
      // Filter out completely empty rows
      return Object.values(row).some((val) => val !== null && val !== "");
    });
};

/**
 * Read and parse product data from sheets
 */
export const readProductsFromSheet = async () => {
  const sheetName = MIGRATION_CONFIG.sheetNames.products;
  const { productName, country } = MIGRATION_CONFIG.productColumns;

  const rawData = await readSheetRange(sheetName);
  const parsedData = parseSheetData(rawData);

  // Validate required fields
  const validated = parsedData
    .filter((row) => {
      const hasName = row[productName] && String(row[productName]).trim();
      const hasCountry = row[country] && String(row[country]).trim();
      return hasName && hasCountry;
    })
    .map((row) => {
      // Normalize numeric fields
      return {
        ...row,
        sellingPrice:
          parseFloat(row[MIGRATION_CONFIG.productColumns.sellingPrice]) || 0,
        costPerUnit:
          parseFloat(row[MIGRATION_CONFIG.productColumns.costPerUnit]) || 0,
        totalLeads:
          parseInt(row[MIGRATION_CONFIG.productColumns.totalLeads], 10) || 0,
        totalOrders:
          parseInt(row[MIGRATION_CONFIG.productColumns.totalOrders], 10) || 0,
        totalDeliveredUnits:
          parseInt(
            row[MIGRATION_CONFIG.productColumns.totalDeliveredUnits],
            10,
          ) || 0,
        totalConfirms:
          parseInt(row[MIGRATION_CONFIG.productColumns.totalConfirms], 10) || 0,
        totalAdSpend:
          parseFloat(row[MIGRATION_CONFIG.productColumns.totalAdSpend]) || 0,
        adSpendTikTok:
          parseFloat(row[MIGRATION_CONFIG.productColumns.adSpendTikTok]) || 0,
        adSpendFacebook:
          parseFloat(row[MIGRATION_CONFIG.productColumns.adSpendFacebook]) || 0,
        adSpendGoogle:
          parseFloat(row[MIGRATION_CONFIG.productColumns.adSpendGoogle]) || 0,
        totalRemittance:
          parseFloat(row[MIGRATION_CONFIG.productColumns.totalRemittance]) || 0,
        initialStock:
          parseInt(row[MIGRATION_CONFIG.productColumns.initialStock], 10) || 0,
      };
    });

  return validated;
};

/**
 * Read and parse expense data from sheets
 */
export const readExpensesFromSheet = async () => {
  const sheetName = MIGRATION_CONFIG.sheetNames.expenses;
  const { date, category, amount } = MIGRATION_CONFIG.expenseColumns;

  const rawData = await readSheetRange(sheetName);
  const parsedData = parseSheetData(rawData);

  // Validate required fields
  const validated = parsedData
    .filter((row) => {
      const hasDate = row[date] && String(row[date]).trim();
      const hasCategory = row[category] && String(row[category]).trim();
      const hasAmount = row[amount] !== null && row[amount] !== "";
      return hasDate && hasCategory && hasAmount;
    })
    .map((row) => {
      // Parse date (handle multiple date formats)
      let dateObj = new Date(row[date]);
      if (isNaN(dateObj.getTime())) {
        dateObj = new Date(); // fallback to today
      }

      return {
        ...row,
        date: dateObj,
        amount: parseFloat(row[amount]) || 0,
        category: String(row[category]).trim(),
        notes: String(row[MIGRATION_CONFIG.expenseColumns.notes] || "").trim(),
      };
    });

  return validated;
};

const parseFlexibleNumber = (value) => {
  if (value === null || value === undefined || value === "") {
    return 0;
  }

  const normalized = String(value).replace(/[$,\s]/g, "");
  const parsed = Number.parseFloat(normalized);
  return Number.isFinite(parsed) ? parsed : 0;
};

const parseAccountingAmount = (row, columns) => {
  const debit = parseFlexibleNumber(row[columns.debit]);
  const credit = parseFlexibleNumber(row[columns.credit]);
  const rawAmount = parseFlexibleNumber(row[columns.amount]);

  if (debit > 0 || credit > 0) {
    return {
      debit,
      credit,
      netAmount: debit - credit,
      amount: debit > 0 ? debit : credit,
      entryType: debit > 0 ? "Debit" : "Credit",
    };
  }

  return {
    debit: rawAmount > 0 ? rawAmount : 0,
    credit: rawAmount < 0 ? Math.abs(rawAmount) : 0,
    netAmount: rawAmount,
    amount: Math.abs(rawAmount),
    entryType: "Amount",
  };
};

/**
 * Read and parse accounting data from sheets
 */
export const readAccountingFromSheet = async () => {
  try {
    const sheetName = MIGRATION_CONFIG.sheetNames.accounting;
    const columns = MIGRATION_CONFIG.accountingColumns;

    const rawData = await readSheetRange(sheetName);
    const parsedData = parseSheetData(rawData);

    return parsedData
      .filter((row) => {
        const hasDate = row[columns.date] && String(row[columns.date]).trim();
        const hasAccountName =
          row[columns.accountName] && String(row[columns.accountName]).trim();
        const hasAmount =
          row[columns.amount] !== null && row[columns.amount] !== "";
        const hasDebit = row[columns.debit] !== null && row[columns.debit] !== "";
        const hasCredit =
          row[columns.credit] !== null && row[columns.credit] !== "";

        return hasDate && (hasAccountName || hasAmount || hasDebit || hasCredit);
      })
      .map((row) => {
        let dateObj = new Date(row[columns.date]);
        if (Number.isNaN(dateObj.getTime())) {
          dateObj = new Date();
        }

        const parsedAmount = parseAccountingAmount(row, columns);

        return {
          ...row,
          date: dateObj,
          accountName: String(row[columns.accountName] || "").trim(),
          category: String(row[columns.category] || "Accounting").trim() || "Accounting",
          description: String(row[columns.description] || "").trim(),
          reference: String(row[columns.reference] || "").trim(),
          ...parsedAmount,
        };
      });
  } catch (error) {
    console.warn(`Warning: Could not read accounting sheet: ${error.message}`);
    return [];
  }
};

/**
 * Read and parse stock data from sheets (if available)
 */
export const readStockFromSheet = async () => {
  try {
    const sheetName = MIGRATION_CONFIG.sheetNames.stock;
    const rawData = await readSheetRange(sheetName);
    const parsedData = parseSheetData(rawData);

    return parsedData.map((row) => ({
      ...row,
      remainingStock:
        parseInt(row[MIGRATION_CONFIG.stockColumns.remainingStock], 10) || 0,
      stockInTransit:
        parseInt(row[MIGRATION_CONFIG.stockColumns.stockInTransit], 10) || 0,
      lowStockThreshold:
        parseInt(row[MIGRATION_CONFIG.stockColumns.lowStockThreshold], 10) || 0,
    }));
  } catch (error) {
    console.warn(`Warning: Could not read stock sheet: ${error.message}`);
    return [];
  }
};

export default {
  readSheetRange,
  getSheetMetadata,
  parseSheetData,
  readProductsFromSheet,
  readExpensesFromSheet,
  readStockFromSheet,
  readAccountingFromSheet,
};

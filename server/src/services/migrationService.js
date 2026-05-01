import crypto from "crypto";
import Product from "../models/Product.js";
import Expense from "../models/Expense.js";
import MigrationLog from "../models/MigrationLog.js";

import {
  readProductsFromSheet,
  readExpensesFromSheet,
  readAccountingFromSheet,
  readStockFromSheet,
} from "./googleSheetsService.js";
import { MIGRATION_CONFIG } from "../config/migrationConfig.js";

const uuidv4 = () =>
  typeof crypto.randomUUID === "function"
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(16).slice(2)}`;

const ensureMigrationCollections = (migrationLog) => {
  if (!migrationLog.insertedIds) {
    migrationLog.insertedIds = {};
  }

  if (!Array.isArray(migrationLog.insertedIds.products)) {
    migrationLog.insertedIds.products = [];
  }

  if (!Array.isArray(migrationLog.insertedIds.expenses)) {
    migrationLog.insertedIds.expenses = [];
  }

  if (!Array.isArray(migrationLog.insertedIds.accountingRecords)) {
    migrationLog.insertedIds.accountingRecords = [];
  }

  if (!Array.isArray(migrationLog.insertedIds.stockUpdatedProducts)) {
    migrationLog.insertedIds.stockUpdatedProducts = [];
  }

  if (!Array.isArray(migrationLog.stockUpdateSnapshots)) {
    migrationLog.stockUpdateSnapshots = [];
  }

  if (typeof migrationLog.accountingRowsRead !== "number") {
    migrationLog.accountingRowsRead = 0;
  }

  if (typeof migrationLog.accountingRowsProcessed !== "number") {
    migrationLog.accountingRowsProcessed = 0;
  }

  if (typeof migrationLog.accountingRowsSucceeded !== "number") {
    migrationLog.accountingRowsSucceeded = 0;
  }

  if (typeof migrationLog.accountingRowsFailed !== "number") {
    migrationLog.accountingRowsFailed = 0;
  }
};

/**
 * Initialize a new migration
 */
export const initializeMigration = async (dryRun = false) => {
  const migrationId = `migration_${uuidv4()}`;

  const migrationLog = new MigrationLog({
    migrationId,
    dryRun,
    status: "pending",
    insertedIds: {
      products: [],
      expenses: [],
      accountingRecords: [],
      stockUpdatedProducts: [],
    },
    stockUpdateSnapshots: [],
  });

  await migrationLog.save();
  return migrationLog;
};

/**
 * Process stock data and update product stock idempotently
 */
export const migrateStock = async (migrationLog) => {
  try {
    ensureMigrationCollections(migrationLog);
    const stockRows = await readStockFromSheet();
    migrationLog.stockRowsRead = stockRows.length;

    for (const stockRow of stockRows) {
      try {
        const productName = String(
          stockRow[MIGRATION_CONFIG.stockColumns.productName] || "",
        ).trim();

        const remainingStock = parseInt(stockRow.remainingStock, 10) || 0;

        if (!productName) {
          throw new Error("Product Name is required in stock sheet row");
        }

        const existingProduct = await Product.findOne({
          productNameNormalized: productName.toLowerCase(),
        }).select("_id initialStock totalDeliveredUnits");

        if (!existingProduct) {
          throw new Error(`Product not found for stock row: ${productName}`);
        }

        const snapshotExists = migrationLog.stockUpdateSnapshots.some(
          (snapshot) =>
            String(snapshot.productId) === String(existingProduct._id),
        );

        if (!snapshotExists) {
          migrationLog.stockUpdateSnapshots.push({
            productId: existingProduct._id,
            previousInitialStock: existingProduct.initialStock,
          });
        }

        const deliveredUnits = Number(existingProduct.totalDeliveredUnits) || 0;
        const nextInitialStock = Math.max(deliveredUnits + remainingStock, 0);

        await Product.findByIdAndUpdate(
          existingProduct._id,
          { initialStock: nextInitialStock },
          { runValidators: true },
        );

        if (
          !migrationLog.insertedIds.stockUpdatedProducts.includes(
            existingProduct._id,
          )
        ) {
          migrationLog.insertedIds.stockUpdatedProducts.push(
            existingProduct._id,
          );
        }

        migrationLog.stockRowsProcessed += 1;
        migrationLog.stockRowsSucceeded += 1;
      } catch (error) {
        migrationLog.stockRowsProcessed += 1;
        migrationLog.stockRowsFailed += 1;
        migrationLog.totalRowsFailed += 1;

        migrationLog.failedRows.push({
          rowNumber: stockRow._rowNumber,
          rowData: stockRow,
          error: error.message,
        });

        console.error(
          `[Migration] Stock row ${stockRow._rowNumber} failed: ${error.message}`,
        );
      }
    }

    await migrationLog.save();
  } catch (error) {
    migrationLog.status = "failed";
    migrationLog.notes = error.message;
    await migrationLog.save();
    throw error;
  }
};

/**
 * Process products in batches with idempotent upserts
 */
export const migrateProducts = async (migrationLog, resumeFromBatch = 0) => {
  try {
    ensureMigrationCollections(migrationLog);
    const products = await readProductsFromSheet();
    migrationLog.totalRowsRead = products.length;

    const batchSize = MIGRATION_CONFIG.batchSize;
    const totalBatches = Math.ceil(products.length / batchSize);

    // Update status
    migrationLog.status = "in-progress";
    await migrationLog.save();

    for (
      let batchIndex = resumeFromBatch;
      batchIndex < totalBatches;
      batchIndex++
    ) {
      const batchStart = batchIndex * batchSize;
      const batchEnd = Math.min((batchIndex + 1) * batchSize, products.length);
      const batchProducts = products.slice(batchStart, batchEnd);

      for (const productRow of batchProducts) {
        try {
          const productData = {
            productName: String(
              productRow[MIGRATION_CONFIG.productColumns.productName] || "",
            ).trim(),
            country: String(
              productRow[MIGRATION_CONFIG.productColumns.country] || "",
            ).trim(),
            status:
              productRow[MIGRATION_CONFIG.productColumns.status] || "Active",
            sellingPrice: parseFloat(productRow.sellingPrice) || 0,
            costPerUnit: parseFloat(productRow.costPerUnit) || 0,
            totalLeads: productRow.totalLeads || 0,
            totalOrders: productRow.totalOrders || 0,
            totalDeliveredUnits: productRow.totalDeliveredUnits || 0,
            totalConfirms: productRow.totalConfirms || 0,
            totalAdSpend: productRow.totalAdSpend || 0,
            adSpendTikTok: productRow.adSpendTikTok || 0,
            adSpendFacebook: productRow.adSpendFacebook || 0,
            adSpendGoogle: productRow.adSpendGoogle || 0,
            totalRemittance: productRow.totalRemittance || 0,
            initialStock: productRow.initialStock || 0,
          };

          // Validate required fields
          if (!productData.productName || !productData.country) {
            throw new Error("Product name and country are required");
          }

          // Validate status
          if (!MIGRATION_CONFIG.productStatuses.includes(productData.status)) {
            productData.status = "Active"; // Default to Active if invalid
          }

          // Idempotent upsert using productName as unique key
          const result = await Product.findOneAndUpdate(
            { productNameNormalized: productData.productName.toLowerCase() },
            productData,
            {
              upsert: true,
              new: true,
              runValidators: true,
            },
          ).select("+productNameNormalized");

          if (!migrationLog.insertedIds.products.includes(result._id)) {
            migrationLog.insertedIds.products.push(result._id);
          }

          migrationLog.totalRowsProcessed += 1;
          migrationLog.totalRowsSucceeded += 1;
        } catch (error) {
          migrationLog.totalRowsProcessed += 1;
          migrationLog.totalRowsFailed += 1;

          migrationLog.failedRows.push({
            rowNumber: productRow._rowNumber,
            rowData: productRow,
            error: error.message,
          });

          console.error(
            `[Migration] Product row ${productRow._rowNumber} failed: ${error.message}`,
          );
        }
      }

      migrationLog.batchesCompleted = batchIndex + 1;
      await migrationLog.save();

      // Add delay between batch requests
      if (batchIndex < totalBatches - 1) {
        await new Promise((resolve) =>
          setTimeout(resolve, MIGRATION_CONFIG.requestDelayMs),
        );
      }
    }
  } catch (error) {
    migrationLog.status = "failed";
    migrationLog.notes = error.message;
    await migrationLog.save();
    throw error;
  }
};

/**
 * Process expenses in batches with idempotent upserts
 */
export const migrateExpenses = async (migrationLog, resumeFromBatch = 0) => {
  try {
    ensureMigrationCollections(migrationLog);
    const expenses = await readExpensesFromSheet();
    const initialProcessedCount = migrationLog.totalRowsProcessed;

    const batchSize = MIGRATION_CONFIG.batchSize;
    const totalBatches = Math.ceil(expenses.length / batchSize);

    for (
      let batchIndex = resumeFromBatch;
      batchIndex < totalBatches;
      batchIndex++
    ) {
      const batchStart = batchIndex * batchSize;
      const batchEnd = Math.min((batchIndex + 1) * batchSize, expenses.length);
      const batchExpenses = expenses.slice(batchStart, batchEnd);

      for (const expenseRow of batchExpenses) {
        try {
          const expenseData = {
            date: expenseRow.date,
            category: expenseRow.category,
            amount: expenseRow.amount,
            notes: expenseRow.notes || "",
          };

          // Validate category
          if (
            !MIGRATION_CONFIG.expenseCategories.includes(expenseData.category)
          ) {
            throw new Error(
              `Invalid expense category: ${expenseData.category}`,
            );
          }

          // Create or update expense (using date + category + amount as unique identifier)
          const result = await Expense.findOneAndUpdate(
            {
              date: {
                $gte: new Date(
                  expenseRow.date.getFullYear(),
                  expenseRow.date.getMonth(),
                  expenseRow.date.getDate(),
                ),
                $lt: new Date(
                  expenseRow.date.getFullYear(),
                  expenseRow.date.getMonth(),
                  expenseRow.date.getDate() + 1,
                ),
              },
              category: expenseData.category,
              amount: expenseData.amount,
            },
            expenseData,
            {
              upsert: true,
              new: true,
              runValidators: true,
            },
          );

          if (!migrationLog.insertedIds.expenses.includes(result._id)) {
            migrationLog.insertedIds.expenses.push(result._id);
          }

          migrationLog.totalRowsProcessed += 1;
          migrationLog.totalRowsSucceeded += 1;
        } catch (error) {
          migrationLog.totalRowsProcessed += 1;
          migrationLog.totalRowsFailed += 1;

          migrationLog.failedRows.push({
            rowNumber: expenseRow._rowNumber,
            rowData: expenseRow,
            error: error.message,
          });

          console.error(
            `[Migration] Expense row ${expenseRow._rowNumber} failed: ${error.message}`,
          );
        }
      }

      migrationLog.batchesCompleted = batchIndex + 1;
      await migrationLog.save();

      // Add delay between batch requests
      if (batchIndex < totalBatches - 1) {
        await new Promise((resolve) =>
          setTimeout(resolve, MIGRATION_CONFIG.requestDelayMs),
        );
      }
    }
  } catch (error) {
    migrationLog.status = "failed";
    migrationLog.notes = error.message;
    await migrationLog.save();
    throw error;
  }
};

/**
 * Process accounting data in batches with idempotent upserts
 */
export const migrateAccounting = async (migrationLog, resumeFromBatch = 0) => {
  try {
    ensureMigrationCollections(migrationLog);
    const accountingRows = await readAccountingFromSheet();
    migrationLog.accountingRowsRead = accountingRows.length;

    const batchSize = MIGRATION_CONFIG.batchSize;
    const totalBatches = Math.ceil(accountingRows.length / batchSize);

    for (
      let batchIndex = resumeFromBatch;
      batchIndex < totalBatches;
      batchIndex++
    ) {
      const batchStart = batchIndex * batchSize;
      const batchEnd = Math.min((batchIndex + 1) * batchSize, accountingRows.length);
      const batchAccountingRows = accountingRows.slice(batchStart, batchEnd);

      for (const accountingRow of batchAccountingRows) {
        try {
          const accountName = String(
            accountingRow.accountName || accountingRow.description || "Accounting Entry",
          ).trim();
          const reference = String(accountingRow.reference || "").trim();
          const description = String(accountingRow.description || "").trim();
          const debit = Number(accountingRow.debit) || 0;
          const credit = Number(accountingRow.credit) || 0;
          const netAmount = Number(accountingRow.netAmount) || 0;

          const expenseData = {
            sourceType: "Accounting",
            date: accountingRow.date,
            category: "Accounting",
            amount: Math.abs(netAmount),
            accountName,
            reference,
            debit,
            credit,
            netAmount,
            entryType: accountingRow.entryType || "Amount",
            notes: description,
          };

          const result = await Expense.findOneAndUpdate(
            {
              sourceType: "Accounting",
              date: {
                $gte: new Date(
                  accountingRow.date.getFullYear(),
                  accountingRow.date.getMonth(),
                  accountingRow.date.getDate(),
                ),
                $lt: new Date(
                  accountingRow.date.getFullYear(),
                  accountingRow.date.getMonth(),
                  accountingRow.date.getDate() + 1,
                ),
              },
              accountName,
              reference,
              netAmount,
            },
            expenseData,
            {
              upsert: true,
              new: true,
              runValidators: true,
            },
          );

          if (!migrationLog.insertedIds.accountingRecords.includes(result._id)) {
            migrationLog.insertedIds.accountingRecords.push(result._id);
          }

          migrationLog.totalRowsProcessed += 1;
          migrationLog.totalRowsSucceeded += 1;
          migrationLog.accountingRowsProcessed += 1;
          migrationLog.accountingRowsSucceeded += 1;
        } catch (error) {
          migrationLog.totalRowsProcessed += 1;
          migrationLog.totalRowsFailed += 1;
          migrationLog.accountingRowsProcessed += 1;
          migrationLog.accountingRowsFailed += 1;

          migrationLog.failedRows.push({
            rowNumber: accountingRow._rowNumber,
            rowData: accountingRow,
            error: error.message,
          });

          console.error(
            `[Migration] Accounting row ${accountingRow._rowNumber} failed: ${error.message}`,
          );
        }
      }

      migrationLog.batchesCompleted = batchIndex + 1;
      await migrationLog.save();

      if (batchIndex < totalBatches - 1) {
        await new Promise((resolve) =>
          setTimeout(resolve, MIGRATION_CONFIG.requestDelayMs),
        );
      }
    }
  } catch (error) {
    migrationLog.status = "failed";
    migrationLog.notes = error.message;
    await migrationLog.save();
    throw error;
  }
};

/**
 * Execute full migration
 */
export const executeMigration = async (dryRun = false) => {
  const migrationLog = await initializeMigration(dryRun);

  try {
    if (!dryRun) {
      console.log("[Migration] Starting product migration...");
      await migrateProducts(migrationLog);

      console.log("[Migration] Starting expense migration...");
      await migrateExpenses(migrationLog);

      console.log("[Migration] Starting accounting migration...");
      await migrateAccounting(migrationLog);

      console.log("[Migration] Starting stock migration...");
      await migrateStock(migrationLog);

      migrationLog.status = "completed";
      migrationLog.completedAt = new Date();
      await migrationLog.save();

      console.log("[Migration] Migration completed successfully");
    } else {
      // Dry-run mode: just read the data and log stats
      const products = await readProductsFromSheet();
      const expenses = await readExpensesFromSheet();
      const accountingRows = await readAccountingFromSheet();
      const stockRows = await readStockFromSheet();

      migrationLog.totalRowsRead = products.length + expenses.length + accountingRows.length;
      migrationLog.stockRowsRead = stockRows.length;
      migrationLog.accountingRowsRead = accountingRows.length;
      migrationLog.notes = `Dry run: Would import ${products.length} products, ${expenses.length} expenses, ${accountingRows.length} accounting rows, and process ${stockRows.length} stock rows`;
      migrationLog.status = "completed";
      migrationLog.completedAt = new Date();
      await migrationLog.save();

      console.log(`[Migration] ${migrationLog.notes}`);
    }

    return migrationLog;
  } catch (error) {
    migrationLog.status = "failed";
    migrationLog.notes = error.message;
    await migrationLog.save();
    throw error;
  }
};

/**
 * Resume a migration from a specific batch
 */
export const resumeMigration = async (migrationId, fromBatch = 0) => {
  const migrationLog = await MigrationLog.findOne({ migrationId });

  if (!migrationLog) {
    throw new Error(`Migration not found: ${migrationId}`);
  }

  if (migrationLog.status === "completed") {
    throw new Error("Cannot resume a completed migration");
  }

  migrationLog.resumedFromBatch = fromBatch;
  migrationLog.status = "in-progress";
  ensureMigrationCollections(migrationLog);

  try {
    await migrateProducts(migrationLog, fromBatch);
    await migrateExpenses(migrationLog, fromBatch);
    await migrateAccounting(migrationLog, fromBatch);
    await migrateStock(migrationLog);

    migrationLog.status = "completed";
    migrationLog.completedAt = new Date();
    await migrationLog.save();

    return migrationLog;
  } catch (error) {
    migrationLog.status = "failed";
    migrationLog.notes = error.message;
    await migrationLog.save();
    throw error;
  }
};

export default {
  initializeMigration,
  migrateProducts,
  migrateExpenses,
  migrateAccounting,
  migrateStock,
  executeMigration,
  resumeMigration,
};

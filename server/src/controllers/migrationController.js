import {
  executeMigration,
  resumeMigration,
} from "../services/migrationService.js";
import {
  generateReconciliationReport,
  exportReconciliationAsCSV,
} from "../services/verificationService.js";
import {
  rollbackMigration,
  getRollbackStatus,
} from "../services/rollbackService.js";
import MigrationLog from "../models/MigrationLog.js";

/**
 * POST /api/migrate/google-sheets
 * Start a new Google Sheets migration
 */
export const startMigration = async (req, res) => {
  try {
    const { dryRun = false } = req.body;

    console.log(`[Migration] Starting new migration with dryRun=${dryRun}`);

    const migrationLog = await executeMigration(dryRun);

    return res.status(200).json({
      success: true,
      message: dryRun
        ? "Dry-run migration completed"
        : "Migration started successfully",
      data: {
        migrationId: migrationLog.migrationId,
        status: migrationLog.status,
        dryRun: migrationLog.dryRun,
        totalRowsRead: migrationLog.totalRowsRead,
        totalRowsProcessed: migrationLog.totalRowsProcessed,
        totalRowsSucceeded: migrationLog.totalRowsSucceeded,
        totalRowsFailed: migrationLog.totalRowsFailed,
        batchesCompleted: migrationLog.batchesCompleted,
        failedRows: migrationLog.failedRows,
        notes: migrationLog.notes,
        insertedProductCount: migrationLog.insertedIds?.products?.length || 0,
        insertedExpenseCount: migrationLog.insertedIds?.expenses?.length || 0,
        insertedAccountingCount:
          migrationLog.insertedIds?.accountingRecords?.length || 0,
        stockRowsRead: migrationLog.stockRowsRead,
        stockRowsProcessed: migrationLog.stockRowsProcessed,
        stockRowsSucceeded: migrationLog.stockRowsSucceeded,
        stockRowsFailed: migrationLog.stockRowsFailed,
        accountingRowsRead: migrationLog.accountingRowsRead,
        accountingRowsProcessed: migrationLog.accountingRowsProcessed,
        accountingRowsSucceeded: migrationLog.accountingRowsSucceeded,
        accountingRowsFailed: migrationLog.accountingRowsFailed,
        stockUpdatedProductCount:
          migrationLog.insertedIds?.stockUpdatedProducts?.length || 0,
      },
    });
  } catch (error) {
    console.error("[Migration] Error:", error);
    return res.status(500).json({
      success: false,
      message: `Migration failed: ${error.message}`,
      error: error.message,
    });
  }
};

/**
 * POST /api/migrate/resume/:migrationId
 * Resume a paused/failed migration
 */
export const resumeMigrationHandler = async (req, res) => {
  try {
    const { migrationId } = req.params;
    const { fromBatch = 0 } = req.body;

    console.log(
      `[Migration] Resuming migration ${migrationId} from batch ${fromBatch}`,
    );

    const migrationLog = await resumeMigration(migrationId, fromBatch);

    return res.status(200).json({
      success: true,
      message: "Migration resumed successfully",
      data: {
        migrationId: migrationLog.migrationId,
        status: migrationLog.status,
        totalRowsProcessed: migrationLog.totalRowsProcessed,
        totalRowsSucceeded: migrationLog.totalRowsSucceeded,
        totalRowsFailed: migrationLog.totalRowsFailed,
        batchesCompleted: migrationLog.batchesCompleted,
        failedRows: migrationLog.failedRows,
        insertedAccountingCount:
          migrationLog.insertedIds?.accountingRecords?.length || 0,
        accountingRowsRead: migrationLog.accountingRowsRead,
        accountingRowsProcessed: migrationLog.accountingRowsProcessed,
        accountingRowsSucceeded: migrationLog.accountingRowsSucceeded,
        accountingRowsFailed: migrationLog.accountingRowsFailed,
      },
    });
  } catch (error) {
    console.error("[Migration] Resume error:", error);
    return res.status(500).json({
      success: false,
      message: `Failed to resume migration: ${error.message}`,
      error: error.message,
    });
  }
};

/**
 * GET /api/migrate/status/:migrationId
 * Get detailed migration status
 */
export const getMigrationStatus = async (req, res) => {
  try {
    const { migrationId } = req.params;

    const migrationLog = await MigrationLog.findOne({ migrationId });

    if (!migrationLog) {
      return res.status(404).json({
        success: false,
        message: `Migration not found: ${migrationId}`,
      });
    }

    return res.status(200).json({
      success: true,
      data: {
        migrationId: migrationLog.migrationId,
        status: migrationLog.status,
        dryRun: migrationLog.dryRun,
        totalRowsRead: migrationLog.totalRowsRead,
        totalRowsProcessed: migrationLog.totalRowsProcessed,
        totalRowsSucceeded: migrationLog.totalRowsSucceeded,
        totalRowsFailed: migrationLog.totalRowsFailed,
        batchesCompleted: migrationLog.batchesCompleted,
        failedRowCount: migrationLog.failedRows.length,
        failedRows: migrationLog.failedRows.slice(0, 10), // First 10 failures
        insertedProductCount: migrationLog.insertedIds?.products?.length || 0,
        insertedExpenseCount: migrationLog.insertedIds?.expenses?.length || 0,
        insertedAccountingCount:
          migrationLog.insertedIds?.accountingRecords?.length || 0,
        stockRowsRead: migrationLog.stockRowsRead,
        stockRowsProcessed: migrationLog.stockRowsProcessed,
        stockRowsSucceeded: migrationLog.stockRowsSucceeded,
        stockRowsFailed: migrationLog.stockRowsFailed,
        accountingRowsRead: migrationLog.accountingRowsRead,
        accountingRowsProcessed: migrationLog.accountingRowsProcessed,
        accountingRowsSucceeded: migrationLog.accountingRowsSucceeded,
        accountingRowsFailed: migrationLog.accountingRowsFailed,
        stockUpdatedProductCount:
          migrationLog.insertedIds?.stockUpdatedProducts?.length || 0,
        startedAt: migrationLog.startedAt,
        completedAt: migrationLog.completedAt,
        verificationResult: migrationLog.verificationResult || null,
        rollbackInfo: migrationLog.rollbackInfo || null,
      },
    });
  } catch (error) {
    console.error("[Migration] Status error:", error);
    return res.status(500).json({
      success: false,
      message: `Failed to get migration status: ${error.message}`,
      error: error.message,
    });
  }
};

/**
 * GET /api/migrate/verify
 * Generate reconciliation report
 */
export const verifyMigration = async (req, res) => {
  try {
    console.log("[Verification] Generating reconciliation report...");

    const report = await generateReconciliationReport();

    // Save verification result to latest migration log
    const latestMigration = await MigrationLog.findOne({
      status: "completed",
    }).sort({ completedAt: -1 });

    if (latestMigration) {
      latestMigration.verificationResult = report;
      await latestMigration.save();
    }

    return res.status(200).json({
      success: report.matches,
      message: report.matches
        ? "Verification passed - data matches"
        : "Verification failed - data mismatches found",
      data: {
        timestamp: report.timestamp,
        googleSheetsData: report.googleSheetsData,
        mongoDatabaseData: report.mongoDatabaseData,
        matches: report.matches,
        mismatches: report.mismatches,
        summary: report.summary,
      },
    });
  } catch (error) {
    console.error("[Verification] Error:", error);
    return res.status(500).json({
      success: false,
      message: `Verification failed: ${error.message}`,
      error: error.message,
    });
  }
};

/**
 * GET /api/migrate/reconciliation-csv
 * Export reconciliation report as CSV
 */
export const downloadReconciliationCSV = async (req, res) => {
  try {
    const csvContent = await exportReconciliationAsCSV();

    res.header("Content-Type", "text/csv");
    res.header(
      "Content-Disposition",
      "attachment; filename=reconciliation.csv",
    );
    res.send(csvContent);
  } catch (error) {
    console.error("[Export] CSV export error:", error);
    return res.status(500).json({
      success: false,
      message: `Failed to export CSV: ${error.message}`,
      error: error.message,
    });
  }
};

/**
 * POST /api/migrate/rollback/:migrationId
 * Rollback a migration
 */
export const rollbackMigrationHandler = async (req, res) => {
  try {
    const { migrationId } = req.params;
    const { reason = "" } = req.body;

    console.log(`[Rollback] Rolling back migration ${migrationId}...`);

    const rollbackResult = await rollbackMigration(migrationId, reason);

    return res.status(200).json({
      success: true,
      message: "Migration rolled back successfully",
      data: rollbackResult,
    });
  } catch (error) {
    console.error("[Rollback] Error:", error);
    return res.status(500).json({
      success: false,
      message: `Rollback failed: ${error.message}`,
      error: error.message,
    });
  }
};

/**
 * GET /api/migrate/rollback-status/:migrationId
 * Get rollback eligibility status
 */
export const getRollbackStatusHandler = async (req, res) => {
  try {
    const { migrationId } = req.params;

    const status = await getRollbackStatus(migrationId);

    return res.status(200).json({
      success: true,
      data: status,
    });
  } catch (error) {
    console.error("[Rollback Status] Error:", error);
    return res.status(500).json({
      success: false,
      message: `Failed to get rollback status: ${error.message}`,
      error: error.message,
    });
  }
};

/**
 * GET /api/migrate/history
 * Get migration history
 */
export const getMigrationHistory = async (req, res) => {
  try {
    const { limit = 20, status = null } = req.query;

    const query = status ? { status } : {};
    const migrations = await MigrationLog.find(query)
      .sort({ createdAt: -1 })
      .limit(parseInt(limit, 10));

    return res.status(200).json({
      success: true,
      data: migrations.map((m) => ({
        migrationId: m.migrationId,
        status: m.status,
        dryRun: m.dryRun,
        totalRowsRead: m.totalRowsRead,
        totalRowsSucceeded: m.totalRowsSucceeded,
        totalRowsFailed: m.totalRowsFailed,
        insertedProductCount: m.insertedIds?.products?.length || 0,
        insertedExpenseCount: m.insertedIds?.expenses?.length || 0,
        insertedAccountingCount: m.insertedIds?.accountingRecords?.length || 0,
        stockRowsProcessed: m.stockRowsProcessed,
        stockRowsSucceeded: m.stockRowsSucceeded,
        stockRowsFailed: m.stockRowsFailed,
        accountingRowsProcessed: m.accountingRowsProcessed,
        accountingRowsSucceeded: m.accountingRowsSucceeded,
        accountingRowsFailed: m.accountingRowsFailed,
        stockUpdatedProductCount:
          m.insertedIds?.stockUpdatedProducts?.length || 0,
        createdAt: m.createdAt,
        completedAt: m.completedAt,
      })),
    });
  } catch (error) {
    console.error("[History] Error:", error);
    return res.status(500).json({
      success: false,
      message: `Failed to get migration history: ${error.message}`,
      error: error.message,
    });
  }
};

export default {
  startMigration,
  resumeMigrationHandler,
  getMigrationStatus,
  verifyMigration,
  downloadReconciliationCSV,
  rollbackMigrationHandler,
  getRollbackStatusHandler,
  getMigrationHistory,
};

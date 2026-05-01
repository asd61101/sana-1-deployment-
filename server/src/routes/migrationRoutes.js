import express from "express";
import {
  startMigration,
  resumeMigrationHandler,
  getMigrationStatus,
  verifyMigration,
  downloadReconciliationCSV,
  rollbackMigrationHandler,
  getRollbackStatusHandler,
  getMigrationHistory,
} from "../controllers/migrationController.js";

const router = express.Router();

/**
 * POST /api/migrate/google-sheets
 * Start a new Google Sheets migration with optional dry-run
 * Body: { dryRun: boolean }
 */
router.post("/google-sheets", startMigration);

/**
 * POST /api/migrate/resume/:migrationId
 * Resume a paused or failed migration from a specific batch
 * Body: { fromBatch: number }
 */
router.post("/resume/:migrationId", resumeMigrationHandler);

/**
 * GET /api/migrate/status/:migrationId
 * Get detailed status of a specific migration
 */
router.get("/status/:migrationId", getMigrationStatus);

/**
 * GET /api/migrate/history
 * Get migration history
 * Query: ?limit=20&status=completed
 */
router.get("/history", getMigrationHistory);

/**
 * GET /api/migrate/verify
 * Generate reconciliation report comparing Google Sheets with MongoDB
 */
router.get("/verify", verifyMigration);

/**
 * GET /api/migrate/reconciliation-csv
 * Download reconciliation report as CSV
 */
router.get("/reconciliation-csv", downloadReconciliationCSV);

/**
 * POST /api/migrate/rollback/:migrationId
 * Rollback a completed migration
 * Body: { reason: string }
 */
router.post("/rollback/:migrationId", rollbackMigrationHandler);

/**
 * GET /api/migrate/rollback-status/:migrationId
 * Check if a migration can be rolled back
 */
router.get("/rollback-status/:migrationId", getRollbackStatusHandler);

export default router;

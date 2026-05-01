import Product from "../models/Product.js";
import Expense from "../models/Expense.js";
import MigrationLog from "../models/MigrationLog.js";

/**
 * Rollback a completed migration by deleting inserted records
 */
export const rollbackMigration = async (migrationId, reason = "") => {
  const migrationLog = await MigrationLog.findOne({ migrationId });

  if (!migrationLog) {
    throw new Error(`Migration not found: ${migrationId}`);
  }

  if (migrationLog.status === "rolled-back") {
    throw new Error("Migration has already been rolled back");
  }

  if (
    migrationLog.status === "pending" ||
    migrationLog.status === "in-progress"
  ) {
    throw new Error(
      "Cannot rollback a pending or in-progress migration. Complete or cancel it first.",
    );
  }

  try {
    const deletedProductIds = [];
    const deletedExpenseIds = [];
    const deletedAccountingIds = [];
    let restoredStockProducts = 0;

    // Delete inserted products
    if ((migrationLog.insertedIds?.products?.length || 0) > 0) {
      const productResult = await Product.deleteMany({
        _id: { $in: migrationLog.insertedIds.products },
      });
      deletedProductIds.push(...migrationLog.insertedIds.products);
      console.log(`[Rollback] Deleted ${productResult.deletedCount} products`);
    }

    // Delete inserted expenses
    if ((migrationLog.insertedIds?.expenses?.length || 0) > 0) {
      const expenseResult = await Expense.deleteMany({
        _id: { $in: migrationLog.insertedIds.expenses },
      });
      deletedExpenseIds.push(...migrationLog.insertedIds.expenses);
      console.log(`[Rollback] Deleted ${expenseResult.deletedCount} expenses`);
    }

    if ((migrationLog.insertedIds?.accountingRecords?.length || 0) > 0) {
      const accountingResult = await Expense.deleteMany({
        _id: { $in: migrationLog.insertedIds.accountingRecords },
      });
      deletedAccountingIds.push(...migrationLog.insertedIds.accountingRecords);
      console.log(
        `[Rollback] Deleted ${accountingResult.deletedCount} accounting records`,
      );
    }

    if (migrationLog.stockUpdateSnapshots?.length > 0) {
      for (const snapshot of migrationLog.stockUpdateSnapshots) {
        await Product.findByIdAndUpdate(snapshot.productId, {
          initialStock: snapshot.previousInitialStock,
        });
      }

      restoredStockProducts = migrationLog.stockUpdateSnapshots.length;
      console.log(
        `[Rollback] Restored stock for ${restoredStockProducts} products`,
      );
    }

    // Update migration log with rollback info
    migrationLog.status = "rolled-back";
    migrationLog.rollbackInfo = {
      rollbackedAt: new Date(),
      rollbackReason: reason || "Manual rollback requested",
      deletedProductIds,
      deletedExpenseIds,
      deletedAccountingIds,
      restoredStockProducts,
    };
    await migrationLog.save();

    console.log(`[Rollback] Migration ${migrationId} rolled back successfully`);

    return {
      success: true,
      migrationId,
      deletedProducts: deletedProductIds.length,
      deletedExpenses: deletedExpenseIds.length,
      deletedAccountingRecords: deletedAccountingIds.length,
      restoredStockProducts,
      rollbackInfo: migrationLog.rollbackInfo,
    };
  } catch (error) {
    throw new Error(`Failed to rollback migration: ${error.message}`);
  }
};

/**
 * Get rollback status for a migration
 */
export const getRollbackStatus = async (migrationId) => {
  const migrationLog = await MigrationLog.findOne({ migrationId });

  if (!migrationLog) {
    throw new Error(`Migration not found: ${migrationId}`);
  }

  return {
    migrationId,
    canRollback:
      migrationLog.status === "completed" || migrationLog.status === "failed",
    currentStatus: migrationLog.status,
    insertedProductCount: migrationLog.insertedIds?.products?.length || 0,
    insertedExpenseCount: migrationLog.insertedIds?.expenses?.length || 0,
    insertedAccountingCount:
      migrationLog.insertedIds?.accountingRecords?.length || 0,
    updatedStockProductCount:
      migrationLog.insertedIds?.stockUpdatedProducts?.length || 0,
    isRolledBack: migrationLog.status === "rolled-back",
    rollbackInfo: migrationLog.rollbackInfo || null,
  };
};

export default {
  rollbackMigration,
  getRollbackStatus,
};

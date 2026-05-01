import mongoose from "mongoose";

const migrationLogSchema = new mongoose.Schema(
  {
    migrationId: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    status: {
      type: String,
      enum: ["pending", "in-progress", "completed", "failed", "rolled-back"],
      default: "pending",
    },
    dryRun: {
      type: Boolean,
      default: false,
    },
    totalRowsRead: {
      type: Number,
      default: 0,
    },
    totalRowsProcessed: {
      type: Number,
      default: 0,
    },
    totalRowsSucceeded: {
      type: Number,
      default: 0,
    },
    totalRowsFailed: {
      type: Number,
      default: 0,
    },
    batchesCompleted: {
      type: Number,
      default: 0,
    },
    failedRows: [
      {
        rowNumber: Number,
        rowData: mongoose.Schema.Types.Mixed,
        error: String,
        timestamp: {
          type: Date,
          default: Date.now,
        },
      },
    ],
    insertedIds: {
      products: [mongoose.Schema.Types.ObjectId],
      expenses: [mongoose.Schema.Types.ObjectId],
      accountingRecords: [mongoose.Schema.Types.ObjectId],
      stockUpdatedProducts: [mongoose.Schema.Types.ObjectId],
    },
    accountingRowsRead: {
      type: Number,
      default: 0,
    },
    accountingRowsProcessed: {
      type: Number,
      default: 0,
    },
    accountingRowsSucceeded: {
      type: Number,
      default: 0,
    },
    accountingRowsFailed: {
      type: Number,
      default: 0,
    },
    stockRowsRead: {
      type: Number,
      default: 0,
    },
    stockRowsProcessed: {
      type: Number,
      default: 0,
    },
    stockRowsSucceeded: {
      type: Number,
      default: 0,
    },
    stockRowsFailed: {
      type: Number,
      default: 0,
    },
    stockUpdateSnapshots: [
      {
        productId: mongoose.Schema.Types.ObjectId,
        previousInitialStock: Number,
      },
    ],
    verificationResult: {
      googleSheetsData: {
        totalRevenue: Number,
        totalExpenses: Number,
        totalDebits: Number,
        totalCredits: Number,
        netAmount: Number,
        totalTransactions: Number,
        totalUniqueAccounts: Number,
        totalProducts: Number,
        totalExpenseRecords: Number,
        totalStock: Number,
        totalRemittance: Number,
      },
      mongoDatabaseData: {
        totalRevenue: Number,
        totalExpenses: Number,
        totalDebits: Number,
        totalCredits: Number,
        netAmount: Number,
        totalTransactions: Number,
        totalUniqueAccounts: Number,
        totalProducts: Number,
        totalExpenseRecords: Number,
        totalStock: Number,
        totalRemittance: Number,
      },
      matches: Boolean,
      mismatches: [String],
    },
    rollbackInfo: {
      rollbackedAt: Date,
      rollbackReason: String,
      deletedProductIds: [mongoose.Schema.Types.ObjectId],
      deletedExpenseIds: [mongoose.Schema.Types.ObjectId],
      deletedAccountingIds: [mongoose.Schema.Types.ObjectId],
      restoredStockProducts: Number,
    },
    startedAt: {
      type: Date,
      default: Date.now,
    },
    completedAt: Date,
    resumedFromBatch: {
      type: Number,
      default: 0,
    },
    notes: String,
  },
  {
    timestamps: true,
    versionKey: false,
  },
);

migrationLogSchema.index({ migrationId: 1 });
migrationLogSchema.index({ status: 1 });
migrationLogSchema.index({ createdAt: -1 });

const MigrationLog = mongoose.model("MigrationLog", migrationLogSchema);

export default MigrationLog;

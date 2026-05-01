import React, { useState, useCallback, useEffect } from "react";
import {
  AlertCircle,
  CheckCircle,
  Clock,
  Download,
  Redo2,
  Trash2,
  Upload,
  XCircle,
  Eye,
} from "lucide-react";
import useAppTheme from "../hooks/useAppTheme";

const Migration = () => {
  const { isDark: isDarkMode } = useAppTheme();
  const [activeTab, setActiveTab] = useState("migrate");
  const [migrationState, setMigrationState] = useState({
    isLoading: false,
    isMigrating: false,
    dryRun: false,
    currentMigration: null,
    migrations: [],
    verificationResult: null,
  });

  const readJsonResponse = useCallback(async (response) => {
    const contentType = response.headers.get("content-type") || "";
    const text = await response.text();

    if (!text.trim()) {
      throw new Error("Empty response from server");
    }

    if (!contentType.includes("application/json")) {
      throw new Error(
        `Expected JSON response, received ${contentType || "unknown content type"}`,
      );
    }

    try {
      return JSON.parse(text);
    } catch (error) {
      throw new Error(`Invalid JSON response: ${error.message}`);
    }
  }, []);

  // Fetch migration history
  useEffect(() => {
    const loadMigrationHistory = async () => {
      try {
        const response = await fetch("/api/migrate/history?limit=50");
        const result = await readJsonResponse(response);
        if (result.success) {
          setMigrationState((prev) => ({ ...prev, migrations: result.data }));
        }
      } catch (error) {
        console.error("Failed to load migration history:", error);
      }
    };

    loadMigrationHistory();
  }, []);

  // Start migration
  const handleStartMigration = useCallback(async () => {
    setMigrationState((prev) => ({
      ...prev,
      isLoading: true,
      isMigrating: true,
    }));

    try {
      const response = await fetch("/api/migrate/google-sheets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ dryRun: migrationState.dryRun }),
      });

      const result = await readJsonResponse(response);

      if (result.success) {
        setMigrationState((prev) => ({
          ...prev,
          currentMigration: result.data,
          isMigrating: false,
        }));
      } else {
        alert(`Migration failed: ${result.message}`);
        setMigrationState((prev) => ({ ...prev, isMigrating: false }));
      }
    } catch (error) {
      alert(`Error: ${error.message}`);
      setMigrationState((prev) => ({ ...prev, isMigrating: false }));
    } finally {
      setMigrationState((prev) => ({ ...prev, isLoading: false }));
    }
  }, [migrationState.dryRun]);

  // Verify migration
  const handleVerify = useCallback(async () => {
    setMigrationState((prev) => ({ ...prev, isLoading: true }));

    try {
      const response = await fetch("/api/migrate/verify");
      const result = await readJsonResponse(response);

      setMigrationState((prev) => ({
        ...prev,
        verificationResult: result.data,
      }));

      if (!result.success) {
        alert(
          "Verification failed! Data mismatches found:\n" +
            result.data.mismatches.join("\n"),
        );
      }
    } catch (error) {
      alert(`Verification error: ${error.message}`);
    } finally {
      setMigrationState((prev) => ({ ...prev, isLoading: false }));
    }
  }, []);

  // Download reconciliation report
  const handleDownloadReport = async () => {
    try {
      const response = await fetch("/api/migrate/reconciliation-csv");
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `reconciliation-${new Date().toISOString().split("T")[0]}.csv`;
      a.click();
      window.URL.revokeObjectURL(url);
    } catch (error) {
      alert(`Download failed: ${error.message}`);
    }
  };

  // Rollback migration
  const handleRollback = useCallback(async (migrationId) => {
    if (
      !window.confirm(
        "Are you sure? This will delete all inserted records. This action cannot be undone.",
      )
    ) {
      return;
    }

    setMigrationState((prev) => ({ ...prev, isLoading: true }));

    try {
      const response = await fetch(`/api/migrate/rollback/${migrationId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          reason: "Manual rollback via UI",
        }),
      });

      const result = await readJsonResponse(response);

      if (result.success) {
        alert(
          `Successfully rolled back: Deleted ${result.data.deletedProducts} products and ${result.data.deletedExpenses} expenses`,
        );
        // Reload migration history
        const historyResponse = await fetch("/api/migrate/history?limit=50");
        const historyResult = await readJsonResponse(historyResponse);
        if (historyResult.success) {
          setMigrationState((prev) => ({
            ...prev,
            migrations: historyResult.data,
          }));
        }
      } else {
        alert(`Rollback failed: ${result.message}`);
      }
    } catch (error) {
      alert(`Rollback error: ${error.message}`);
    } finally {
      setMigrationState((prev) => ({ ...prev, isLoading: false }));
    }
  }, []);

  const bgClass = isDarkMode
    ? "bg-gray-900 text-gray-100"
    : "bg-white text-gray-900";
  const cardClass = isDarkMode
    ? "bg-gray-800 border-gray-700"
    : "bg-gray-50 border-gray-200";
  const inputClass = isDarkMode
    ? "bg-gray-700 text-gray-100 border-gray-600"
    : "bg-white text-gray-900 border-gray-300";
  const buttonClass =
    "px-4 py-2 rounded-lg font-medium transition-colors duration-200";
  const primaryButtonClass =
    "bg-blue-600 hover:bg-blue-700 text-white " + buttonClass;
  const dangerButtonClass =
    "bg-red-600 hover:bg-red-700 text-white " + buttonClass;

  return (
    <div className={`min-h-screen ${bgClass} p-8`}>
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-4xl font-bold mb-2">Data Migration</h1>
          <p className={isDarkMode ? "text-gray-400" : "text-gray-600"}>
            Import 70+ products and expenses from Google Sheets with zero data
            loss
          </p>
        </div>

        {/* Tabs */}
        <div className="flex gap-4 mb-8 border-b border-gray-300">
          {["migrate", "verify", "history"].map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`px-4 py-2 font-medium border-b-2 transition-colors ${
                activeTab === tab
                  ? "border-blue-600 text-blue-600"
                  : `border-transparent ${isDarkMode ? "text-gray-400" : "text-gray-600"}`
              }`}
            >
              {tab.charAt(0).toUpperCase() + tab.slice(1)}
            </button>
          ))}
        </div>

        {/* Migrate Tab */}
        {activeTab === "migrate" && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Control Panel */}
            <div className={`lg:col-span-1 border rounded-lg p-6 ${cardClass}`}>
              <h2 className="text-lg font-bold mb-4">Migration Control</h2>

              <div className="space-y-4">
                {/* Dry Run Toggle */}
                <div>
                  <label className="flex items-center gap-3 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={migrationState.dryRun}
                      onChange={(e) =>
                        setMigrationState((prev) => ({
                          ...prev,
                          dryRun: e.target.checked,
                        }))
                      }
                      className="w-4 h-4"
                    />
                    <span className="text-sm font-medium">Dry Run Mode</span>
                  </label>
                  <p className="text-xs mt-1 text-gray-500">
                    Preview what will be imported without writing to database
                  </p>
                </div>

                {/* Start Button */}
                <button
                  onClick={handleStartMigration}
                  disabled={
                    migrationState.isLoading || migrationState.isMigrating
                  }
                  className={`w-full ${primaryButtonClass} disabled:opacity-50 disabled:cursor-not-allowed`}
                >
                  {migrationState.isMigrating ? (
                    <>
                      <Clock className="inline mr-2 h-4 w-4 animate-spin" />
                      Migrating...
                    </>
                  ) : (
                    <>
                      <Upload className="inline mr-2 h-4 w-4" />
                      Start Migration
                    </>
                  )}
                </button>

                {/* Verify Button */}
                <button
                  onClick={handleVerify}
                  disabled={migrationState.isLoading}
                  className={`w-full ${primaryButtonClass} disabled:opacity-50 disabled:cursor-not-allowed`}
                >
                  <Eye className="inline mr-2 h-4 w-4" />
                  Verify Data
                </button>

                {/* Download CSV Button */}
                {migrationState.verificationResult && (
                  <button
                    onClick={handleDownloadReport}
                    disabled={migrationState.isLoading}
                    className={`w-full ${primaryButtonClass} disabled:opacity-50 disabled:cursor-not-allowed`}
                  >
                    <Download className="inline mr-2 h-4 w-4" />
                    Download Report
                  </button>
                )}
              </div>
            </div>

            {/* Current Migration Status */}
            <div
              className={`lg:col-span-2 border rounded-lg p-6 ${cardClass}`}
            >
              <h2 className="text-lg font-bold mb-4">Current Status</h2>

              {migrationState.currentMigration ? (
                <div className="space-y-4">
                  {/* Status Badge */}
                  <div className="flex items-center gap-2">
                    {migrationState.currentMigration.status === "completed" ? (
                      <CheckCircle className="h-5 w-5 text-green-500" />
                    ) : migrationState.currentMigration.status === "failed" ? (
                      <XCircle className="h-5 w-5 text-red-500" />
                    ) : (
                      <Clock className="h-5 w-5 text-yellow-500 animate-spin" />
                    )}
                    <span className="font-medium">
                      {migrationState.currentMigration.status.toUpperCase()}
                    </span>
                    {migrationState.currentMigration.dryRun && (
                      <span className="ml-2 px-2 py-1 bg-blue-100 text-blue-800 text-xs rounded">
                        DRY RUN
                      </span>
                    )}
                  </div>

                  {/* Stats Grid */}
                  <div className="grid grid-cols-2 gap-4">
                    <div className={`border rounded p-3 ${isDarkMode ? "bg-gray-700 border-gray-600" : "bg-gray-100 border-gray-300"}`}>
                      <p className="text-xs text-gray-500 mb-1">Rows Read</p>
                      <p className="text-2xl font-bold">
                        {migrationState.currentMigration.totalRowsRead}
                      </p>
                    </div>
                    <div className={`border rounded p-3 ${isDarkMode ? "bg-gray-700 border-gray-600" : "bg-gray-100 border-gray-300"}`}>
                      <p className="text-xs text-gray-500 mb-1">Processed</p>
                      <p className="text-2xl font-bold">
                        {migrationState.currentMigration.totalRowsProcessed}
                      </p>
                    </div>
                    <div className={`border rounded p-3 ${isDarkMode ? "bg-green-900 border-green-700 bg-opacity-40" : "bg-green-100 border-green-300"}`}>
                      <p className="text-xs text-green-600 mb-1">Succeeded</p>
                      <p className="text-2xl font-bold text-green-600">
                        {migrationState.currentMigration.totalRowsSucceeded}
                      </p>
                    </div>
                    <div className={`border rounded p-3 ${isDarkMode ? "bg-red-900 border-red-700 bg-opacity-40" : "bg-red-100 border-red-300"}`}>
                      <p className="text-xs text-red-600 mb-1">Failed</p>
                      <p className="text-2xl font-bold text-red-600">
                        {migrationState.currentMigration.totalRowsFailed}
                      </p>
                    </div>
                  </div>

                  {/* Inserted Counts */}
                  <div
                    className={`border rounded p-4 ${isDarkMode ? "bg-green-900 bg-opacity-20 border-green-700" : "bg-green-50 border-green-300"}`}
                  >
                    <p className={`text-sm font-medium ${isDarkMode ? "text-green-400" : "text-green-700"}`}>
                      ✓ {migrationState.currentMigration.insertedProductCount}{" "}
                      products +{" "}
                      {migrationState.currentMigration.insertedExpenseCount}{" "}
                      expenses +{" "}
                      {(migrationState.currentMigration.insertedAccountingCount ||
                        0)} accounting rows imported
                    </p>
                  </div>

                  {/* Failed Rows */}
                  {migrationState.currentMigration.failedRows.length > 0 && (
                    <div
                      className={`border rounded p-4 ${isDarkMode ? "bg-red-900 bg-opacity-20 border-red-700" : "bg-red-50 border-red-300"}`}
                    >
                      <p className={`text-sm font-medium mb-2 ${isDarkMode ? "text-red-400" : "text-red-700"}`}>
                        {migrationState.currentMigration.failedRows.length} rows
                        failed:
                      </p>
                      <ul className="text-xs space-y-1">
                        {migrationState.currentMigration.failedRows
                          .slice(0, 5)
                          .map((row, idx) => (
                            <li key={idx}>
                              Row {row.rowNumber}: {row.error}
                            </li>
                          ))}
                      </ul>
                    </div>
                  )}

                  {/* Batch Progress */}
                  <div>
                    <p className="text-sm font-medium mb-2">Batch Progress</p>
                    <div className={`w-full h-2 rounded-full ${isDarkMode ? "bg-gray-700" : "bg-gray-300"}`}>
                      <div
                        className="h-full bg-blue-600 rounded-full transition-all"
                        style={{
                          width: `${(migrationState.currentMigration.batchesCompleted / 28) * 100}%`,
                        }}
                      ></div>
                    </div>
                    <p className="text-xs mt-1 text-gray-500">
                      Batch {migrationState.currentMigration.batchesCompleted} /
                      ~28
                    </p>
                  </div>

                  {/* Migration ID */}
                  <div
                    className={`text-xs p-2 rounded ${isDarkMode ? "bg-gray-700" : "bg-gray-100"}`}
                  >
                    <p className="font-mono break-all">
                      ID: {migrationState.currentMigration.insertedProductCount}
                    </p>
                  </div>
                </div>
              ) : (
                <p className={isDarkMode ? "text-gray-400" : "text-gray-600"}>
                  No active migration. Click "Start Migration" to begin.
                </p>
              )}
            </div>
          </div>
        )}

        {/* Verify Tab */}
        {activeTab === "verify" && migrationState.verificationResult && (
          <div className={`border rounded-lg p-6 ${cardClass}`}>
            <h2 className="text-lg font-bold mb-4">Verification Report</h2>

            {/* Status Badge */}
            <div className="mb-6 flex items-center gap-2">
              {migrationState.verificationResult.matches ? (
                <CheckCircle className="h-6 w-6 text-green-500" />
              ) : (
                <AlertCircle className="h-6 w-6 text-red-500" />
              )}
              <span className="text-lg font-semibold">
                {migrationState.verificationResult.matches
                  ? "✓ All Data Matches"
                  : "✗ Data Mismatches Found"}
              </span>
            </div>

            {/* Comparison Table */}
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className={`border-b ${isDarkMode ? "border-gray-700" : "border-gray-300"}`}>
                    <th className="text-left py-3 px-4 font-bold">Metric</th>
                    <th className="text-right py-3 px-4 font-bold">Google Sheets</th>
                    <th className="text-right py-3 px-4 font-bold">MongoDB</th>
                    <th className="text-center py-3 px-4 font-bold">Match</th>
                  </tr>
                </thead>
                <tbody>
                  {[
                    {
                      label: "Total Revenue",
                      sheets: `$${migrationState.verificationResult.googleSheetsData.totalRevenue.toFixed(2)}`,
                      db: `$${migrationState.verificationResult.mongoDatabaseData.totalRevenue.toFixed(2)}`,
                      match: migrationState.verificationResult.summary.revenueMatch,
                    },
                    {
                      label: "Total Expenses",
                      sheets: `$${migrationState.verificationResult.googleSheetsData.totalExpenses.toFixed(2)}`,
                      db: `$${migrationState.verificationResult.mongoDatabaseData.totalExpenses.toFixed(2)}`,
                      match: migrationState.verificationResult.summary.expensesMatch,
                    },
                    {
                      label: "Accounting Debits",
                      sheets: `$${migrationState.verificationResult.googleSheetsData.totalDebits.toFixed(2)}`,
                      db: `$${migrationState.verificationResult.mongoDatabaseData.totalDebits.toFixed(2)}`,
                      match: migrationState.verificationResult.summary.accountingDebitsMatch,
                    },
                    {
                      label: "Accounting Credits",
                      sheets: `$${migrationState.verificationResult.googleSheetsData.totalCredits.toFixed(2)}`,
                      db: `$${migrationState.verificationResult.mongoDatabaseData.totalCredits.toFixed(2)}`,
                      match: migrationState.verificationResult.summary.accountingCreditsMatch,
                    },
                    {
                      label: "Accounting Net Amount",
                      sheets: `$${migrationState.verificationResult.googleSheetsData.netAmount.toFixed(2)}`,
                      db: `$${migrationState.verificationResult.mongoDatabaseData.netAmount.toFixed(2)}`,
                      match: migrationState.verificationResult.summary.accountingNetAmountMatch,
                    },
                    {
                      label: "Accounting Transactions",
                      sheets: migrationState.verificationResult.googleSheetsData.totalTransactions,
                      db: migrationState.verificationResult.mongoDatabaseData.totalTransactions,
                      match: migrationState.verificationResult.summary.accountingTransactionsMatch,
                    },
                    {
                      label: "Unique Accounting Accounts",
                      sheets: migrationState.verificationResult.googleSheetsData.totalUniqueAccounts,
                      db: migrationState.verificationResult.mongoDatabaseData.totalUniqueAccounts,
                      match: migrationState.verificationResult.summary.uniqueAccountingAccountsMatch,
                    },
                    {
                      label: "Products Count",
                      sheets: migrationState.verificationResult.googleSheetsData.totalProducts,
                      db: migrationState.verificationResult.mongoDatabaseData.totalProducts,
                      match: migrationState.verificationResult.summary.productsMatch,
                    },
                    {
                      label: "Expense Records",
                      sheets: migrationState.verificationResult.googleSheetsData.totalExpenseRecords,
                      db: migrationState.verificationResult.mongoDatabaseData.totalExpenseRecords,
                      match: migrationState.verificationResult.summary.expenseRecordsMatch,
                    },
                    {
                      label: "Total Stock",
                      sheets: migrationState.verificationResult.googleSheetsData.totalStock,
                      db: migrationState.verificationResult.mongoDatabaseData.totalStock,
                      match: migrationState.verificationResult.summary.stockMatch,
                    },
                  ].map((row, idx) => (
                    <tr
                      key={idx}
                      className={`border-b ${isDarkMode ? "border-gray-700" : "border-gray-300"}`}
                    >
                      <td className="py-3 px-4 font-medium">{row.label}</td>
                      <td className="text-right py-3 px-4">{row.sheets}</td>
                      <td className="text-right py-3 px-4">{row.db}</td>
                      <td className="text-center py-3 px-4">
                        {row.match ? (
                          <CheckCircle className="h-5 w-5 text-green-500 mx-auto" />
                        ) : (
                          <XCircle className="h-5 w-5 text-red-500 mx-auto" />
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mismatches */}
            {migrationState.verificationResult.mismatches.length > 0 && (
              <div
                className={`mt-6 border rounded p-4 ${isDarkMode ? "bg-red-900 bg-opacity-20 border-red-700" : "bg-red-50 border-red-300"}`}
              >
                <p className={`font-medium mb-2 ${isDarkMode ? "text-red-400" : "text-red-700"}`}>
                  Mismatches:
                </p>
                <ul className="text-sm space-y-1">
                  {migrationState.verificationResult.mismatches.map(
                    (mismatch, idx) => (
                      <li key={idx}>• {mismatch}</li>
                    ),
                  )}
                </ul>
              </div>
            )}

            {/* Download Report Button */}
            <button
              onClick={handleDownloadReport}
              className={`mt-6 ${primaryButtonClass}`}
            >
              <Download className="inline mr-2 h-4 w-4" />
              Download CSV Report
            </button>
          </div>
        )}

        {/* History Tab */}
        {activeTab === "history" && (
          <div className={`border rounded-lg p-6 ${cardClass}`}>
            <h2 className="text-lg font-bold mb-4">Migration History</h2>

            {migrationState.migrations.length > 0 ? (
              <div className="space-y-3">
                {migrationState.migrations.map((migration) => (
                  <div
                    key={migration.migrationId}
                    className={`border rounded p-4 ${isDarkMode ? "bg-gray-700 border-gray-600" : "bg-gray-100 border-gray-300"}`}
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-2">
                          {migration.status === "completed" ? (
                            <CheckCircle className="h-5 w-5 text-green-500" />
                          ) : migration.status === "failed" ? (
                            <XCircle className="h-5 w-5 text-red-500" />
                          ) : migration.status === "rolled-back" ? (
                            <Redo2 className="h-5 w-5 text-orange-500" />
                          ) : (
                            <Clock className="h-5 w-5 text-yellow-500" />
                          )}
                          <span className="font-medium text-sm">
                            {migration.status.toUpperCase()}
                          </span>
                          {migration.dryRun && (
                            <span className="ml-2 px-2 py-0.5 bg-blue-100 text-blue-800 text-xs rounded">
                              DRY RUN
                            </span>
                          )}
                        </div>
                        <p
                          className={`text-xs mb-2 ${isDarkMode ? "text-gray-400" : "text-gray-600"}`}
                        >
                          {new Date(migration.createdAt).toLocaleString()}
                        </p>
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                          <div>
                            <p className="text-gray-500">Read</p>
                            <p className="font-bold">
                              {migration.totalRowsRead}
                            </p>
                          </div>
                          <div>
                            <p className="text-gray-500">Processed</p>
                            <p className="font-bold">
                              {migration.totalRowsSucceeded}
                            </p>
                          </div>
                          <div>
                            <p className="text-gray-500">Failed</p>
                            <p className="font-bold text-red-500">
                              {migration.totalRowsFailed}
                            </p>
                          </div>
                          <div>
                            <p className="text-gray-500">Inserted</p>
                            <p className="font-bold">
                              {migration.insertedProductCount +
                                migration.insertedExpenseCount +
                                (migration.insertedAccountingCount || 0)}
                            </p>
                          </div>
                        </div>
                      </div>

                      {/* Action Buttons */}
                      {migration.status === "completed" && (
                        <button
                          onClick={() =>
                            handleRollback(migration.migrationId)
                          }
                          className={`ml-4 ${dangerButtonClass}`}
                          title="Rollback this migration"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className={isDarkMode ? "text-gray-400" : "text-gray-600"}>
                No migrations found.
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default Migration;

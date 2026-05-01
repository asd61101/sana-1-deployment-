#!/usr/bin/env node

/**
 * Migration API Test Suite
 *
 * This file provides example requests to test the migration API
 * Usage: node test-migration-api.js
 */

const BASE_URL = "http://localhost:5000/api";

// Color output for terminal
const colors = {
  reset: "\x1b[0m",
  bright: "\x1b[1m",
  green: "\x1b[32m",
  red: "\x1b[31m",
  yellow: "\x1b[33m",
  blue: "\x1b[34m",
};

function log(message, color = "reset") {
  console.log(`${colors[color]}${message}${colors.reset}`);
}

async function parseResponse(response) {
  const contentType = response.headers.get("content-type") || "";
  const text = await response.text();

  if (!text.trim()) {
    return { success: false, message: "Empty response from server" };
  }

  if (!contentType.includes("application/json")) {
    return {
      success: false,
      message: `Expected JSON but received ${contentType || "unknown content type"}`,
      raw: text.slice(0, 300),
    };
  }

  try {
    return JSON.parse(text);
  } catch (error) {
    return {
      success: false,
      message: `Invalid JSON response: ${error.message}`,
      raw: text.slice(0, 300),
    };
  }
}

async function makeRequest(method, endpoint, body = null) {
  try {
    log(`\n→ ${method} ${endpoint}`, "blue");

    const options = {
      method,
      headers: {
        "Content-Type": "application/json",
      },
    };

    if (body) {
      options.body = JSON.stringify(body);
      log(`Request Body: ${JSON.stringify(body, null, 2)}`, "yellow");
    }

    const response = await fetch(`${BASE_URL}${endpoint}`, options);
    const data = await parseResponse(response);

    if (response.ok || data.success) {
      log(`✓ Success (${response.status})`, "green");
      log(`Response: ${JSON.stringify(data, null, 2)}`);
      return data;
    } else {
      log(`✗ Error (${response.status})`, "red");
      log(`Response: ${JSON.stringify(data, null, 2)}`);
      return null;
    }
  } catch (error) {
    log(`✗ Request failed: ${error.message}`, "red");
    return null;
  }
}

async function runTests() {
  log("\n" + "=".repeat(60), "bright");
  log("Migration API Test Suite", "bright");
  log("=".repeat(60) + "\n", "bright");

  // Test 1: Dry Run Migration
  log("\n[Test 1] Starting Dry-Run Migration", "bright");
  const dryRunResult = await makeRequest("POST", "/migrate/google-sheets", {
    dryRun: true,
  });

  if (!dryRunResult || !dryRunResult.data) {
    log("❌ Dry run failed, terminating tests", "red");
    return;
  }

  const dryMigrationId = dryRunResult.data.insertedProductCount
    ? "test_dry_run"
    : null;
  log(`Dry run would import ${dryRunResult.data.totalRowsRead} rows`, "green");

  // Test 2: Get Migration History
  log("\n[Test 2] Fetching Migration History", "bright");
  await makeRequest("GET", "/migrate/history?limit=10");

  // Test 3: Verify Data (Dry Run Check)
  log("\n[Test 3] Running Verification", "bright");
  const verifyResult = await makeRequest("GET", "/migrate/verify");

  if (verifyResult && verifyResult.data) {
    if (verifyResult.data.matches) {
      log("✓ Data verification PASSED - All totals match!", "green");
    } else {
      log("✗ Data verification FAILED - Mismatches found:", "red");
      verifyResult.data.mismatches.forEach((m) => log(`  - ${m}`));
    }
  }

  // Test 4: Full Migration (if previous dry run succeeded)
  log("\n[Test 4] Starting Full Migration", "bright");
  const fullMigrationResult = await makeRequest(
    "POST",
    "/migrate/google-sheets",
    {
      dryRun: false,
    },
  );

  if (!fullMigrationResult || !fullMigrationResult.data) {
    log("❌ Full migration failed", "red");
    return;
  }

  const migrationId = fullMigrationResult.data.migrationId;
  log(`Migration ID: ${migrationId}`, "green");
  log(
    `Imported: ${fullMigrationResult.data.insertedProductCount} products + ${fullMigrationResult.data.insertedExpenseCount} expenses + ${fullMigrationResult.data.insertedAccountingCount || 0} accounting rows`,
    "green",
  );

  if (fullMigrationResult.data.totalRowsFailed > 0) {
    log(`⚠ ${fullMigrationResult.data.totalRowsFailed} rows failed`, "yellow");
    fullMigrationResult.data.failedRows.forEach((row) => {
      log(`  Row ${row.rowNumber}: ${row.error}`);
    });
  }

  // Test 5: Check Migration Status
  log("\n[Test 5] Getting Migration Status", "bright");
  await makeRequest("GET", `/migrate/status/${migrationId}`);

  // Test 6: Verify After Full Migration
  log("\n[Test 6] Verifying Data After Migration", "bright");
  const finalVerify = await makeRequest("GET", "/migrate/verify");

  if (finalVerify && finalVerify.data && finalVerify.data.matches) {
    log("✓ POST-MIGRATION VERIFICATION PASSED!", "green");
  } else {
    log("✗ POST-MIGRATION VERIFICATION FAILED", "red");
    log("Review mismatches and consider rollback", "yellow");
  }

  // Test 7: Download CSV Report
  log("\n[Test 7] Downloading CSV Report", "bright");
  try {
    const response = await fetch(`${BASE_URL}/migrate/reconciliation-csv`);
    if (response.ok) {
      const csv = await response.text();
      log("✓ CSV Report generated successfully", "green");
      console.log(csv.split("\n").slice(0, 10).join("\n"));
    }
  } catch (error) {
    log(`✗ Failed to download CSV: ${error.message}`, "red");
  }

  // Test 8: Rollback Test (OPTIONAL - uncomment to test)
  // log("\n[Test 8] Testing Rollback (OPTIONAL)", "bright");
  // const rollbackResult = await makeRequest(
  //   "POST",
  //   `/migrate/rollback/${migrationId}`,
  //   { reason: "Testing rollback functionality" }
  // );
  //
  // if (rollbackResult && rollbackResult.data) {
  //   log(
  //     `✓ Rollback successful: Deleted ${rollbackResult.data.deletedProducts} products and ${rollbackResult.data.deletedExpenses} expenses`,
  //     "green"
  //   );
  // }

  // Test 9: Check Rollback Status
  log("\n[Test 9] Checking Rollback Status", "bright");
  await makeRequest("GET", `/migrate/rollback-status/${migrationId}`);

  log("\n" + "=".repeat(60), "bright");
  log("Test Suite Complete!", "bright");
  log("=".repeat(60) + "\n", "bright");

  log("Migration ID for reference: " + migrationId, "yellow");
  log("Use this ID for status checks, verification, and rollback", "yellow");
}

// Run tests with error handling
runTests().catch((error) => {
  log(`\n❌ Test suite error: ${error.message}`, "red");
  process.exit(1);
});

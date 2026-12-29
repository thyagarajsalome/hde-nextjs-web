import { describe, it, expect } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { generateKeyPairSync, createSign } from "crypto";
import {
  checkLicenseRateLimit,
  isOversizedLicensePayload,
  maskLicenseKeyForTelemetry,
  sanitizeTelemetryField,
  verifyRsaLicenseKey,
} from "../src/utils/licenseSecurity";
import {
  computeLicenseSummary,
  computeTelemetryStats,
  computeUniqueTelemetryCounts,
  isTestTelemetryEvent,
} from "../src/utils/licenseTelemetryFilter";

describe("License API & Telemetry Security Guards", () => {
  it("enforces sliding-window IP rate limiting against brute-force/spam floods", () => {
    const store = new Map<string, number[]>();
    const start = 1_700_000_000_000;

    for (let i = 0; i < 3; i++) {
      const res = checkLicenseRateLimit("203.0.113.10", store, start + i * 1000, 3, 60_000);
      expect(res.allowed).toBe(true);
    }

    const blocked = checkLicenseRateLimit("203.0.113.10", store, start + 5000, 3, 60_000);
    expect(blocked.allowed).toBe(false);
    expect(blocked.remaining).toBe(0);
    expect(blocked.retryAfterSeconds).toBeGreaterThan(0);

    // Different IP stays unaffected
    const otherIp = checkLicenseRateLimit("198.51.100.22", store, start + 5000, 3, 60_000);
    expect(otherIp.allowed).toBe(true);

    // Original IP unlocks after window passes
    const recovered = checkLicenseRateLimit("203.0.113.10", store, start + 65_000, 3, 60_000);
    expect(recovered.allowed).toBe(true);
  });

  it("masks license keys and strips control characters before telemetry logging", () => {
    expect(maskLicenseKeyForTelemetry("HDE-PRO-2026-MLW8-TUNG")).toBe("HDE-PRO-****-TUNG");
    expect(maskLicenseKeyForTelemetry("TRIAL-14-DAYS")).toBe("TRIAL-14-DAYS");
    expect(maskLicenseKeyForTelemetry("HDE.abc.def")).toBe("HDE.RSA-TOKEN(11ch)");
    expect(sanitizeTelemetryField("  Win\n11\t64  ", "Unknown", 32)).toBe("Win 11 64");
    expect(isOversizedLicensePayload({ license_key: "A".repeat(1500) })).toBe(true);
  });

  it("rejects unsigned HDE.FAKE.* bypass keys and verifies real RSA-SHA256 signatures", async () => {
    const { privateKey, publicKey } = generateKeyPairSync("rsa", {
      modulusLength: 2048,
      publicKeyEncoding: { type: "spki", format: "pem" },
      privateKeyEncoding: { type: "pkcs8", format: "pem" },
    });

    const payloadJson = JSON.stringify({ email: "buyer@example.com", edition: "GLOBAL_PRO" });
    const payloadB64Url = Buffer.from(payloadJson, "utf8").toString("base64url");
    const signer = createSign("RSA-SHA256");
    signer.update(Buffer.from(payloadJson, "utf8"));
    const signatureB64Url = signer.sign(privateKey).toString("base64url");
    const validToken = `HDE.${payloadB64Url}.${signatureB64Url}`;

    // Real key verifies cleanly for matching buyer email
    expect(await verifyRsaLicenseKey(validToken, publicKey, "buyer@example.com")).toBe(true);
    // Rejects wrong customer email
    expect(await verifyRsaLicenseKey(validToken, publicKey, "other@example.com")).toBe(false);
    // Rejects fake/forged HDE.FAKE.* keys and missing public key env
    expect(await verifyRsaLicenseKey("HDE.FAKE.SIG", publicKey, "buyer@example.com")).toBe(false);
    expect(await verifyRsaLicenseKey(validToken, undefined, "buyer@example.com")).toBe(false);
  });

  it("identifies test/simulator telemetry events without hiding real customer activations", () => {
    const now = new Date().toISOString();
    const logs = [
      { id: "1", timestamp: now, email: "test@example.com", license_key: "HDE-PRO-****-1234", machine_id: "DEV-1", status: "FAILED" as const },
      { id: "2", timestamp: now, email: "pirate@different.com", license_key: "HDE.RSA-TOKEN(427ch)", machine_id: "DEV-1", status: "FAILED" as const },
      { id: "3", timestamp: now, email: "real.owner@gmail.com", license_key: "HDE-PRO-****-9999", machine_id: "ADMIN-SIMULATOR", status: "FAILED" as const },
      { id: "4", timestamp: now, email: "architect@studio.in", license_key: "HDE-PRO-****-A1B2", machine_id: "REAL-PC-42", status: "SUCCESS" as const },
    ];

    expect(isTestTelemetryEvent(logs[0])).toBe(true);
    expect(isTestTelemetryEvent(logs[1])).toBe(true);
    expect(isTestTelemetryEvent(logs[2])).toBe(true);
    expect(isTestTelemetryEvent(logs[3])).toBe(false);

    const realOnly = logs.filter((item) => !isTestTelemetryEvent(item));
    const stats = computeTelemetryStats(realOnly);
    expect(stats.total).toBe(1);
    expect(stats.successful).toBe(1);
    expect(stats.failed).toBe(0);
    expect(stats.recentFailures).toBe(0);
    expect(stats.uniqueMachines).toBe(1);
  });

  it("separates unique paid licenses from free trials and creator/test keys", () => {
    const now = Date.now();
    const iso = new Date(now).toISOString();
    const logs = [
      { id: "t1", timestamp: iso, email: "trial_user", license_key: "TRIAL-14-DAYS", machine_id: "PC-1", status: "SUCCESS" as const, plan: "14-Day Free Evaluation Trial" },
      { id: "t2", timestamp: iso, email: "trial_user", license_key: "TRIAL-14-DAYS", machine_id: "PC-1", status: "SUCCESS" as const, plan: "14-Day Free Evaluation Trial" },
      { id: "t3", timestamp: iso, email: "trial_user", license_key: "TRIAL-14-DAYS", machine_id: "PC-2", status: "SUCCESS" as const, plan: "14-Day Free Evaluation Trial" },
      { id: "m1", timestamp: iso, email: "owner@studio.in", license_key: "HDE-PRO-****-TUNG", machine_id: "DEV-PC", status: "SUCCESS" as const, plan: "All-Access Global Pro Edition (Creator Master)" },
      { id: "p1", timestamp: iso, email: "buyer1@firm.com", license_key: "HDE-PRO-****-8888", machine_id: "CUST-1", status: "SUCCESS" as const, plan: "All-Access Global Pro Edition" },
      { id: "p2", timestamp: iso, email: "buyer1@firm.com", license_key: "HDE-PRO-****-8888", machine_id: "CUST-1", status: "SUCCESS" as const, plan: "All-Access Global Pro Edition" },
      { id: "p3", timestamp: iso, email: "buyer2@firm.com", license_key: "HDE-PRO-****-7777", machine_id: "CUST-2", status: "SUCCESS" as const, plan: "All-Access Global Pro Edition" },
      { id: "x1", timestamp: iso, email: "test@example.com", license_key: "HDE-PRO-****-1234", machine_id: "CI-1", status: "SUCCESS" as const, plan: "All-Access Global Pro Edition" },
    ];

    const unique = computeUniqueTelemetryCounts(logs);
    expect(unique.uniqueTrialMachines).toBe(2);
    expect(unique.uniquePaidMachines).toBe(2);
    expect(unique.uniquePaidEmails).toBe(2);

    const summary = computeLicenseSummary(
      [
        { customer_email: "buyer1@firm.com", edition: "INDIA", plan_name: "Pro", status: "active", expires_at: null },
        { customer_email: "buyer1@firm.com", edition: "GLOBAL_PRO", plan_name: "Pro", status: "active", expires_at: null },
        { customer_email: "buyer2@firm.com", edition: "USA", plan_name: "Pro", status: "active", expires_at: new Date(now + 86_400_000).toISOString() },
        { customer_email: "old@firm.com", edition: "INDIA", plan_name: "Pro", status: "active", expires_at: new Date(now - 86_400_000).toISOString() },
        { customer_email: "owner@internal.com", edition: "GLOBAL_PRO", plan_name: "Master", status: "active", expires_at: null },
        { customer_email: "test@example.com", edition: "GLOBAL_PRO", plan_name: "Test", status: "active", expires_at: null },
      ],
      ["owner@internal.com"],
      now
    );

    expect(summary.totalRows).toBe(6);
    expect(summary.activePaidLicenses).toBe(3);
    expect(summary.uniquePaidCustomers).toBe(2);
    expect(summary.excludedAdminOrTest).toBe(2);
    expect(summary.expiredLicenses).toBe(1);
    expect(summary.byEdition).toEqual({ INDIA: 1, USA: 1, GLOBAL_PRO: 1 });
  });

  it("enforces server-side license provisioning and removes client-side insert/transient keys", () => {
    const verifyFnSrc = fs.readFileSync(
      path.resolve(__dirname, "../supabase/functions/verify-payment/index.ts"),
      "utf-8"
    );
    const migrationSrc = fs.readFileSync(
      path.resolve(__dirname, "../supabase/migrations/20261229_lock_down_licenses_insert.sql"),
      "utf-8"
    );
    const licenseServiceSrc = fs.readFileSync(
      path.resolve(__dirname, "../src/services/licenseService.ts"),
      "utf-8"
    );

    expect(verifyFnSrc).toContain("timingSafeEqualHex");
    expect(verifyFnSrc).toContain("crypto.getRandomValues");
    expect(verifyFnSrc).toContain(".from('licenses')");
    expect(migrationSrc).toContain('drop policy if exists "Users can claim own license"');
    expect(licenseServiceSrc).not.toContain("transient-");
    expect(licenseServiceSrc).not.toContain(".insert(");
  });
});

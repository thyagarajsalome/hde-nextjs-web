export interface TelemetryEventLike {
  id: string;
  timestamp: string;
  email: string;
  license_key: string;
  machine_id: string;
  status: 'SUCCESS' | 'FAILED';
  plan?: string;
}

export interface ComputedTelemetryStats {
  total: number;
  successful: number;
  failed: number;
  recentFailures: number;
  uniqueMachines: number;
}

export interface UniqueTelemetryCounts {
  uniqueTrialMachines: number;
  uniquePaidMachines: number;
  uniquePaidEmails: number;
}

export interface LicenseRowLike {
  customer_email?: string | null;
  edition?: string | null;
  plan_name?: string | null;
  status?: string | null;
  expires_at?: string | null;
}

export interface LicenseDbSummary {
  totalRows: number;
  activePaidLicenses: number;
  uniquePaidCustomers: number;
  excludedAdminOrTest: number;
  expiredLicenses: number;
  byEdition: {
    INDIA: number;
    USA: number;
    GLOBAL_PRO: number;
  };
}

const TEST_EMAIL_DOMAINS = ['@example.com', '@example.org', '@example.net', '@different.com'];
const TEST_MASKED_KEYS = new Set([
  'HDE-PRO-****-1234',
  'HDE-PRO-****-5678',
  'ABCD***90',
]);

/**
 * Identifies automated unit-test or admin simulator events so real customer
 * activations and failures stand out cleanly in /admin/health.
 */
export function isTestTelemetryEvent(event: TelemetryEventLike): boolean {
  const email = String(event.email || '').trim().toLowerCase();
  if (TEST_EMAIL_DOMAINS.some((domain) => email.endsWith(domain))) {
    return true;
  }

  const machineId = String(event.machine_id || '').trim().toUpperCase();
  if (machineId === 'ADMIN-SIMULATOR') {
    return true;
  }

  const maskedKey = String(event.license_key || '').trim().toUpperCase();
  if (TEST_MASKED_KEYS.has(maskedKey)) {
    return true;
  }

  return false;
}

export function isTrialTelemetryEvent(event: TelemetryEventLike): boolean {
  const key = String(event.license_key || '').trim().toUpperCase();
  const plan = String(event.plan || '').trim().toLowerCase();
  return key === 'TRIAL-14-DAYS' || plan.includes('trial');
}

export function computeTelemetryStats(logs: TelemetryEventLike[]): ComputedTelemetryStats {
  const dayAgo = Date.now() - 24 * 60 * 60 * 1000;
  const successful = logs.filter((l) => l.status === 'SUCCESS').length;
  const failed = logs.filter((l) => l.status === 'FAILED').length;
  const recentFailures = logs.filter(
    (l) => l.status === 'FAILED' && new Date(l.timestamp).getTime() > dayAgo
  ).length;
  const uniqueMachines = new Set(logs.map((l) => l.machine_id)).size;

  return {
    total: logs.length,
    successful,
    failed,
    recentFailures,
    uniqueMachines,
  };
}

export function computeUniqueTelemetryCounts(logs: TelemetryEventLike[]): UniqueTelemetryCounts {
  const trialMachines = new Set<string>();
  const paidMachines = new Set<string>();
  const paidEmails = new Set<string>();

  for (const item of logs) {
    if (isTestTelemetryEvent(item) || item.status !== 'SUCCESS') continue;

    const machineId = String(item.machine_id || '').trim();
    const email = String(item.email || '').trim().toLowerCase();
    const plan = String(item.plan || '').trim().toLowerCase();

    if (isTrialTelemetryEvent(item)) {
      if (machineId && machineId !== 'UNKNOWN') trialMachines.add(machineId);
      continue;
    }

    if (plan.includes('creator master')) continue;

    if (machineId && machineId !== 'UNKNOWN') paidMachines.add(machineId);
    if (email && email !== 'unknown' && email !== 'trial_user') paidEmails.add(email);
  }

  return {
    uniqueTrialMachines: trialMachines.size,
    uniquePaidMachines: paidMachines.size,
    uniquePaidEmails: paidEmails.size,
  };
}

export function computeLicenseSummary(
  rows: LicenseRowLike[],
  excludeEmails: string[] = [],
  nowMs: number = Date.now()
): LicenseDbSummary {
  const excludedSet = new Set(excludeEmails.map((e) => e.trim().toLowerCase()));
  const paidCustomers = new Set<string>();
  const byEdition = { INDIA: 0, USA: 0, GLOBAL_PRO: 0 };
  let activePaidLicenses = 0;
  let excludedAdminOrTest = 0;
  let expiredLicenses = 0;

  for (const row of rows) {
    const email = String(row.customer_email || '').trim().toLowerCase();
    const isTestEmail = TEST_EMAIL_DOMAINS.some((domain) => email.endsWith(domain));
    const isExcludedEmail = isTestEmail || excludedSet.has(email);

    const isExpired =
      row.status === 'expired' ||
      Boolean(row.expires_at && new Date(row.expires_at).getTime() < nowMs);

    if (isExpired) {
      expiredLicenses += 1;
      continue;
    }

    if (row.status !== 'active') continue;

    if (isExcludedEmail) {
      excludedAdminOrTest += 1;
      continue;
    }

    activePaidLicenses += 1;
    if (email) paidCustomers.add(email);

    const edition = String(row.edition || '').toUpperCase();
    if (edition === 'INDIA') byEdition.INDIA += 1;
    else if (edition === 'USA') byEdition.USA += 1;
    else byEdition.GLOBAL_PRO += 1;
  }

  return {
    totalRows: rows.length,
    activePaidLicenses,
    uniquePaidCustomers: paidCustomers.size,
    excludedAdminOrTest,
    expiredLicenses,
    byEdition,
  };
}

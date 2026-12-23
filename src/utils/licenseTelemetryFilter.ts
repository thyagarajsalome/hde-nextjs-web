export interface TelemetryEventLike {
  id: string;
  timestamp: string;
  email: string;
  license_key: string;
  machine_id: string;
  status: 'SUCCESS' | 'FAILED';
}

export interface ComputedTelemetryStats {
  total: number;
  successful: number;
  failed: number;
  recentFailures: number;
  uniqueMachines: number;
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

export const LICENSE_RATE_LIMIT_MAX = 20;
export const LICENSE_RATE_LIMIT_WINDOW_MS = 10 * 60 * 1000; // 10 minutes
const MAX_TRACKED_IPS = 2000;

export function checkLicenseRateLimit(
  ip: string,
  store: Map<string, number[]> = defaultRateLimitStore,
  now: number = Date.now(),
  maxRequests: number = LICENSE_RATE_LIMIT_MAX,
  windowMs: number = LICENSE_RATE_LIMIT_WINDOW_MS
): { allowed: boolean; remaining: number; retryAfterSeconds: number } {
  const key = (ip || 'unknown').slice(0, 80);

  if (store.size > MAX_TRACKED_IPS) {
    for (const [k, timestamps] of store.entries()) {
      const fresh = timestamps.filter((t) => now - t < windowMs);
      if (fresh.length === 0) store.delete(k);
    }
  }

  const recent = (store.get(key) || []).filter((t) => now - t < windowMs);

  if (recent.length >= maxRequests) {
    const oldest = recent[0];
    const retryAfterSeconds = Math.max(1, Math.ceil((windowMs - (now - oldest)) / 1000));
    store.set(key, recent);
    return { allowed: false, remaining: 0, retryAfterSeconds };
  }

  recent.push(now);
  store.set(key, recent);
  return {
    allowed: true,
    remaining: Math.max(0, maxRequests - recent.length),
    retryAfterSeconds: 0,
  };
}

const defaultRateLimitStore = new Map<string, number[]>();

export function sanitizeTelemetryField(
  val: unknown,
  fallback: string,
  maxLen: number = 120
): string {
  if (typeof val !== 'string') return fallback;
  const cleaned = val.replace(/[\r\n\t]+/g, ' ').trim();
  return cleaned ? cleaned.slice(0, maxLen) : fallback;
}

export function maskLicenseKeyForTelemetry(key: string): string {
  const trimmed = (key || '').trim();
  if (!trimmed) return 'NONE';
  if (trimmed.toUpperCase() === 'TRIAL-14-DAYS') return 'TRIAL-14-DAYS';
  if (trimmed.startsWith('HDE.')) {
    return `HDE.RSA-TOKEN(${trimmed.length}ch)`;
  }
  const parts = trimmed.split('-');
  if (parts.length >= 4) {
    return `${parts[0]}-${parts[1]}-****-${parts[parts.length - 1]}`;
  }
  if (trimmed.length <= 6) return '***';
  return `${trimmed.slice(0, 4)}***${trimmed.slice(-2)}`;
}

export function isOversizedLicensePayload(input: {
  email?: unknown;
  license_key?: unknown;
  machine_id?: unknown;
}): boolean {
  if (typeof input.email === 'string' && input.email.length > 256) return true;
  if (typeof input.machine_id === 'string' && input.machine_id.length > 128) return true;
  if (typeof input.license_key === 'string' && input.license_key.length > 1024) return true;
  return false;
}

function base64UrlToUint8Array(input: string): Uint8Array | null {
  try {
    const normalized = input.replace(/-/g, '+').replace(/_/g, '/');
    const pad = normalized.length % 4 === 0 ? '' : '='.repeat(4 - (normalized.length % 4));
    const bin = atob(normalized + pad);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) {
      bytes[i] = bin.charCodeAt(i);
    }
    return bytes;
  } catch {
    return null;
  }
}

function pemToArrayBuffer(pem: string): ArrayBuffer | null {
  const clean = pem
    .replace(/-----BEGIN PUBLIC KEY-----/g, '')
    .replace(/-----END PUBLIC KEY-----/g, '')
    .replace(/\s+/g, '');
  const bytes = base64UrlToUint8Array(clean);
  if (!bytes) return null;
  return bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer;
}

/**
 * Cryptographically verifies an HDE.<base64Payload>.<base64Signature> key using RSASSA-PKCS1-v1_5 SHA-256.
 * Rejects unsigned tokens, placeholder "FAKE" tokens, or keys when no public key secret is configured.
 */
export async function verifyRsaLicenseKey(
  rawKey: string,
  publicKeyPem: string | undefined,
  expectedEmail: string
): Promise<boolean> {
  if (!publicKeyPem || !rawKey || !expectedEmail) return false;
  if (rawKey.toUpperCase().includes('FAKE')) return false;

  const parts = rawKey.trim().split('.');
  if (parts.length !== 3 || parts[0] !== 'HDE') return false;

  const payloadBytes = base64UrlToUint8Array(parts[1]);
  const sigBytes = base64UrlToUint8Array(parts[2]);
  const spkiBuffer = pemToArrayBuffer(publicKeyPem);
  if (!payloadBytes || !sigBytes || !spkiBuffer) return false;

  const subtle = globalThis.crypto?.subtle;
  if (!subtle) return false;

  try {
    const key = await subtle.importKey(
      'spki',
      spkiBuffer,
      { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
      false,
      ['verify']
    );

    const payloadBuffer = payloadBytes.buffer.slice(
      payloadBytes.byteOffset,
      payloadBytes.byteOffset + payloadBytes.byteLength
    ) as ArrayBuffer;
    const sigBuffer = sigBytes.buffer.slice(
      sigBytes.byteOffset,
      sigBytes.byteOffset + sigBytes.byteLength
    ) as ArrayBuffer;

    const validSig = await subtle.verify('RSASSA-PKCS1-v1_5', key, sigBuffer, payloadBuffer);
    if (!validSig) return false;

    // Bind payload email to submitted customer email when payload includes it
    const payloadText = new TextDecoder().decode(payloadBytes).toLowerCase();
    return payloadText.includes(expectedEmail.trim().toLowerCase());
  } catch {
    return false;
  }
}

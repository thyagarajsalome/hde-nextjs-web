// Dedicated PostHog log exporter. Only lines emitted through `logToPostHog`
// are sent to PostHog Logs; the app's existing console/other logging is untouched.
import { BatchLogRecordProcessor, LoggerProvider } from '@opentelemetry/sdk-logs';
import { OTLPLogExporter } from '@opentelemetry/exporter-logs-otlp-http';
import { SeverityNumber, type Logger } from '@opentelemetry/api-logs';
import { resourceFromAttributes } from '@opentelemetry/resources';
import { after } from 'next/server';

const token = process.env.NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN;
const host = process.env.NEXT_PUBLIC_POSTHOG_HOST;

let loggerProvider: LoggerProvider | null = null;
let logger: Logger | null = null;

if (token && host) {
  try {
    loggerProvider = new LoggerProvider({
      resource: resourceFromAttributes({ 'service.name': 'hde-nextjs-web' }),
      processors: [
        new BatchLogRecordProcessor({
          exporter: new OTLPLogExporter({
            url: `${host.replace(/\/$/, '')}/i/v1/logs`,
            headers: {
              Authorization: `Bearer ${token}`,
              'Content-Type': 'application/json',
            },
          }),
        }),
      ],
    });
    // Take the logger from our own provider, not the global `logs` API.
    logger = loggerProvider.getLogger('hde-nextjs-web');
  } catch (err) {
    console.warn('PostHog log exporter could not be initialised:', err);
  }
} else if (process.env.NODE_ENV !== 'production') {
  const missing = [
    !token && 'NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN',
    !host && 'NEXT_PUBLIC_POSTHOG_HOST',
  ].filter(Boolean);
  for (const name of missing) {
    console.warn(
      `${name} variable required by PostHog is missing or un-configured, this causes events to be silently missed. This error stops appearing once ${name} is configured`
    );
  }
}

type LogLevel = 'info' | 'warn' | 'error';

const SEVERITY: Record<LogLevel, SeverityNumber> = {
  info: SeverityNumber.INFO,
  warn: SeverityNumber.WARN,
  error: SeverityNumber.ERROR,
};

/**
 * Emit a structured log line to PostHog Logs. Never throws and never waits on
 * delivery: the flush is scheduled after the response is sent. Do not pass
 * secrets, request bodies or user data in `attributes`.
 */
export function logToPostHog(
  level: LogLevel,
  body: string,
  attributes: Record<string, string | number | boolean> = {}
): void {
  if (!logger || !loggerProvider) return;
  try {
    logger.emit({
      body,
      severityNumber: SEVERITY[level],
      severityText: level.toUpperCase(),
      attributes,
    });
    const provider = loggerProvider;
    after(async () => {
      try {
        await provider.forceFlush();
      } catch {
        // Log delivery must never affect the app.
      }
    });
  } catch {
    // Logging must never break a request.
  }
}

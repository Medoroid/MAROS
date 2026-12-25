/**
 * Unified logger for MAROS.
 *
 * - One structured line per event with a stable `code`.
 * - Redacts tokens, passwords, cookies and credentials.
 * - Never logs raw stack traces to callers / clients.
 */

export type LogLevel = "debug" | "info" | "warn" | "error";

export interface LogContext {
  code?: string;
  [key: string]: unknown;
}

const SENSITIVE_KEY = /(token|secret|password|authorization|cookie|credential)/i;

function sanitize(value: unknown, depth = 0): unknown {
  if (value === null || value === undefined) return value;
  if (depth > 2) return "[truncated]";
  if (typeof value === "string") {
    return value.length > 200 ? `${value.slice(0, 200)}…` : value;
  }
  if (typeof value === "number" || typeof value === "boolean") return value;
  if (value instanceof Error) {
    return { name: value.name, message: value.message };
  }
  if (Array.isArray(value)) {
    return value.slice(0, 10).map((item) => sanitize(item, depth + 1));
  }
  if (typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [key, item] of Object.entries(value as Record<string, unknown>)) {
      out[key] = SENSITIVE_KEY.test(key) ? "[redacted]" : sanitize(item, depth + 1);
    }
    return out;
  }
  return String(value);
}

function emit(level: LogLevel, message: string, context?: LogContext): void {
  const payload = context ? sanitize(context) : undefined;
  const prefix = `[maros:${level}]`;
  const fn =
    level === "debug"
      ? console.debug
      : level === "info"
        ? console.info
        : level === "warn"
          ? console.warn
          : console.error;
  if (payload === undefined) fn(prefix, message);
  else fn(prefix, message, payload);
}

export const logger = {
  debug: (message: string, context?: LogContext) => emit("debug", message, context),
  info: (message: string, context?: LogContext) => emit("info", message, context),
  warn: (message: string, context?: LogContext) => emit("warn", message, context),
  error: (message: string, context?: LogContext) => emit("error", message, context),
};

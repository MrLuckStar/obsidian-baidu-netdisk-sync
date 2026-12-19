/**
 * Minimal runtime logger for the plugin. Keeps all console output behind a
 * single prefix so logs are easy to filter and quiet in production.
 */
const PREFIX = "[BaiduSync]";

export function logWarn(...args: unknown[]): void {
  console.warn(PREFIX, ...args);
}

export function logError(...args: unknown[]): void {
  console.error(PREFIX, ...args);
}

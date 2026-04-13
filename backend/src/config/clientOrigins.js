/**
 * Parse CLIENT_ORIGIN (comma-separated list). Uses URL.origin so values like
 * https://app.example.com/login still match the browser's Origin header (no path).
 */
export function parseClientOrigins() {
  const raw = process.env.CLIENT_ORIGIN || "http://localhost:5173";
  const list = raw
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean)
    .map((entry) => {
      try {
        return new URL(entry).origin;
      } catch {
        return entry;
      }
    });
  return [...new Set(list)];
}

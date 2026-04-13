/**
 * Production build: warn if VITE_API_URL is missing (the bundle calls the backend at this origin).
 * Set STRICT_VITE_API_URL=1 to fail the build until it is set.
 */
const url = (process.env.VITE_API_URL || "").trim();
if (!url) {
  console.warn(
    "[build] VITE_API_URL is not set. Set it to your backend origin (no trailing slash), e.g.\n" +
      "  VITE_API_URL=https://api.example.com npm run build"
  );
  if (process.env.STRICT_VITE_API_URL === "1") {
    console.error("\nBUILD FAILED: STRICT_VITE_API_URL=1 but VITE_API_URL is missing or empty.\n");
    process.exit(1);
  }
}

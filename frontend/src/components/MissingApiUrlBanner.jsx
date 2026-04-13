import { getApiBaseURL } from "../api/client.js";

export default function MissingApiUrlBanner() {
  if (!import.meta.env.PROD || getApiBaseURL()) {
    return null;
  }
  return (
    <div className="error-banner" style={{ marginBottom: "1rem" }}>
      <strong>API URL not set for production.</strong> Rebuild this app with environment variable{" "}
      <code style={{ whiteSpace: "nowrap" }}>VITE_API_URL</code> set to your <em>backend</em> base URL (no trailing slash,
      e.g. <code>https://api.example.com</code>). Until then, requests go to this host&apos;s <code>/api</code> and may
      return 405.
    </div>
  );
}

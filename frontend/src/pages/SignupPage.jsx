import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import MissingApiUrlBanner from "../components/MissingApiUrlBanner.jsx";
import PasswordField from "../components/PasswordField.jsx";

export default function SignupPage() {
  const { signup, setError } = useAuth();
  const nav = useNavigate();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [localError, setLocalError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  async function onSubmit(e) {
    e.preventDefault();
    setLocalError(null);
    setError(null);
    setSubmitting(true);
    try {
      await signup(name, email, password);
      nav("/", { replace: true });
    } catch (err) {
      if (err.response?.status === 405) {
        setLocalError(
          "405: API request hit the frontend host. Rebuild with VITE_API_URL set to your backend origin (no trailing slash)."
        );
        return;
      }
      const msg = err.response?.data?.message || "Signup failed";
      const extra = err.response?.data?.errors;
      setLocalError(extra?.length ? `${msg}: ${extra.join(", ")}` : msg);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="layout" style={{ maxWidth: 420 }}>
      <h1 style={{ marginBottom: "0.25rem" }}>Create account</h1>
      <p className="muted" style={{ marginTop: 0 }}>
        Join your team&apos;s task board
      </p>
      <div className="card" style={{ marginTop: "1.5rem" }}>
        <MissingApiUrlBanner />
        {localError && <div className="error-banner">{localError}</div>}
        <form onSubmit={onSubmit}>
          <div className="field">
            <label htmlFor="name">Name</label>
            <input id="name" value={name} onChange={(e) => setName(e.target.value)} required />
          </div>
          <div className="field">
            <label htmlFor="email">Email</label>
            <input
              id="email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>
          <PasswordField
            id="password"
            label="Password (min 8 characters)"
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            minLength={8}
            required
          />
          <button type="submit" className="btn btn-primary" disabled={submitting} style={{ width: "100%" }}>
            {submitting ? "Creating…" : "Sign up"}
          </button>
        </form>
        <p className="muted" style={{ marginTop: "1rem", marginBottom: 0 }}>
          Already have an account? <Link to="/login">Sign in</Link>
        </p>
      </div>
    </div>
  );
}

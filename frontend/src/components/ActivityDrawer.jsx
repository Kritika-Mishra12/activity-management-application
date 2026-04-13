import { useEffect, useState } from "react";
import { api } from "../api/client.js";

export default function ActivityDrawer({ task, onClose }) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!task?._id) return;
    let cancelled = false;
    (async () => {
      setLoading(true);
      setError(null);
      try {
        const { data } = await api.get(`/api/tasks/${task._id}/activities`, { params: { limit: 50 } });
        if (!cancelled) {
          setItems(data.items || []);
        }
      } catch (e) {
        if (!cancelled) {
          setError(e.response?.data?.message || "Failed to load activity");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [task?._id]);

  if (!task) return null;

  return (
    <>
      <div className="drawer-backdrop" role="presentation" onMouseDown={onClose} />
      <aside className="drawer">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <h2 style={{ margin: 0, fontSize: "1.1rem" }}>Activity</h2>
          <button type="button" className="btn btn-ghost" onClick={onClose}>
            Close
          </button>
        </div>
        <p className="muted" style={{ marginTop: "0.35rem" }}>
          {task.title}
        </p>
        {loading && <p className="muted">Loading…</p>}
        {error && <div className="error-banner">{error}</div>}
        {!loading &&
          !error &&
          items.map((a) => (
            <div key={a._id} className="activity-item">
              <strong>{a.action}</strong>
              {a.actor?.name && (
                <span className="muted">
                  {" "}
                  · {a.actor.name}
                </span>
              )}
              <div className="muted" style={{ marginTop: "0.25rem", fontSize: "0.8rem" }}>
                {new Date(a.createdAt).toLocaleString()}
              </div>
              {a.details?.changes && (
                <ul style={{ margin: "0.35rem 0 0", paddingLeft: "1.1rem", color: "var(--muted)" }}>
                  {a.details.changes.map((c, i) => (
                    <li key={i}>
                      {c.field}: {String(c.from)} → {String(c.to)}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          ))}
        {!loading && !error && items.length === 0 && <p className="muted">No activity yet.</p>}
      </aside>
    </>
  );
}

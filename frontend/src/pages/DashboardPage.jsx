import { useCallback, useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext.jsx";
import { api } from "../api/client.js";
import { useTaskSocket } from "../hooks/useTaskSocket.js";
import TaskModal from "../components/TaskModal.jsx";
import ActivityDrawer from "../components/ActivityDrawer.jsx";

function statusClass(s) {
  if (s === "todo") return "pill-todo";
  if (s === "in_progress") return "pill-progress";
  return "pill-done";
}

function prioClass(p) {
  if (p === "low") return "prio-low";
  if (p === "medium") return "prio-medium";
  return "prio-high";
}

export default function DashboardPage() {
  const { user, logout, accessToken } = useAuth();
  const [tasks, setTasks] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [limit] = useState(10);
  const [status, setStatus] = useState("");
  const [priority, setPriority] = useState("");
  const [sort, setSort] = useState("createdAt");
  const [order, setOrder] = useState("desc");
  const [loading, setLoading] = useState(true);
  const [listError, setListError] = useState(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [activityTask, setActivityTask] = useState(null);

  const fetchTasks = useCallback(async () => {
    setListError(null);
    setLoading(true);
    try {
      const params = { page, limit, sort, order };
      if (status) params.status = status;
      if (priority) params.priority = priority;
      const { data } = await api.get("/api/tasks", { params });
      setTasks(data.data || []);
      setTotal(data.total || 0);
    } catch (e) {
      setListError(e.response?.data?.message || "Failed to load tasks");
    } finally {
      setLoading(false);
    }
  }, [page, limit, status, priority, sort, order]);

  useEffect(() => {
    fetchTasks();
  }, [fetchTasks]);

  const onSocketEvent = useCallback(() => {
    fetchTasks();
  }, [fetchTasks]);

  const { connected } = useTaskSocket(accessToken, onSocketEvent);

  useEffect(() => {
    if (connected) return undefined;
    const id = setInterval(() => {
      fetchTasks();
    }, 12000);
    return () => clearInterval(id);
  }, [connected, fetchTasks]);

  const totalPages = Math.max(1, Math.ceil(total / limit));

  async function handleSubmitForm(form) {
    if (editing) {
      await api.patch(`/api/tasks/${editing._id}`, form);
    } else {
      await api.post("/api/tasks", form);
    }
    await fetchTasks();
  }

  async function handleDelete(task) {
    if (!window.confirm(`Delete “${task.title}”?`)) return;
    await api.delete(`/api/tasks/${task._id}`);
    await fetchTasks();
  }

  function openCreate() {
    setEditing(null);
    setModalOpen(true);
  }

  function openEdit(task) {
    setEditing(task);
    setModalOpen(true);
  }

  return (
    <div className="layout">
      <header
        style={{
          display: "flex",
          flexWrap: "wrap",
          gap: "0.75rem",
          alignItems: "center",
          justifyContent: "space-between",
          marginBottom: "1.25rem",
        }}
      >
        <div>
          <h1 style={{ margin: 0, fontSize: "1.5rem" }}>Tasks</h1>
          <p className="muted" style={{ margin: "0.25rem 0 0" }}>
            <span className={connected ? "live-dot" : "live-dot off"} />
            {connected ? "Live updates" : "Polling every 12s (connect API with WebSocket for live)"}
          </p>
        </div>
        <div style={{ display: "flex", gap: "0.5rem", alignItems: "center", flexWrap: "wrap" }}>
          <span className={`badge ${user.role === "admin" ? "badge-admin" : "badge-user"}`}>
            {user.role}
          </span>
          <span className="muted">{user.name}</span>
          <button type="button" className="btn btn-ghost" onClick={() => logout()}>
            Log out
          </button>
        </div>
      </header>

      <div className="card">
        <div className="toolbar" style={{ justifyContent: "space-between", width: "100%" }}>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "0.75rem", flex: 1 }}>
            <div className="field">
              <label htmlFor="f-status">Status</label>
              <select
                id="f-status"
                value={status}
                onChange={(e) => {
                  setPage(1);
                  setStatus(e.target.value);
                }}
              >
                <option value="">All</option>
                <option value="todo">To do</option>
                <option value="in_progress">In progress</option>
                <option value="done">Done</option>
              </select>
            </div>
            <div className="field">
              <label htmlFor="f-prio">Priority</label>
              <select
                id="f-prio"
                value={priority}
                onChange={(e) => {
                  setPage(1);
                  setPriority(e.target.value);
                }}
              >
                <option value="">All</option>
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </select>
            </div>
            <div className="field">
              <label htmlFor="f-sort">Sort by</label>
              <select id="f-sort" value={sort} onChange={(e) => setSort(e.target.value)}>
                <option value="createdAt">Created</option>
                <option value="updatedAt">Updated</option>
                <option value="priority">Priority</option>
                <option value="title">Title</option>
                <option value="status">Status</option>
              </select>
            </div>
            <div className="field">
              <label htmlFor="f-order">Order</label>
              <select id="f-order" value={order} onChange={(e) => setOrder(e.target.value)}>
                <option value="desc">Newest first</option>
                <option value="asc">Oldest first</option>
              </select>
            </div>
          </div>
          <button type="button" className="btn btn-primary" onClick={openCreate}>
            New task
          </button>
        </div>

        {listError && <div className="error-banner">{listError}</div>}
        {loading && <p className="muted">Loading tasks…</p>}

        {!loading && (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Title</th>
                  <th>Status</th>
                  <th>Priority</th>
                  <th>Owner</th>
                  <th>Updated</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {tasks.map((t) => (
                  <tr key={t._id}>
                    <td>
                      <strong>{t.title}</strong>
                      {t.description && (
                        <div className="muted" style={{ fontSize: "0.8rem", marginTop: "0.2rem" }}>
                          {t.description.slice(0, 80)}
                          {t.description.length > 80 ? "…" : ""}
                        </div>
                      )}
                    </td>
                    <td className={statusClass(t.status)}>{t.status.replace("_", " ")}</td>
                    <td className={prioClass(t.priority)}>{t.priority}</td>
                    <td className="muted">{t.createdBy?.name || "—"}</td>
                    <td className="muted" style={{ whiteSpace: "nowrap" }}>
                      {t.updatedAt ? new Date(t.updatedAt).toLocaleString() : "—"}
                    </td>
                    <td style={{ whiteSpace: "nowrap" }}>
                      <button type="button" className="btn btn-ghost" style={{ padding: "0.35rem 0.5rem" }} onClick={() => setActivityTask(t)}>
                        Log
                      </button>
                      <button type="button" className="btn btn-ghost" style={{ padding: "0.35rem 0.5rem" }} onClick={() => openEdit(t)}>
                        Edit
                      </button>
                      <button type="button" className="btn btn-danger" style={{ padding: "0.35rem 0.5rem" }} onClick={() => handleDelete(t)}>
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {tasks.length === 0 && <p className="muted">No tasks match your filters.</p>}
          </div>
        )}

        <div className="pagination">
          <span className="muted">
            Page {page} of {totalPages} · {total} tasks
          </span>
          <button type="button" className="btn btn-ghost" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
            Previous
          </button>
          <button
            type="button"
            className="btn btn-ghost"
            disabled={page >= totalPages}
            onClick={() => setPage((p) => p + 1)}
          >
            Next
          </button>
        </div>
      </div>

      <TaskModal
        open={modalOpen}
        task={editing}
        onClose={() => setModalOpen(false)}
        onSubmit={handleSubmitForm}
      />
      <ActivityDrawer task={activityTask} onClose={() => setActivityTask(null)} />
    </div>
  );
}

"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import type { RequestStatus } from "@/lib/types";

export type RequestRow = {
  id: string;
  title: string;
  description: string;
  clientId: string;
  clientName: string;
  assigneeEmployeeId: string | null;
  assigneeName: string;
  status: RequestStatus;
  dueDate: string | null;
};

type ClientOpt = { id: string; name: string };
type EmployeeOpt = { id: string; fullName: string };

const statusLabels: Record<RequestStatus, string> = {
  new: "Новая",
  assigned: "Назначена",
  in_progress: "В работе",
  done: "Выполнена",
};

function statusBadge(status: RequestStatus) {
  const map: Record<RequestStatus, string> = {
    new: "badge-gray",
    assigned: "badge-yellow",
    in_progress: "badge-green",
    done: "badge-green",
  };
  const style = status === "done" ? { background: "var(--brand-soft)", color: "var(--brand-text)" } : undefined;
  return (
    <span className={`badge ${map[status]}`} style={style}>
      {statusLabels[status]}
    </span>
  );
}

export function RequestsManager({
  initialRequests,
  clients,
  employees,
  canManage,
}: {
  initialRequests: RequestRow[];
  clients: ClientOpt[];
  employees: EmployeeOpt[];
  canManage: boolean;
}) {
  const router = useRouter();
  const [filter, setFilter] = useState<RequestStatus | "all">("all");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [clientId, setClientId] = useState(clients[0]?.id || "");
  const [assigneeEmployeeId, setAssigneeEmployeeId] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [status, setStatus] = useState<RequestStatus>("new");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{ type: "ok" | "err"; text: string } | null>(null);
  const [savingId, setSavingId] = useState<string | null>(null);

  const filtered = useMemo(
    () => (filter === "all" ? initialRequests : initialRequests.filter((r) => r.status === filter)),
    [initialRequests, filter],
  );

  async function createRequest(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setMessage(null);
    try {
      const res = await fetch("/api/requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, description, clientId, assigneeEmployeeId: assigneeEmployeeId || null, dueDate: dueDate || null, status }),
      });
      const data = await res.json();
      if (!res.ok) {
        setMessage({ type: "err", text: data.error || "Ошибка" });
        return;
      }
      setMessage({ type: "ok", text: "Заявка создана." });
      setTitle("");
      setDescription("");
      setAssigneeEmployeeId("");
      setDueDate("");
      setStatus("new");
      router.refresh();
    } catch {
      setMessage({ type: "err", text: "Ошибка сети" });
    } finally {
      setLoading(false);
    }
  }

  async function patchRequest(id: string, patch: Record<string, unknown>) {
    setSavingId(id);
    try {
      const res = await fetch("/api/requests", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, ...patch }),
      });
      const data = await res.json();
      if (!res.ok) {
        alert(data.error || "Ошибка сохранения");
        return;
      }
      router.refresh();
    } finally {
      setSavingId(null);
    }
  }

  return (
    <div style={{ display: "grid", gridTemplateColumns: "minmax(0, 1.5fr) minmax(0, 0.8fr)", gap: 20 }}>
      <div className="card" style={{ padding: 20 }}>
        <div style={{ display: "flex", justifyContent: "space-between", gap: 12, alignItems: "center", marginBottom: 14, flexWrap: "wrap" }}>
          <div>
            <h2 style={{ margin: 0, fontSize: 18, fontWeight: 800 }}>Список заявок</h2>
            <p className="muted" style={{ margin: "4px 0 0 0", fontSize: 14 }}>Фильтр по статусу и назначение сотрудника.</p>
          </div>
          <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
            <label className="label" style={{ margin: 0 }}>Статус:</label>
            <select className="input" value={filter} onChange={(e) => setFilter(e.target.value as RequestStatus | "all")} style={{ width: 180 }}>
              <option value="all">Все</option>
              <option value="new">Новая</option>
              <option value="assigned">Назначена</option>
              <option value="in_progress">В работе</option>
              <option value="done">Выполнена</option>
            </select>
          </div>
        </div>

        <div style={{ overflowX: "auto" }}>
          <table className="table">
            <thead>
              <tr>
                <th>Заявка</th>
                <th>Клиент</th>
                <th>Статус</th>
                <th>Ответственный</th>
                <th>Срок</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr><td colSpan={5} className="muted">Заявок нет.</td></tr>
              ) : (
                filtered.map((r) => (
                  <tr key={r.id}>
                    <td>
                      <div style={{ fontWeight: 700 }}>{r.title}</div>
                      <div className="muted" style={{ fontSize: 13, marginTop: 4 }}>{r.description}</div>
                    </td>
                    <td>{r.clientName}</td>
                    <td>
                      {canManage ? (
                        <select
                          className="input"
                          value={r.status}
                          disabled={savingId === r.id}
                          onChange={(e) => patchRequest(r.id, { status: e.target.value })}
                          style={{ minWidth: 140, padding: "8px 10px" }}
                        >
                          <option value="new">Новая</option>
                          <option value="assigned">Назначена</option>
                          <option value="in_progress">В работе</option>
                          <option value="done">Выполнена</option>
                        </select>
                      ) : (
                        statusBadge(r.status)
                      )}
                    </td>
                    <td>
                      {canManage ? (
                        <select
                          className="input"
                          value={r.assigneeEmployeeId || ""}
                          disabled={savingId === r.id}
                          onChange={(e) => patchRequest(r.id, { assigneeEmployeeId: e.target.value || null })}
                          style={{ minWidth: 180, padding: "8px 10px" }}
                        >
                          <option value="">Не назначен</option>
                          {employees.map((emp) => (
                            <option key={emp.id} value={emp.id}>{emp.fullName}</option>
                          ))}
                        </select>
                      ) : (
                        r.assigneeName || <span className="muted">Не назначен</span>
                      )}
                    </td>
                    <td className="muted">{r.dueDate ? new Date(r.dueDate).toLocaleDateString("ru-RU") : "—"}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="card" style={{ padding: 20 }}>
        <h2 style={{ margin: "0 0 6px 0", fontSize: 18, fontWeight: 800 }}>Новая заявка</h2>
        <p className="muted" style={{ margin: "0 0 14px 0", fontSize: 14 }}>Создать заявку и сразу назначить сотрудника.</p>

        {!canManage ? (
          <p className="muted" style={{ margin: 0, fontSize: 14 }}>Создавать и назначать заявки может только админ.</p>
        ) : (
          <form onSubmit={createRequest}>
            <div style={{ marginBottom: 12 }}>
              <label className="label">Название</label>
              <input className="input" value={title} onChange={(e) => setTitle(e.target.value)} required />
            </div>
            <div style={{ marginBottom: 12 }}>
              <label className="label">Клиент</label>
              <select className="input" value={clientId} onChange={(e) => setClientId(e.target.value)} required>
                <option value="" disabled>Выберите клиента</option>
                {clients.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>
            <div style={{ marginBottom: 12 }}>
              <label className="label">Описание</label>
              <textarea className="input" value={description} onChange={(e) => setDescription(e.target.value)} rows={4} placeholder="Что нужно сделать" />
            </div>
            <div style={{ marginBottom: 12 }}>
              <label className="label">Статус</label>
              <select className="input" value={status} onChange={(e) => setStatus(e.target.value as RequestStatus)}>
                <option value="new">Новая</option>
                <option value="assigned">Назначена</option>
                <option value="in_progress">В работе</option>
                <option value="done">Выполнена</option>
              </select>
            </div>
            <div style={{ marginBottom: 12 }}>
              <label className="label">Кто отвечает</label>
              <select className="input" value={assigneeEmployeeId} onChange={(e) => setAssigneeEmployeeId(e.target.value)}>
                <option value="">Не назначен</option>
                {employees.map((emp) => (
                  <option key={emp.id} value={emp.id}>{emp.fullName}</option>
                ))}
              </select>
            </div>
            <div style={{ marginBottom: 12 }}>
              <label className="label">Срок</label>
              <input className="input" type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
            </div>
            {message && <div className={message.type === "ok" ? "success-text" : "error-text"} style={{ marginBottom: 10 }}>{message.text}</div>}
            <button className="btn btn-primary" type="submit" disabled={loading || !clientId}>
              {loading ? "Сохраняем..." : "Создать заявку"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

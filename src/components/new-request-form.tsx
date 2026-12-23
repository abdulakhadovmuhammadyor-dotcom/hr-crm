"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { RequestStatus } from "@/lib/types";

type Opt = { id: string; name?: string; fullName?: string };

export function NewRequestForm({
  clients,
  employees,
}: {
  clients: { id: string; name: string }[];
  employees: { id: string; fullName: string }[];
}) {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [clientId, setClientId] = useState(clients[0]?.id || "");
  const [assigneeEmployeeId, setAssigneeEmployeeId] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [status, setStatus] = useState<RequestStatus>("new");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          description,
          clientId,
          assigneeEmployeeId: assigneeEmployeeId || null,
          dueDate: dueDate || null,
          status,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Ошибка");
        return;
      }
      router.push("/requests");
      router.refresh();
    } catch {
      setError("Ошибка сети");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={submit}>
      <div className="grid-2">
        <div>
          <label className="label">Название заявки</label>
          <input className="input" value={title} onChange={(e) => setTitle(e.target.value)} required />
        </div>
        <div>
          <label className="label">Клиент</label>
          <select className="input" value={clientId} onChange={(e) => setClientId(e.target.value)} required>
            <option value="" disabled>Выберите клиента</option>
            {clients.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </div>
      </div>

      <div style={{ marginTop: 14 }}>
        <label className="label">Описание</label>
        <textarea className="input" rows={4} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Что нужно сделать для клиента" />
      </div>

      <div className="grid-2" style={{ marginTop: 14 }}>
        <div>
          <label className="label">Статус</label>
          <select className="input" value={status} onChange={(e) => setStatus(e.target.value as RequestStatus)}>
            <option value="new">Новая</option>
            <option value="assigned">Назначена</option>
            <option value="in_progress">В работе</option>
            <option value="done">Выполнена</option>
          </select>
        </div>
        <div>
          <label className="label">Ответственный</label>
          <select className="input" value={assigneeEmployeeId} onChange={(e) => setAssigneeEmployeeId(e.target.value)}>
            <option value="">Не назначен</option>
            {employees.map((e) => <option key={e.id} value={e.id}>{e.fullName}</option>)}
          </select>
        </div>
      </div>

      <div style={{ marginTop: 14, maxWidth: 320 }}>
        <label className="label">Срок</label>
        <input className="input" type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
      </div>

      {error && <div className="error-text" style={{ marginTop: 10 }}>{error}</div>}

      <div style={{ marginTop: 18, display: "flex", gap: 10 }}>
        <button className="btn btn-primary" type="submit" disabled={loading || !clientId}>
          {loading ? "Сохраняем..." : "Создать заявку"}
        </button>
        <button className="btn btn-secondary" type="button" onClick={() => router.push("/requests")}>
          Отмена
        </button>
      </div>
    </form>
  );
}

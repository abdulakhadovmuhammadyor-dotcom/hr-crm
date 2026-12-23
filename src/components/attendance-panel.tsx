"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

type Props = {
  currentStatus: string;
  hasCheckedIn: boolean;
  hasCheckedOut: boolean;
  checkInAt: string | null;
  checkOutAt: string | null;
};

const reasonOptions = [
  { value: "lunch", label: "Обед" },
  { value: "client_visit", label: "Выезд на заявку" },
  { value: "personal", label: "Личное" },
  { value: "end_of_day", label: "Конец дня" },
];

export function AttendancePanel({ currentStatus, hasCheckedIn, hasCheckedOut, checkInAt, checkOutAt }: Props) {
  const router = useRouter();
  const [reason, setReason] = useState("lunch");
  const [loading, setLoading] = useState<string | null>(null);
  const [message, setMessage] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  async function action(name: string, body?: Record<string, unknown>) {
    setLoading(name);
    setMessage(null);
    try {
      const res = await fetch(`/api/attendance/${name}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body || {}),
      });
      const data = await res.json();
      if (!res.ok) {
        setMessage({ type: "err", text: data.error || "Ошибка" });
        return;
      }
      setMessage({ type: "ok", text: data.message || "Готово" });
      router.refresh();
    } catch {
      setMessage({ type: "err", text: "Ошибка сети" });
    } finally {
      setLoading(null);
    }
  }

  const statusLabel =
    currentStatus === "in_office"
      ? "В офисе"
      : currentStatus === "out_of_office"
        ? "Вне офиса"
        : "Не на работе";

  return (
    <div className="card" style={{ padding: 20 }}>
      <h2 style={{ margin: "0 0 8px 0", fontSize: 18, fontWeight: 800 }}>Моя отметка</h2>
      <p className="muted" style={{ margin: "0 0 16px 0", fontSize: 14 }}>
        Текущий статус: <b style={{ color: "var(--text-strong)" }}>{statusLabel}</b>
      </p>

      <div style={{ fontSize: 14, color: "var(--muted)", marginBottom: 16, lineHeight: 1.8 }}>
        <div>Приход: {checkInAt ? new Date(checkInAt).toLocaleTimeString("ru-RU", { hour: "2-digit", minute: "2-digit" }) : "—"}</div>
        <div>Уход: {checkOutAt ? new Date(checkOutAt).toLocaleTimeString("ru-RU", { hour: "2-digit", minute: "2-digit" }) : "—"}</div>
      </div>

      <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginBottom: 16 }}>
        <button
          className="btn btn-primary"
          disabled={loading !== null || hasCheckedIn}
          onClick={() => action("check-in")}
        >
          {loading === "check-in" ? "..." : "Я пришёл"}
        </button>

        <button
          className="btn btn-secondary"
          disabled={loading !== null || !hasCheckedIn || hasCheckedOut || currentStatus !== "out_of_office"}
          onClick={() => action("back")}
        >
          {loading === "back" ? "..." : "Я в офисе"}
        </button>
      </div>

      <div style={{ borderTop: "1px solid var(--line-2)", paddingTop: 16 }}>
        <label className="label">Причина выхода</label>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
          <select className="input" value={reason} onChange={(e) => setReason(e.target.value)} style={{ maxWidth: 260 }}>
            {reasonOptions.map((r) => (
              <option key={r.value} value={r.value}>{r.label}</option>
            ))}
          </select>
          <button
            className="btn btn-secondary"
            disabled={loading !== null || !hasCheckedIn || hasCheckedOut || currentStatus !== "in_office"}
            onClick={() => action("leave", { reason })}
          >
            {loading === "leave" ? "..." : "Я вышел"}
          </button>
        </div>
        <p className="muted" style={{ fontSize: 12, marginTop: 8, marginBottom: 0 }}>
          «Конец дня» завершит рабочий день — после этого менять статус нельзя.
        </p>
      </div>

      {message && (
        <div className={message.type === "ok" ? "success-text" : "error-text"} style={{ marginTop: 12 }}>
          {message.text}
        </div>
      )}
    </div>
  );
}

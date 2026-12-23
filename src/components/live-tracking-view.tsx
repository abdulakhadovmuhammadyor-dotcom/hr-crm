"use client";

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { Eye, Navigation, Radio } from "lucide-react";
import { OFFICE_LOCATION, type TrackingSnapshot } from "@/lib/tracking-shared";

const LiveTrackingMap = dynamic(
  () => import("@/components/live-tracking-map").then((m) => m.LiveTrackingMap),
  {
    ssr: false,
    loading: () => (
      <div
        style={{
          height: 460,
          borderRadius: 12,
          border: "1px solid var(--line)",
          background: "var(--map-stage)",
        }}
      />
    ),
  },
);

const POLL_INTERVAL_MS = 3000;

type EmployeeOption = { id: string; fullName: string; roleTitle: string };

function formatTime(iso: string | null, withSeconds = false) {
  if (!iso) return "—";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleTimeString("ru-RU", {
    hour: "2-digit",
    minute: "2-digit",
    ...(withSeconds ? { second: "2-digit" } : {}),
  });
}

export function LiveTrackingView({
  initial,
  employees,
  canManage = false,
}: {
  initial: TrackingSnapshot;
  employees: EmployeeOption[];
  canManage?: boolean;
}) {
  const [data, setData] = useState(initial);
  const [follow, setFollow] = useState(true);
  const [selectedId, setSelectedId] = useState(initial.trackedEmployeeId || "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    let controller: AbortController | null = null;

    async function tick() {
      if (document.visibilityState === "hidden") return;
      controller?.abort();
      controller = new AbortController();
      try {
        const res = await fetch("/api/tracking", {
          cache: "no-store",
          signal: controller.signal,
        });
        if (!res.ok) return;
        const next = (await res.json()) as TrackingSnapshot;
        if (!cancelled) setData(next);
      } catch {
        // Временная ошибка сети — сохраняем последнее состояние.
      }
    }

    const timer = window.setInterval(tick, POLL_INTERVAL_MS);
    const onVisibility = () => {
      if (document.visibilityState === "visible") void tick();
    };
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      cancelled = true;
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisibility);
      controller?.abort();
    };
  }, []);

  async function changeTrackedEmployee(employeeId: string) {
    setSelectedId(employeeId);
    setSaving(true);
    setError(null);
    try {
      const res = await fetch("/api/tracking", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ employeeId }),
      });
      const body = await res.json();
      if (!res.ok) {
        setError(body.error || "Не удалось сменить сотрудника");
        return;
      }
      if (body.snapshot) setData(body.snapshot as TrackingSnapshot);
    } catch {
      setError("Ошибка сети");
    } finally {
      setSaving(false);
    }
  }

  const statusBadge = data.canTrackNow ? (
    data.status === "in_office" ? (
      <span className="badge badge-green">В офисе · слежение активно</span>
    ) : (
      <span className="badge badge-yellow">Вне офиса · слежение активно</span>
    )
  ) : data.workdayStartedAt ? (
    <span className="badge badge-gray">Рабочий день завершён</span>
  ) : (
    <span className="badge badge-gray">Ожидает прихода</span>
  );

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      <div className="card" style={{ padding: 20 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap", marginBottom: 14 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <div
              style={{
                width: 34,
                height: 34,
                borderRadius: 10,
                background: "var(--surface-tint)",
                color: "var(--brand-text)",
                display: "grid",
                placeItems: "center",
              }}
            >
              <Radio size={18} />
            </div>
            <div>
              <h2 style={{ margin: 0, fontSize: 18, fontWeight: 800 }}>
                {data.employee ? data.employee.fullName : "Сотрудник не выбран"}
              </h2>
              <p className="muted" style={{ margin: "2px 0 0 0", fontSize: 13 }}>
                {data.employee
                  ? `${data.employee.roleTitle}${data.employee.workplaceName ? ` · ${data.employee.workplaceName}` : ""}`
                  : "Выберите сотрудника для слежения"}
              </p>
            </div>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
            <span className="mini-map-live" aria-hidden="true" />
            {statusBadge}
            <span className="muted" style={{ fontSize: 12 }} suppressHydrationWarning>
              Обновлено {formatTime(data.updatedAt, true)}
            </span>
          </div>
        </div>

        {canManage && (
          <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap", marginBottom: 14 }}>
            <label className="label" htmlFor="tracked-employee" style={{ margin: 0 }}>
              Следить за сотрудником:
            </label>
            <select
              id="tracked-employee"
              className="input"
              style={{ maxWidth: 320 }}
              value={selectedId}
              disabled={saving}
              onChange={(e) => void changeTrackedEmployee(e.target.value)}
            >
              {employees.map((e) => (
                <option key={e.id} value={e.id}>
                  {e.fullName} · {e.roleTitle}
                </option>
              ))}
            </select>
            <span className="muted" style={{ fontSize: 12 }}>
              Одновременно отслеживается один сотрудник
            </span>
          </div>
        )}

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))",
            gap: 12,
            paddingTop: 14,
            borderTop: "1px solid var(--line-2)",
            fontSize: 13,
          }}
        >
          <div>
            <div className="muted" style={{ fontSize: 12 }}>Приход на работу</div>
            <div style={{ fontWeight: 700 }} suppressHydrationWarning>{formatTime(data.workdayStartedAt)}</div>
          </div>
          <div>
            <div className="muted" style={{ fontSize: 12 }}>Последняя геопозиция</div>
            <div style={{ fontWeight: 700 }} suppressHydrationWarning>{formatTime(data.lastPoint?.recordedAt || null, true)}</div>
          </div>
          <div>
            <div className="muted" style={{ fontSize: 12 }}>Точность</div>
            <div style={{ fontWeight: 700 }}>
              {data.lastPoint?.accuracy != null ? `±${data.lastPoint.accuracy} м` : "—"}
            </div>
          </div>
          <div>
            <div className="muted" style={{ fontSize: 12 }}>Точек за сегодня</div>
            <div style={{ fontWeight: 700 }}>{data.points.length}</div>
          </div>
        </div>

        {!data.canTrackNow && (
          <div
            style={{
              marginTop: 14,
              padding: "10px 12px",
              borderRadius: 10,
              background: "var(--map-stage)",
              color: "var(--muted)",
              fontSize: 13,
            }}
          >
            {data.workdayStartedAt
              ? "Рабочий день завершён — передача геопозиции остановлена. Показан маршрут за сегодня."
              : "Геопозиция начнёт передаваться раз в 10 секунд с момента отметки прихода на работу (смартфон сотрудника, страница «Посещаемость»)."}
          </div>
        )}
        {error && <div className="error-text">{error}</div>}
      </div>

      <div className="card" style={{ padding: 20 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, flexWrap: "wrap", marginBottom: 14 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <Navigation size={17} color="var(--brand)" />
            <h2 style={{ margin: 0, fontSize: 18, fontWeight: 800 }}>Карта перемещения</h2>
          </div>
          <button
            type="button"
            className={follow ? "btn btn-primary" : "btn btn-secondary"}
            style={{ padding: "8px 12px", fontSize: 13 }}
            onClick={() => setFollow((v) => !v)}
          >
            <Eye size={14} />
            {follow ? "Следуем за сотрудником" : "Следовать за сотрудником"}
          </button>
        </div>

        <LiveTrackingMap
          points={data.points}
          lastPoint={data.lastPoint}
          employeeName={data.employee?.fullName || "Сотрудник"}
          office={OFFICE_LOCATION}
          follow={follow}
        />
        <p className="muted" style={{ margin: "10px 0 0 0", fontSize: 12 }}>
          Синяя точка — текущая геопозиция, синяя линия — маршрут с прихода, «O» — офис. Карта: OpenStreetMap.
        </p>
      </div>

      <div className="card" style={{ padding: 20 }}>
        <h2 style={{ margin: "0 0 12px 0", fontSize: 18, fontWeight: 800 }}>Последние точки маршрута</h2>
        <div style={{ overflowX: "auto" }}>
          <table className="table">
            <thead>
              <tr>
                <th>Время</th>
                <th>Широта</th>
                <th>Долгота</th>
                <th>Точность</th>
              </tr>
            </thead>
            <tbody>
              {data.points.length === 0 ? (
                <tr>
                  <td colSpan={4} className="muted">
                    Точки появятся после прихода сотрудника и включения геопозиции на его смартфоне.
                  </td>
                </tr>
              ) : (
                data.points
                  .slice()
                  .reverse()
                  .slice(0, 15)
                  .map((p) => (
                    <tr key={p.id}>
                      <td style={{ fontWeight: 600 }} suppressHydrationWarning>
                        {formatTime(p.recordedAt, true)}
                      </td>
                      <td>{p.lat.toFixed(5)}</td>
                      <td>{p.lng.toFixed(5)}</td>
                      <td>{p.accuracy != null ? `±${p.accuracy} м` : "—"}</td>
                    </tr>
                  ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

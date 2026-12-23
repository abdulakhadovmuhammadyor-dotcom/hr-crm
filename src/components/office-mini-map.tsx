"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { MapPin, Upload } from "lucide-react";
import type { OfficeMapDot, OfficeMapSnapshot } from "@/lib/office-map";

const POLL_INTERVAL_MS = 3000;

function formatTime(iso: string, withSeconds = false) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleTimeString("ru-RU", {
    hour: "2-digit",
    minute: "2-digit",
    ...(withSeconds ? { second: "2-digit" } : {}),
  });
}

function initials(fullName: string) {
  return fullName
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || "")
    .join("");
}

function placeLabel(dot: OfficeMapDot) {
  if (dot.workplaceName && dot.zone) return `${dot.workplaceName} · ${dot.zone}`;
  return dot.workplaceName || dot.zone || "Рабочее место не закреплено";
}

export function OfficeMiniMap({
  initial,
  canUpload = false,
}: {
  initial: OfficeMapSnapshot;
  canUpload?: boolean;
}) {
  const [data, setData] = useState(initial);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let cancelled = false;
    let controller: AbortController | null = null;

    async function tick() {
      if (document.visibilityState === "hidden") return;
      controller?.abort();
      controller = new AbortController();
      try {
        const res = await fetch("/api/office-map", {
          cache: "no-store",
          signal: controller.signal,
        });
        if (!res.ok) return;
        const next = (await res.json()) as OfficeMapSnapshot;
        if (!cancelled) setData(next);
      } catch {
        // Сеть недоступна или запрос отменён — сохраняем последнее состояние.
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

  async function uploadPlan(file: File) {
    setUploading(true);
    setError(null);
    try {
      const form = new FormData();
      form.append("plan", file);
      const res = await fetch("/api/office-map", { method: "POST", body: form });
      const body = await res.json();
      if (!res.ok) {
        setError(body.error || "Не удалось загрузить план");
        return;
      }
      if (body.snapshot) setData(body.snapshot as OfficeMapSnapshot);
    } catch {
      setError("Ошибка сети при загрузке плана");
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  const activeDot = data.dots.find((d) => d.employeeId === activeId) || null;
  const tooltipStyle: React.CSSProperties = activeDot
    ? {
        ...(activeDot.x > 58
          ? { right: `calc(${100 - activeDot.x}% + 16px)` }
          : { left: `calc(${activeDot.x}% + 16px)` }),
        ...(activeDot.y > 55
          ? { bottom: `calc(${100 - activeDot.y}% + 10px)` }
          : { top: `calc(${activeDot.y}% - 14px)` }),
      }
    : {};

  return (
    <div className="card" style={{ padding: 20, marginBottom: 20 }}>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          gap: 12,
          flexWrap: "wrap",
          marginBottom: 14,
        }}
      >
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
            <MapPin size={18} />
          </div>
          <div>
            <h2 style={{ margin: 0, fontSize: 18, fontWeight: 800 }}>Мини-карта офиса</h2>
            <p className="muted" style={{ margin: "2px 0 0 0", fontSize: 13 }}>
              Кто сейчас в офисе · обновление каждые 3 сек
            </p>
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
          <span className="mini-map-live" aria-hidden="true" />
          <span className="badge badge-green">{data.inOfficeCount} в офисе</span>
          <span className="muted" style={{ fontSize: 12 }} suppressHydrationWarning>
            Обновлено {formatTime(data.updatedAt, true)}
          </span>
          {canUpload && (
            <>
              <button
                type="button"
                className="btn btn-secondary"
                style={{ padding: "8px 12px", fontSize: 13 }}
                disabled={uploading}
                onClick={() => fileRef.current?.click()}
              >
                <Upload size={14} />
                {uploading ? "Загрузка..." : "Загрузить план"}
              </button>
              <input
                ref={fileRef}
                type="file"
                accept="image/png,image/jpeg,image/webp,image/svg+xml"
                hidden
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) void uploadPlan(file);
                }}
              />
            </>
          )}
          <Link
            href="/office-map"
            className="btn btn-secondary"
            style={{ padding: "8px 12px", fontSize: 13 }}
          >
            Полный план
          </Link>
        </div>
      </div>

      <div className="mini-map-stage">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={data.planUrl} alt="План офиса" className="mini-map-plan" />

        {data.dots.map((dot) => (
          <button
            key={dot.employeeId}
            type="button"
            className="mini-map-dot"
            style={
              {
                left: `${dot.x}%`,
                top: `${dot.y}%`,
                backgroundColor: dot.color,
                "--dot-color": dot.color,
              } as React.CSSProperties
            }
            data-active={activeId === dot.employeeId ? "true" : undefined}
            aria-label={`${dot.fullName}, ${placeLabel(dot)}, последняя отметка ${formatTime(dot.lastMarkAt)}`}
            onMouseEnter={() => setActiveId(dot.employeeId)}
            onMouseLeave={() => setActiveId(null)}
            onFocus={() => setActiveId(dot.employeeId)}
            onBlur={() => setActiveId(null)}
          >
            {initials(dot.fullName)}
          </button>
        ))}

        {activeDot && (
          <div className="mini-map-tooltip" style={tooltipStyle} role="tooltip">
            <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}>
              <span
                style={{
                  width: 9,
                  height: 9,
                  borderRadius: 99,
                  background: activeDot.color,
                  flexShrink: 0,
                }}
              />
              <strong style={{ fontSize: 13 }}>{activeDot.fullName}</strong>
            </div>
            <div style={{ color: "var(--tooltip-muted)" }}>{placeLabel(activeDot)}</div>
            <div style={{ color: "var(--tooltip-muted)", marginTop: 2 }} suppressHydrationWarning>
              Последняя отметка: {formatTime(activeDot.lastMarkAt, true)}
            </div>
          </div>
        )}
      </div>

      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          gap: 12,
          flexWrap: "wrap",
          marginTop: 12,
        }}
      >
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          {data.dots.length === 0 && (
            <span className="muted" style={{ fontSize: 13 }}>
              Сейчас в офисе никого нет
            </span>
          )}
          {data.dots.map((dot) => (
            <button
              key={dot.employeeId}
              type="button"
              className="mini-map-chip"
              style={{ borderColor: activeId === dot.employeeId ? dot.color : undefined }}
              onMouseEnter={() => setActiveId(dot.employeeId)}
              onMouseLeave={() => setActiveId(null)}
              onFocus={() => setActiveId(dot.employeeId)}
              onBlur={() => setActiveId(null)}
            >
              <span style={{ width: 8, height: 8, borderRadius: 99, background: dot.color }} />
              {dot.fullName}
            </button>
          ))}
        </div>
        <span className="muted" style={{ fontSize: 12 }}>
          Сотрудники вне офиса не показываются
        </span>
      </div>

      {error && <div className="error-text">{error}</div>}
    </div>
  );
}

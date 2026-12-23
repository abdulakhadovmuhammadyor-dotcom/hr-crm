"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Navigation, Radio, Square } from "lucide-react";

type Props = {
  canTrackNow: boolean;
  hasCheckedIn: boolean;
  initialCount?: number;
};

type TrackerState = "waiting" | "awaiting" | "tracking" | "denied" | "unavailable" | "error" | "finished";

const SEND_INTERVAL_MS = 10_000;

function formatTime(date: Date | null) {
  if (!date) return "—";
  return date.toLocaleTimeString("ru-RU", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

export function GeoTracker({ canTrackNow, hasCheckedIn, initialCount = 0 }: Props) {
  const [enabled, setEnabled] = useState(true);
  const [state, setState] = useState<TrackerState>("waiting");
  const [message, setMessage] = useState<string | null>(null);
  const [lastSentAt, setLastSentAt] = useState<Date | null>(null);
  const [accuracy, setAccuracy] = useState<number | null>(null);
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [sentCount, setSentCount] = useState(initialCount);
  const lastAttemptRef = useRef(0);
  const inFlightRef = useRef(false);

  // При завершении рабочего дня передача автоматически выключается.
  useEffect(() => {
    if (!canTrackNow) {
      setEnabled(false);
      setState(hasCheckedIn ? "finished" : "waiting");
    } else {
      setEnabled(true);
      setState("waiting");
      setMessage(null);
    }
  }, [canTrackNow, hasCheckedIn]);

  const sendPosition = useCallback(async (pos: GeolocationPosition) => {
    const current = { lat: pos.coords.latitude, lng: pos.coords.longitude };
    try {
      const res = await fetch("/api/tracking", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          lat: current.lat,
          lng: current.lng,
          accuracy: pos.coords.accuracy,
        }),
      });
      const body = await res.json();
      if (res.status === 409) {
        setEnabled(false);
        setState("finished");
        setMessage("Рабочий день завершён — передача геопозиции остановлена.");
        return;
      }
      if (res.status === 403) {
        setEnabled(false);
        setState("error");
        setMessage(body.error || "Вы не выбраны для отслеживания.");
        return;
      }
      if (!res.ok) {
        setState("error");
        setMessage(body.error || "Не удалось отправить геопозицию");
        return;
      }
      setLastSentAt(new Date());
      setAccuracy(Math.round(pos.coords.accuracy));
      setCoords(current);
      setSentCount(typeof body.count === "number" ? body.count : (prev) => prev + 1);
      setState("tracking");
      setMessage(null);
    } catch {
      setState("error");
      setMessage("Ошибка сети при отправке геопозиции");
    } finally {
      inFlightRef.current = false;
    }
  }, []);

  useEffect(() => {
    if (!enabled || !canTrackNow) return;
    if (typeof navigator === "undefined" || !("geolocation" in navigator)) {
      setState("unavailable");
      setMessage("Геопозиция недоступна в этом браузере. Нужен HTTPS или localhost.");
      return;
    }
    if (!window.isSecureContext) {
      setState("unavailable");
      setMessage("Для геопозиции нужен HTTPS (или localhost).");
      return;
    }

    function handleError(err: GeolocationPositionError) {
      if (err.code === err.PERMISSION_DENIED) {
        setEnabled(false);
        setState("denied");
        setMessage("Разрешите доступ к геопозиции в настройках браузера и нажмите «Включить передачу».");
      } else if (err.code === err.POSITION_UNAVAILABLE) {
        setState("unavailable");
        setMessage("Геопозиция пока недоступна. Проверьте GPS/сеть.");
      } else {
        setState("error");
        setMessage("Не удалось определить местоположение. Повторная попытка через 10 секунд...");
      }
    }

    function requestPosition() {
      const now = Date.now();
      if (inFlightRef.current || now - lastAttemptRef.current < SEND_INTERVAL_MS) return;
      lastAttemptRef.current = now;
      inFlightRef.current = true;
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          void sendPosition(pos);
        },
        (err) => {
          inFlightRef.current = false;
          handleError(err);
        },
        { enableHighAccuracy: true, maximumAge: 2000, timeout: 12000 },
      );
    }

    setState("awaiting");
    requestPosition();
    const timer = window.setInterval(requestPosition, SEND_INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, [enabled, canTrackNow, sendPosition]);

  const statusBadge =
    state === "tracking" ? (
      <span className="badge badge-green">Передаёт геопозицию</span>
    ) : state === "finished" ? (
      <span className="badge badge-gray">День завершён</span>
    ) : state === "denied" || state === "unavailable" || state === "error" ? (
      <span className="badge badge-red">Нет сигнала</span>
    ) : state === "awaiting" ? (
      <span className="badge badge-yellow">Ожидает GPS</span>
    ) : (
      <span className="badge badge-yellow">Ожидает прихода</span>
    );

  return (
    <div className="card" style={{ padding: 20 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, flexWrap: "wrap", marginBottom: 10 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <div
            style={{
              width: 34,
              height: 34,
              borderRadius: 10,
              background: "var(--ok-soft)",
              color: "var(--ok-text)",
              display: "grid",
              placeItems: "center",
            }}
          >
            <Radio size={18} />
          </div>
          <div>
            <h2 style={{ margin: 0, fontSize: 18, fontWeight: 800 }}>Моя геопозиция</h2>
            <p className="muted" style={{ margin: "2px 0 0 0", fontSize: 13 }}>
              Отправка раз в 10 секунд · с прихода до конца дня
            </p>
          </div>
        </div>
        {statusBadge}
      </div>

      <div style={{ fontSize: 13, color: "var(--muted)", lineHeight: 1.9, marginBottom: 12 }}>
        <div>Последняя отправка: <b style={{ color: "var(--text-strong)" }} suppressHydrationWarning>{formatTime(lastSentAt)}</b></div>
        <div>
          Координаты:{" "}
          <b style={{ color: "var(--text-strong)" }}>
            {coords ? `${coords.lat.toFixed(5)}, ${coords.lng.toFixed(5)}` : "—"}
          </b>
          {accuracy !== null && ` · точность ±${accuracy} м`}
        </div>
        <div>Точек за сегодня: <b style={{ color: "var(--text-strong)" }}>{sentCount}</b></div>
      </div>

      {message && <div className="error-text" style={{ marginTop: 0, marginBottom: 10 }}>{message}</div>}

      <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
        <button
          type="button"
          className={enabled ? "btn btn-secondary" : "btn btn-primary"}
          disabled={!canTrackNow}
          onClick={() => {
            lastAttemptRef.current = 0;
            setEnabled((v) => !v);
          }}
        >
          {enabled ? <Square size={14} /> : <Navigation size={14} />}
          {enabled ? "Остановить передачу" : "Включить передачу"}
        </button>
        <span className="muted" style={{ fontSize: 12 }}>
          Держите эту страницу открытой на смартфоне и разрешите доступ к геопозиции.
        </span>
      </div>
    </div>
  );
}

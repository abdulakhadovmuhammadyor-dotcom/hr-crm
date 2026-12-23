import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { readDb, writeDb, dateKey } from "@/lib/db";
import { getActiveWorkday, getTrackingSnapshot, MAX_TRACKING_POINTS } from "@/lib/tracking";
import type { GeoPoint } from "@/lib/types";

export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Не авторизован" }, { status: 401 });

  const db = await readDb();
  if (session.systemRole !== "admin" && session.id !== db.trackingEmployeeId) {
    return NextResponse.json({ error: "Недостаточно прав" }, { status: 403 });
  }

  const snapshot = await getTrackingSnapshot();
  return NextResponse.json(snapshot, { headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: Request) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Не авторизован" }, { status: 401 });

  const db = await readDb();
  if (session.id !== db.trackingEmployeeId) {
    return NextResponse.json(
      { error: "Геопозицию передаёт только выбранный сотрудник" },
      { status: 403 },
    );
  }

  const now = new Date();
  const day = getActiveWorkday(db, session.id, now);
  if (!day) {
    return NextResponse.json(
      { error: "Отслеживание начинается с отметки прихода и заканчивается в конце дня" },
      { status: 409 },
    );
  }

  const body = await request.json().catch(() => ({}));
  const lat = Number(body.lat);
  const lng = Number(body.lng);
  const accuracy = body.accuracy == null ? null : Number(body.accuracy);
  if (
    !Number.isFinite(lat) ||
    !Number.isFinite(lng) ||
    lat < -90 ||
    lat > 90 ||
    lng < -180 ||
    lng > 180
  ) {
    return NextResponse.json({ error: "Некорректные координаты" }, { status: 400 });
  }

  const recordedAt = now.toISOString();
  const point: GeoPoint = {
    id: `geo-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    employeeId: session.id,
    attendanceDayId: day.id,
    lat: Number(lat.toFixed(6)),
    lng: Number(lng.toFixed(6)),
    accuracy: accuracy !== null && Number.isFinite(accuracy) ? Math.round(accuracy) : null,
    recordedAt,
  };

  const today = dateKey(now);
  const points = (db.geolocationPoints || []).filter((p) => {
    const d = db.attendanceDays.find((a) => a.id === p.attendanceDayId);
    return d?.date === today;
  });

  const last = points.at(-1);
  if (last && now.getTime() - new Date(last.recordedAt).getTime() < 1500) {
    points[points.length - 1] = point;
  } else {
    points.push(point);
  }

  db.geolocationPoints = points.slice(-MAX_TRACKING_POINTS);
  await writeDb(db);

  return NextResponse.json({ ok: true, point, count: db.geolocationPoints.length });
}

export async function PATCH(request: Request) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Не авторизован" }, { status: 401 });
  if (session.systemRole !== "admin") {
    return NextResponse.json({ error: "Недостаточно прав" }, { status: 403 });
  }

  const body = await request.json().catch(() => ({}));
  const employeeId = String(body.employeeId || "").trim();
  const db = await readDb();
  const employee = db.employees.find((e) => e.id === employeeId && e.isActive);
  if (!employee) {
    return NextResponse.json({ error: "Сотрудник не найден" }, { status: 400 });
  }

  db.trackingEmployeeId = employee.id;
  await writeDb(db);
  const snapshot = await getTrackingSnapshot();
  return NextResponse.json({ ok: true, snapshot });
}

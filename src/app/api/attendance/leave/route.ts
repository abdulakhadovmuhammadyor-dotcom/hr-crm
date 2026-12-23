import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { readDb, writeDb, dateKey } from "@/lib/db";
import type { LeaveReason, EmployeeStatus } from "@/lib/types";

const allowed: LeaveReason[] = ["lunch", "client_visit", "personal", "end_of_day"];

export async function POST(request: Request) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Не авторизован" }, { status: 401 });

  const body = await request.json().catch(() => ({}));
  const reason = body.reason as LeaveReason;
  if (!allowed.includes(reason)) {
    return NextResponse.json({ error: "Выберите причину выхода" }, { status: 400 });
  }

  const db = await readDb();
  const now = new Date();
  const today = dateKey(now);
  const day = db.attendanceDays.find((d) => d.employeeId === session.id && d.date === today);
  if (!day) return NextResponse.json({ error: "Сначала отметьте приход" }, { status: 400 });
  if (day.checkOutAt) return NextResponse.json({ error: "Рабочий день уже завершён" }, { status: 400 });

  const last = db.statusEvents
    .filter((e) => e.employeeId === session.id && e.attendanceDayId === day.id)
    .sort((a, b) => a.startedAt.localeCompare(b.startedAt))
    .at(-1);

  if (!last || last.status !== "in_office") {
    return NextResponse.json({ error: "Выйти можно только из статуса «В офисе»" }, { status: 400 });
  }

  // close previous event
  last.endedAt = now.toISOString();

  const nextStatus: EmployeeStatus = reason === "end_of_day" ? "not_at_work" : "out_of_office";

  db.statusEvents.push({
    id: `evt-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    employeeId: session.id,
    attendanceDayId: day.id,
    status: nextStatus,
    reason,
    startedAt: now.toISOString(),
    endedAt: reason === "end_of_day" ? now.toISOString() : null,
  });

  if (reason === "end_of_day") {
    day.checkOutAt = now.toISOString();
    const mins = Math.max(0, Math.round((new Date(day.checkOutAt).getTime() - new Date(day.checkInAt).getTime()) / 60000));
    day.workMinutes = mins;
  }

  await writeDb(db);

  const messages: Record<string, string> = {
    lunch: "Статус: вне офиса (обед).",
    client_visit: "Статус: вне офиса (выезд на заявку).",
    personal: "Статус: вне офиса (личное).",
    end_of_day: "Рабочий день завершён. Хорошего вечера!",
  };

  return NextResponse.json({ ok: true, message: messages[reason] });
}

import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { readDb, writeDb, dateKey, calcLate } from "@/lib/db";

export async function POST() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Не авторизован" }, { status: 401 });

  const db = await readDb();
  const now = new Date();
  const today = dateKey(now);

  const existing = db.attendanceDays.find(
    (d) => d.employeeId === session.id && d.date === today,
  );
  if (existing) {
    return NextResponse.json({ error: "Приход на сегодня уже отмечен" }, { status: 400 });
  }

  const { isLate, lateMinutes } = calcLate(now);
  const dayId = `att-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

  db.attendanceDays.push({
    id: dayId,
    employeeId: session.id,
    date: today,
    checkInAt: now.toISOString(),
    checkOutAt: null,
    isLate,
    lateMinutes,
    workMinutes: 0,
  });

  db.statusEvents.push({
    id: `evt-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    employeeId: session.id,
    attendanceDayId: dayId,
    status: "in_office",
    reason: "check_in",
    startedAt: now.toISOString(),
    endedAt: null,
  });

  await writeDb(db);

  return NextResponse.json({
    ok: true,
    message: isLate
      ? `Приход отмечен. Опоздание: ${lateMinutes} мин.`
      : "Приход отмечен вовремя.",
  });
}

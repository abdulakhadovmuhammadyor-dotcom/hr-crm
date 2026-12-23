import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { readDb, writeDb, dateKey } from "@/lib/db";

export async function POST() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Не авторизован" }, { status: 401 });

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

  if (!last || last.status !== "out_of_office") {
    return NextResponse.json({ error: "Вы и так не отмечены как «вне офиса»" }, { status: 400 });
  }

  last.endedAt = now.toISOString();
  db.statusEvents.push({
    id: `evt-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    employeeId: session.id,
    attendanceDayId: day.id,
    status: "in_office",
    reason: "back_to_office",
    startedAt: now.toISOString(),
    endedAt: null,
  });

  await writeDb(db);
  return NextResponse.json({ ok: true, message: "Статус: в офисе." });
}

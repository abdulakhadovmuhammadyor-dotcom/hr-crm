import { promises as fs } from "fs";
import path from "path";
import { seedData } from "@/data/seed";
import type { DbShape, Employee } from "@/lib/types";

const DATA_DIR = path.join(process.cwd(), "data");
const DATA_FILE = path.join(DATA_DIR, "db.json");

async function ensureDb(): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  try {
    await fs.access(DATA_FILE);
  } catch {
    await fs.writeFile(DATA_FILE, JSON.stringify(seedData, null, 2), "utf-8");
  }
}

function migrate(db: DbShape): DbShape {
  // Мягкая миграция для старых локальных данных.
  db.employees = (db.employees || []).map((e: any) => ({ ...e, isActive: e.isActive ?? true }));
  db.workplaces = db.workplaces || [];
  db.clients = (db.clients || []).map((c: any) => ({
    ...c,
    company: c.company ?? "",
    email: c.email ?? "",
    address: c.address ?? "",
    lat: typeof c.lat === "number" ? c.lat : 41.3111,
    lng: typeof c.lng === "number" ? c.lng : 69.2797,
    notes: c.notes ?? "",
  }));
  db.requests = (db.requests || []).map((r: any) => ({
    ...r,
    title: r.title ?? "Заявка",
    description: r.description ?? "",
    assigneeEmployeeId: r.assigneeEmployeeId ?? null,
    dueDate: r.dueDate ?? null,
    createdAt: r.createdAt || new Date().toISOString(),
    status: r.status === "cancelled" ? "new" : (r.status ?? "new"),
  }));
  db.attendanceDays = db.attendanceDays || [];
  db.statusEvents = db.statusEvents || [];
  db.officePlanFile = db.officePlanFile ?? null;
  db.officePlanUpdatedAt = db.officePlanUpdatedAt ?? null;
  db.trackingEmployeeId = db.trackingEmployeeId ?? "emp-1";
  db.geolocationPoints = db.geolocationPoints || [];
  return db;
}

export async function readDb(): Promise<DbShape> {
  await ensureDb();
  const raw = await fs.readFile(DATA_FILE, "utf-8");
  const parsed = JSON.parse(raw) as DbShape;
  const migrated = migrate(parsed);
  return migrated;
}

export async function writeDb(data: DbShape): Promise<void> {
  await ensureDb();
  const tmp = DATA_FILE + ".tmp";
  await fs.writeFile(tmp, JSON.stringify(data, null, 2), "utf-8");
  await fs.rename(tmp, DATA_FILE);
}

export function safeEmployee(employee: Employee) {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { passwordHash, ...rest } = employee;
  return rest;
}

export type SafeEmployee = ReturnType<typeof safeEmployee>;

export function getWorkDayBounds(now: Date) {
  // Рабочий день считаем по локальному времени сервера/офиса.
  // Начало 09:00, опоздание после 09:05 (т.е. с 09:06).
  const start = new Date(now);
  start.setHours(9, 0, 0, 0);
  const lateAfter = new Date(now);
  lateAfter.setHours(9, 5, 59, 999);
  return { start, lateAfter };
}

export function dateKey(date: Date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function calcLate(checkInAt: Date) {
  const { start, lateAfter } = getWorkDayBounds(checkInAt);
  if (checkInAt <= lateAfter) {
    return { isLate: false, lateMinutes: 0 };
  }
  const diffMs = checkInAt.getTime() - start.getTime();
  const lateMinutes = Math.ceil(diffMs / 60000);
  return { isLate: true, lateMinutes };
}

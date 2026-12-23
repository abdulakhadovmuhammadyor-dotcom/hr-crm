import { readDb, dateKey } from "@/lib/db";
import { getEmployeeStatus } from "@/lib/status";
import type { DbShape, Employee } from "@/lib/types";

export interface OfficeMapDot {
  employeeId: string;
  fullName: string;
  roleTitle: string;
  workplaceName: string | null;
  zone: string | null;
  x: number;
  y: number;
  color: string;
  lastMarkAt: string;
}

export interface OfficeMapSnapshot {
  planUrl: string;
  updatedAt: string;
  inOfficeCount: number;
  dots: OfficeMapDot[];
  unplaced: { employeeId: string; fullName: string; lastMarkAt: string }[];
}

const DOT_COLORS = [
  "#1f6feb",
  "#e8590c",
  "#9c36b5",
  "#0ca678",
  "#d6336c",
  "#f08c00",
  "#4c6ef5",
  "#0b7285",
  "#ae3ec9",
  "#2f9e44",
];

function lastMarkAtFor(db: DbShape, employee: Employee, today: string): string {
  const day = db.attendanceDays.find(
    (d) => d.employeeId === employee.id && d.date === today,
  );
  if (!day) return new Date().toISOString();

  const events = db.statusEvents
    .filter((e) => e.employeeId === employee.id && e.attendanceDayId === day.id)
    .sort((a, b) => a.startedAt.localeCompare(b.startedAt));

  return events.at(-1)?.startedAt ?? day.checkInAt;
}

export function getOfficePlanUrl(db: DbShape, version?: string): string {
  const suffix = version ? `?v=${encodeURIComponent(version)}` : "";
  return db.officePlanFile
    ? `/api/office-map/plan${suffix}`
    : `/office-plan.svg${suffix}`;
}

export async function getOfficeMapSnapshot(now: Date = new Date()): Promise<OfficeMapSnapshot> {
  const db = await readDb();
  const today = dateKey(now);
  const dots: OfficeMapDot[] = [];
  const unplaced: OfficeMapSnapshot["unplaced"] = [];

  // Стабильные, разные цвета для сотрудников независимо от того, кто сейчас в офисе.
  const colorByEmployee = new Map<string, string>();
  db.employees
    .filter((e) => e.isActive)
    .slice()
    .sort((a, b) => a.id.localeCompare(b.id))
    .forEach((e, index) => {
      colorByEmployee.set(e.id, DOT_COLORS[index % DOT_COLORS.length]);
    });

  for (const employee of db.employees) {
    if (!employee.isActive) continue;
    // На мини-карте показываем только сотрудников со статусом «В офисе».
    if (getEmployeeStatus(db, employee.id, now).status !== "in_office") continue;

    const lastMarkAt = lastMarkAtFor(db, employee, today);
    const workplace = employee.workplaceId
      ? db.workplaces.find((w) => w.id === employee.workplaceId)
      : undefined;

    if (!workplace) {
      unplaced.push({ employeeId: employee.id, fullName: employee.fullName, lastMarkAt });
      continue;
    }

    dots.push({
      employeeId: employee.id,
      fullName: employee.fullName,
      roleTitle: employee.roleTitle,
      workplaceName: workplace.name,
      zone: workplace.zone,
      x: workplace.x,
      y: workplace.y,
      color: colorByEmployee.get(employee.id) || DOT_COLORS[0],
      lastMarkAt,
    });
  }

  const planVersion = db.officePlanFile
    ? String(db.officePlanUpdatedAt || db.officePlanFile)
    : undefined;

  return {
    planUrl: getOfficePlanUrl(db, planVersion),
    updatedAt: now.toISOString(),
    inOfficeCount: dots.length + unplaced.length,
    dots,
    unplaced,
  };
}

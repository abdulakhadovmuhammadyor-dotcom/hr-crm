import { readDb, dateKey } from "@/lib/db";
import { getEmployeeStatus } from "@/lib/status";
import type { AttendanceDay, DbShape, GeoPoint } from "@/lib/types";
import {
  MAX_TRACKING_POINTS,
  type TrackingSnapshot,
} from "@/lib/tracking-shared";

export { OFFICE_LOCATION, MAX_TRACKING_POINTS } from "@/lib/tracking-shared";
export type { TrackingSnapshot, TrackedEmployeeInfo } from "@/lib/tracking-shared";

/** Рабочий день открыт с отметки прихода и до «Конца дня». */
export function getActiveWorkday(db: DbShape, employeeId: string, now: Date): AttendanceDay | null {
  const today = dateKey(now);
  const day = db.attendanceDays.find(
    (d) => d.employeeId === employeeId && d.date === today,
  );
  if (!day || day.checkOutAt) return null;
  const status = getEmployeeStatus(db, employeeId, now);
  return status.status === "not_at_work" ? null : day;
}

function pointsForDay(db: DbShape, employeeId: string, day: AttendanceDay | null): GeoPoint[] {
  if (!day) return [];
  const points = (db.geolocationPoints || [])
    .filter((p) => {
      if (p.employeeId !== employeeId) return false;
      if (p.attendanceDayId !== day.id) return false;
      if (p.recordedAt < day.checkInAt) return false;
      if (day.checkOutAt && p.recordedAt > day.checkOutAt) return false;
      return true;
    })
    .sort((a, b) => a.recordedAt.localeCompare(b.recordedAt));
  return points.slice(-MAX_TRACKING_POINTS);
}

export async function getTrackingSnapshot(
  now: Date = new Date(),
  employeeId?: string,
): Promise<TrackingSnapshot> {
  const db = await readDb();
  const targetId = employeeId ?? db.trackingEmployeeId ?? null;
  const employee = targetId
    ? db.employees.find((e) => e.id === targetId && e.isActive)
    : undefined;

  if (!employee) {
    return {
      trackedEmployeeId: null,
      employee: null,
      date: dateKey(now),
      workdayStartedAt: null,
      workdayEndedAt: null,
      canTrackNow: false,
      status: "not_at_work",
      statusNote: "Сотрудник для слежения не выбран",
      points: [],
      lastPoint: null,
      updatedAt: now.toISOString(),
    };
  }

  const today = dateKey(now);
  const day = db.attendanceDays.find((d) => d.employeeId === employee.id && d.date === today);
  const activeDay = getActiveWorkday(db, employee.id, now);
  const status = getEmployeeStatus(db, employee.id, now);
  const points = pointsForDay(db, employee.id, day ?? null);
  const workplace = employee.workplaceId
    ? db.workplaces.find((w) => w.id === employee.workplaceId)
    : undefined;

  return {
    trackedEmployeeId: employee.id,
    employee: {
      id: employee.id,
      fullName: employee.fullName,
      roleTitle: employee.roleTitle,
      workplaceName: workplace?.name ?? null,
      zone: workplace?.zone ?? null,
    },
    date: today,
    workdayStartedAt: day?.checkInAt ?? null,
    workdayEndedAt: day?.checkOutAt ?? null,
    canTrackNow: Boolean(activeDay),
    status: status.status,
    statusNote: status.note,
    points,
    lastPoint: points.at(-1) ?? null,
    updatedAt: now.toISOString(),
  };
}

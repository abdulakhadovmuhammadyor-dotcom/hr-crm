import type { DbShape, EmployeeStatus, StatusEvent } from "@/lib/types";
import { dateKey } from "@/lib/db";

export interface CurrentStatus {
  status: EmployeeStatus;
  reason: StatusEvent["reason"];
  note: string;
  attendanceDayId: string | null;
}

const reasonLabels: Record<string, string> = {
  lunch: "Обед",
  client_visit: "Выезд на заявку",
  personal: "Личное",
  end_of_day: "Конец дня",
  check_in: "Приход отмечен",
  back_to_office: "Вернулся в офис",
  system: "Системно",
};

export function reasonLabel(reason: StatusEvent["reason"]) {
  if (!reason) return "—";
  return reasonLabels[reason] || reason;
}

export function getEmployeeStatus(
  db: DbShape,
  employeeId: string,
  now: Date = new Date(),
): CurrentStatus {
  const today = dateKey(now);
  const day = db.attendanceDays.find(
    (d) => d.employeeId === employeeId && d.date === today,
  );

  if (!day) {
    return {
      status: "not_at_work",
      reason: null,
      note: "Рабочий день не начат",
      attendanceDayId: null,
    };
  }

  const events = db.statusEvents
    .filter((e) => e.employeeId === employeeId && e.attendanceDayId === day.id)
    .sort((a, b) => a.startedAt.localeCompare(b.startedAt));

  const last = events[events.length - 1];
  if (!last) {
    return {
      status: "not_at_work",
      reason: null,
      note: "Нет отметок",
      attendanceDayId: day.id,
    };
  }

  let note = reasonLabel(last.reason);
  if (last.status === "in_office" && day.checkInAt) {
    const t = new Date(day.checkInAt).toLocaleTimeString("ru-RU", {
      hour: "2-digit",
      minute: "2-digit",
    });
    note = day.isLate ? `Пришёл в ${t} (опоздание ${day.lateMinutes} мин)` : `Пришёл в ${t}`;
  }
  if (last.status === "out_of_office") {
    note = reasonLabel(last.reason);
  }
  if (last.status === "not_at_work" && last.reason === "end_of_day") {
    note = "Рабочий день завершён";
  }

  return {
    status: last.status,
    reason: last.reason,
    note,
    attendanceDayId: day.id,
  };
}

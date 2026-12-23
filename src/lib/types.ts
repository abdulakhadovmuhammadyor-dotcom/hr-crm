export type SystemRole = "admin" | "employee";

export type EmployeeStatus = "not_at_work" | "out_of_office" | "in_office";

export type LeaveReason =
  | "lunch"
  | "client_visit"
  | "personal"
  | "end_of_day"
  | "check_in"
  | "back_to_office"
  | "system";

export type RequestStatus = "new" | "assigned" | "in_progress" | "done";

export interface Employee {
  id: string;
  fullName: string;
  roleTitle: string;
  login: string;
  passwordHash: string;
  phone: string;
  email: string;
  systemRole: SystemRole;
  workplaceId: string | null;
  isActive: boolean;
}

export interface Workplace {
  id: string;
  name: string;
  zone: string;
  x: number;
  y: number;
}

export interface Client {
  id: string;
  name: string;
  company: string;
  phone: string;
  email: string;
  address: string;
  lat: number;
  lng: number;
  notes: string;
}

export interface RequestItem {
  id: string;
  title: string;
  description: string;
  clientId: string;
  assigneeEmployeeId: string | null;
  status: RequestStatus;
  dueDate: string | null;
  createdAt: string;
}

export interface AttendanceDay {
  id: string;
  employeeId: string;
  date: string; // YYYY-MM-DD
  checkInAt: string; // ISO
  checkOutAt: string | null;
  isLate: boolean;
  lateMinutes: number;
  workMinutes: number;
}

export interface StatusEvent {
  id: string;
  employeeId: string;
  attendanceDayId: string | null;
  status: EmployeeStatus;
  reason: LeaveReason | null;
  startedAt: string;
  endedAt: string | null;
  comment?: string;
}

export interface GeoPoint {
  id: string;
  employeeId: string;
  attendanceDayId: string;
  lat: number;
  lng: number;
  accuracy: number | null;
  recordedAt: string; // ISO
}

export interface DbShape {
  employees: Employee[];
  workplaces: Workplace[];
  clients: Client[];
  requests: RequestItem[];
  attendanceDays: AttendanceDay[];
  statusEvents: StatusEvent[];
  officePlanFile?: string | null;
  officePlanUpdatedAt?: string | null;
  trackingEmployeeId?: string | null;
  geolocationPoints?: GeoPoint[];
}

export interface SessionUser {
  id: string;
  login: string;
  fullName: string;
  systemRole: SystemRole;
}

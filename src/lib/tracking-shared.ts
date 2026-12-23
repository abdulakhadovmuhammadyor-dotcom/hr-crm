export const OFFICE_LOCATION = {
  lat: 41.3111,
  lng: 69.2797,
  label: "Офис веб-студии",
};

export const MAX_TRACKING_POINTS = 500;

export interface TrackedEmployeeInfo {
  id: string;
  fullName: string;
  roleTitle: string;
  workplaceName: string | null;
  zone: string | null;
}

export interface TrackingSnapshot {
  trackedEmployeeId: string | null;
  employee: TrackedEmployeeInfo | null;
  date: string;
  workdayStartedAt: string | null;
  workdayEndedAt: string | null;
  canTrackNow: boolean;
  status: "not_at_work" | "out_of_office" | "in_office";
  statusNote: string;
  points: import("@/lib/types").GeoPoint[];
  lastPoint: import("@/lib/types").GeoPoint | null;
  updatedAt: string;
}

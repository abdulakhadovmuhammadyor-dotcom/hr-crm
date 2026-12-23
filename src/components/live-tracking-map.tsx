"use client";

import { useEffect, useMemo, useState } from "react";
import { MapContainer, Marker, Polyline, Popup, TileLayer, useMap } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import type { GeoPoint } from "@/lib/types";

type Props = {
  points: GeoPoint[];
  lastPoint: GeoPoint | null;
  employeeName: string;
  office: { lat: number; lng: number; label: string };
  follow: boolean;
  height?: number;
};

function FollowPosition({ point, follow }: { point: GeoPoint | null; follow: boolean }) {
  const map = useMap();
  useEffect(() => {
    if (!follow || !point) return;
    map.flyTo([point.lat, point.lng], Math.max(map.getZoom(), 15), { duration: 0.6 });
  }, [follow, point?.recordedAt, point?.lat, point?.lng, map]);
  return null;
}

function pointIcon() {
  return L.divIcon({
    className: "geo-live-marker",
    html: '<span class="geo-live-marker__dot"></span>',
    iconSize: [24, 24],
    iconAnchor: [12, 12],
  });
}

function officeIcon() {
  return L.divIcon({
    className: "geo-office-marker",
    html: "<span>O</span>",
    iconSize: [28, 28],
    iconAnchor: [14, 14],
  });
}

export function LiveTrackingMap({
  points,
  lastPoint,
  employeeName,
  office,
  follow,
  height = 460,
}: Props) {
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);

  const positions = useMemo(
    () => points.map((p) => [p.lat, p.lng] as [number, number]),
    [points],
  );
  const center: [number, number] = lastPoint
    ? [lastPoint.lat, lastPoint.lng]
    : [office.lat, office.lng];

  if (!ready) {
    return (
      <div
        style={{
          height,
          borderRadius: 12,
          border: "1px solid var(--line)",
          background: "var(--map-stage)",
        }}
      />
    );
  }

  return (
    <div style={{ border: "1px solid var(--line)", borderRadius: 12, overflow: "hidden", height }}>
      <MapContainer
        center={center}
        zoom={lastPoint ? 15 : 13}
        style={{ height: "100%", width: "100%" }}
        scrollWheelZoom
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <FollowPosition point={lastPoint} follow={follow} />

        <Marker position={[office.lat, office.lng]} icon={officeIcon()}>
          <Popup>{office.label}</Popup>
        </Marker>

        {positions.length > 1 && (
          <Polyline positions={positions} pathOptions={{ color: "#4d94ff", weight: 4, opacity: 0.85 }} />
        )}

        {lastPoint && (
          <Marker position={[lastPoint.lat, lastPoint.lng]} icon={pointIcon()}>
            <Popup>
              <strong>{employeeName}</strong>
              <br />
              {new Date(lastPoint.recordedAt).toLocaleTimeString("ru-RU", {
                hour: "2-digit",
                minute: "2-digit",
                second: "2-digit",
              })}
              {lastPoint.accuracy !== null && ` · точность ±${lastPoint.accuracy} м`}
            </Popup>
          </Marker>
        )}
      </MapContainer>
    </div>
  );
}

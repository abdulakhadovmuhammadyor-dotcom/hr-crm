"use client";

import { useEffect, useMemo, useState } from "react";
import { MapContainer, TileLayer, Marker, useMapEvents } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

type Props = {
  value: { lat: number; lng: number } | null;
  onChange: (v: { lat: number; lng: number }) => void;
  height?: number;
};

const defaultCenter = { lat: 41.3111, lng: 69.2797 }; // Ташкент

function ClickHandler({ onChange }: { onChange: (v: { lat: number; lng: number }) => void }) {
  useMapEvents({
    click(e) {
      onChange({ lat: e.latlng.lat, lng: e.latlng.lng });
    },
  });
  return null;
}

export default function MapPicker({ value, onChange, height = 320 }: Props) {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    // Fix default marker icons in Leaflet when bundled.
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    delete (L.Icon.Default.prototype as any)._getIconUrl;
    L.Icon.Default.mergeOptions({
      iconRetinaUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
      iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
      shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
    });
    setReady(true);
  }, []);

  const center = useMemo(() => value || defaultCenter, [value]);

  return (
    <div style={{ border: "1px solid var(--line)", borderRadius: 12, overflow: "hidden" }}>
      <div style={{ height }}>
        {ready && (
          <MapContainer
            center={[center.lat, center.lng]}
            zoom={12}
            style={{ height: "100%", width: "100%" }}
            scrollWheelZoom={true}
          >
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />
            <ClickHandler onChange={onChange} />
            {value && <Marker position={[value.lat, value.lng]} />}
          </MapContainer>
        )}
      </div>
      <div style={{ padding: "8px 10px", fontSize: 12, color: "var(--muted)", background: "var(--surface-3)", borderTop: "1px solid var(--line-2)" }}>
        {value ? (
          <span>Выбрано: {value.lat.toFixed(5)}, {value.lng.toFixed(5)} (кликните по карте, чтобы изменить)</span>
        ) : (
          <span>Кликните по карте, чтобы поставить метку адреса клиента.</span>
        )}
      </div>
    </div>
  );
}

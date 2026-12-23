"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import dynamic from "next/dynamic";

const MapPicker = dynamic(() => import("@/components/map-picker"), { ssr: false });
const ClientLocationMap = dynamic(() => import("@/components/client-location-map"), { ssr: false });

export type ClientItem = {
  id: string;
  name: string;
  company: string;
  phone: string;
  address: string;
  lat: number;
  lng: number;
  notes: string;
};

export function ClientsManager({
  initialClients,
  canManage,
}: {
  initialClients: ClientItem[];
  canManage: boolean;
}) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [company, setCompany] = useState("");
  const [point, setPoint] = useState<{ lat: number; lng: number } | null>(null);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{ type: "ok" | "err"; text: string } | null>(null);
  const [selectedId, setSelectedId] = useState<string>(initialClients[0]?.id || "");

  const selected = initialClients.find((c) => c.id === selectedId) || initialClients[0] || null;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setMessage(null);
    if (!point) {
      setMessage({ type: "err", text: "Поставьте точку на карте." });
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/clients", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, phone, address, company, lat: point.lat, lng: point.lng }),
      });
      const data = await res.json();
      if (!res.ok) {
        setMessage({ type: "err", text: data.error || "Ошибка" });
        return;
      }
      setMessage({ type: "ok", text: "Клиент добавлен." });
      setName("");
      setPhone("");
      setAddress("");
      setCompany("");
      setPoint(null);
      router.refresh();
    } catch {
      setMessage({ type: "err", text: "Ошибка сети" });
    } finally {
      setLoading(false);
    }
  }

  return (
    <div style={{ display: "grid", gridTemplateColumns: "minmax(0, 1.2fr) minmax(0, 0.8fr)", gap: 20 }}>
      <div className="card" style={{ padding: 20 }}>
        <h2 style={{ margin: "0 0 14px 0", fontSize: 18, fontWeight: 800 }}>Список клиентов</h2>
        <div style={{ overflowX: "auto" }}>
          <table className="table">
            <thead>
              <tr>
                <th>Имя</th>
                <th>Телефон</th>
                <th>Адрес</th>
                <th>Карта</th>
              </tr>
            </thead>
            <tbody>
              {initialClients.map((c) => (
                <tr key={c.id} onClick={() => setSelectedId(c.id)} style={{ cursor: "pointer", background: selected?.id === c.id ? "var(--surface-selected)" : undefined }}>
                  <td style={{ fontWeight: 600 }}>{c.name}</td>
                  <td>{c.phone}</td>
                  <td className="muted">{c.address}</td>
                  <td className="muted">{c.lat.toFixed(4)}, {c.lng.toFixed(4)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {selected && (
          <div style={{ marginTop: 18 }}>
            <div style={{ fontSize: 14, fontWeight: 700, marginBottom: 8 }}>Клиент на карте: {selected.name}</div>
            <ClientLocationMap lat={selected.lat} lng={selected.lng} label={`${selected.name} — ${selected.address}`} />
          </div>
        )}
      </div>

      <div className="card" style={{ padding: 20 }}>
        <h2 style={{ margin: "0 0 6px 0", fontSize: 18, fontWeight: 800 }}>Новый клиент</h2>
        <p className="muted" style={{ margin: "0 0 14px 0", fontSize: 14 }}>
          Имя, телефон и адрес. Адрес можно уточнить точкой на карте.
        </p>

        {!canManage ? (
          <p className="muted" style={{ margin: 0, fontSize: 14 }}>Добавлять клиентов может только админ.</p>
        ) : (
          <form onSubmit={submit}>
            <div style={{ marginBottom: 12 }}>
              <label className="label">Имя</label>
              <input className="input" value={name} onChange={(e) => setName(e.target.value)} required />
            </div>
            <div style={{ marginBottom: 12 }}>
              <label className="label">Компания (необязательно)</label>
              <input className="input" value={company} onChange={(e) => setCompany(e.target.value)} />
            </div>
            <div style={{ marginBottom: 12 }}>
              <label className="label">Телефон</label>
              <input className="input" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+998 ..." required />
            </div>
            <div style={{ marginBottom: 12 }}>
              <label className="label">Адрес (текстом)</label>
              <input className="input" value={address} onChange={(e) => setAddress(e.target.value)} placeholder="Ташкент, ..." required />
            </div>
            <div style={{ marginBottom: 12 }}>
              <label className="label">Адрес на карте</label>
              <MapPicker value={point} onChange={setPoint} />
            </div>

            {message && <div className={message.type === "ok" ? "success-text" : "error-text"} style={{ marginBottom: 10 }}>{message.text}</div>}
            <button className="btn btn-primary" type="submit" disabled={loading}>
              {loading ? "Сохраняем..." : "Добавить клиента"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

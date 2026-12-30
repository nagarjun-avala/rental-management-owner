"use client";
import "leaflet/dist/leaflet.css";
import L from "leaflet";
import { useEffect, useRef } from "react";
import { CITY_CENTRES } from "./cities";

const TILE_URL = process.env.NEXT_PUBLIC_MAP_TILE_URL || "https://tile.openstreetmap.org/{z}/{x}/{y}.png";
const ATTRIBUTION =
  process.env.NEXT_PUBLIC_MAP_ATTRIBUTION || '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors';
const INDIA: [number, number] = [21.0, 78.9];

export type Pin = { latitude: number; longitude: number };

const round6 = (n: number) => Math.round(n * 1e6) / 1e6;

/**
 * Leaflet map where the owner drops (click) or drags a pin. Browser only (loaded with next/dynamic, ssr: false).
 * flyTo: bump with a pin to move the map there (e.g. "Use my location").
 */
export default function PinMap({ pin, onChange, flyTo, city }: { pin: Pin | null; onChange: (p: Pin) => void; flyTo?: { pin: Pin; n: number }; city?: string }) {
  const el = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map | null>(null);
  const marker = useRef<L.Marker | null>(null);
  const change = useRef(onChange);
  useEffect(() => {
    change.current = onChange;
  }, [onChange]);

  useEffect(() => {
    if (!el.current || map.current) return;
    const m = L.map(el.current, { scrollWheelZoom: false });
    L.tileLayer(TILE_URL, { attribution: ATTRIBUTION, maxZoom: 19 }).addTo(m);
    const centre = city ? CITY_CENTRES[city.trim().toLowerCase()] : undefined;
    if (pin) m.setView([pin.latitude, pin.longitude], 16);
    else if (centre) m.setView(centre, 12);
    else m.setView(INDIA, 5);
    m.on("click", (e: L.LeafletMouseEvent) => change.current({ latitude: round6(e.latlng.lat), longitude: round6(e.latlng.lng) }));
    map.current = m;
    return () => {
      m.remove();
      map.current = null;
      marker.current = null;
    };
    // First view only.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Keep the marker where the pin is.
  useEffect(() => {
    const m = map.current;
    if (!m) return;
    if (!pin) {
      marker.current?.remove();
      marker.current = null;
      return;
    }
    if (!marker.current) {
      const icon = L.divIcon({ className: "hl-drop-pin", html: "<span></span>", iconSize: [28, 28], iconAnchor: [14, 28] });
      marker.current = L.marker([pin.latitude, pin.longitude], { draggable: true, icon, keyboard: true, title: "Your home" }).addTo(m);
      marker.current.on("dragend", () => {
        const ll = marker.current!.getLatLng();
        change.current({ latitude: round6(ll.lat), longitude: round6(ll.lng) });
      });
    } else marker.current.setLatLng([pin.latitude, pin.longitude]);
  }, [pin]);

  // Typed a city before placing a pin: move there.
  useEffect(() => {
    const centre = city ? CITY_CENTRES[city.trim().toLowerCase()] : undefined;
    if (centre && map.current && !marker.current) map.current.setView(centre, 12);
  }, [city]);

  useEffect(() => {
    if (flyTo && map.current) map.current.setView([flyTo.pin.latitude, flyTo.pin.longitude], 17);
  }, [flyTo]);

  return <div ref={el} className="hl-map h-full w-full" role="region" aria-label="Map: click to place your home's pin" />;
}

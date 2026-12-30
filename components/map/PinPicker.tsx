"use client";
import dynamic from "next/dynamic";
import { useState } from "react";
import { CrosshairIcon, Trash2Icon } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { Pin } from "./PinMap";

const PinMap = dynamic(() => import("./PinMap"), { ssr: false, loading: () => <div className="h-full w-full animate-pulse bg-muted" aria-hidden="true" /> });

/**
 * "Pin on map" for the property form. Tenants see the pin rounded to about 1 km (an area circle, never the spot),
 * and homes with a pin show up in map search.
 */
export function PinPicker({ pin, onChange, city }: { pin: Pin | null; onChange: (p: Pin | null) => void; city?: string }) {
  const [flyTo, setFlyTo] = useState<{ pin: Pin; n: number }>();
  const [locErr, setLocErr] = useState<string | null>(null);

  function useMyLocation() {
    setLocErr(null);
    if (!navigator.geolocation) return setLocErr("This browser can't share your location.");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const p = { latitude: Math.round(pos.coords.latitude * 1e6) / 1e6, longitude: Math.round(pos.coords.longitude * 1e6) / 1e6 };
        onChange(p);
        setFlyTo((f) => ({ pin: p, n: (f?.n ?? 0) + 1 }));
      },
      () => setLocErr("Couldn't get your location. Click the map instead."),
      { enableHighAccuracy: true, timeout: 10000 },
    );
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <div className="text-[13px] font-semibold text-foreground/85">Pin on map</div>
          <div className="text-[12.5px] text-muted-foreground">
            Click the map (or drag the pin) to mark the home. Tenants only see the area, about 1 km wide, and find it in map search.
          </div>
        </div>
        <div className="flex gap-2">
          <Button type="button" size="sm" variant="outline" onClick={useMyLocation}><CrosshairIcon /> Use my location</Button>
          {pin && <Button type="button" size="sm" variant="ghost" onClick={() => onChange(null)}><Trash2Icon /> Remove pin</Button>}
        </div>
      </div>
      <div className="h-[300px] overflow-hidden rounded-xl border">
        <PinMap pin={pin} onChange={onChange} flyTo={flyTo} city={city} />
      </div>
      <div className="text-[12.5px] text-muted-foreground" aria-live="polite">
        {locErr ?? (pin ? `Pinned at ${pin.latitude.toFixed(5)}, ${pin.longitude.toFixed(5)}` : "No pin yet. The home won't show in map search until it has one.")}
      </div>
    </div>
  );
}

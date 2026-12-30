"use client";
import { useState, type FormEvent } from "react";
import { FURNISHING, PROPERTY_TYPES, label, type PropertyDTO } from "@/contracts";
import { ApiError } from "@/lib/api";
import { ErrorText, Field } from "@/components/common";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FormSelect } from "@/components/form-select";
import { PinPicker } from "@/components/map/PinPicker";

const num = (v: FormDataEntryValue | null) => (v === null || v === "" ? undefined : Number(v));

export function PropertyForm({ initial, onSubmit, submitLabel }: { initial?: PropertyDTO; onSubmit: (body: Record<string, unknown>) => Promise<unknown>; submitLabel: string }) {
  const [err, setErr] = useState<unknown>(null);
  const [fe, setFe] = useState<Record<string, string[]>>({});
  const [busy, setBusy] = useState(false);
  const hadPin = initial?.latitude != null && initial?.longitude != null;
  const [cityHint, setCityHint] = useState(initial?.city);
  const [pin, setPin] = useState(hadPin ? { latitude: initial!.latitude!, longitude: initial!.longitude! } : null);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const body = {
      title: f.get("title"),
      type: f.get("type"),
      addressLine1: f.get("addressLine1"),
      addressLine2: f.get("addressLine2") || undefined,
      locality: f.get("locality"),
      city: f.get("city"),
      state: f.get("state"),
      pincode: f.get("pincode"),
      bedrooms: num(f.get("bedrooms")),
      bathrooms: num(f.get("bathrooms")),
      areaSqft: num(f.get("areaSqft")),
      floor: num(f.get("floor")),
      totalFloors: num(f.get("totalFloors")),
      furnishing: f.get("furnishing"),
      amenities: String(f.get("amenities") ?? "").split(",").map((s) => s.trim()).filter(Boolean),
      // No pin: leave it out on a new property; null removes the old one on an edit.
      latitude: pin ? pin.latitude : hadPin ? null : undefined,
      longitude: pin ? pin.longitude : hadPin ? null : undefined,
    };
    setBusy(true);
    setErr(null);
    setFe({});
    try {
      await onSubmit(body);
    } catch (e) {
      setErr(e);
      if (e instanceof ApiError) setFe(e.fieldErrors);
    } finally {
      setBusy(false);
    }
  }
  const v = initial;
  return (
    <form onSubmit={submit} className="flex flex-col gap-5">
      <div className="grid gap-4 md:grid-cols-2">
        <Field label="Property name" error={fe.title?.[0]} hint="For your reference, e.g. 'Lake View 402'">
          <Input name="title" required defaultValue={v?.title} />
        </Field>
        <Field label="Type" error={fe.type?.[0]}>
          <FormSelect name="type" defaultValue={v?.type ?? "APARTMENT"} options={PROPERTY_TYPES.map((t) => ({ value: t, label: label(t) }))} />
        </Field>
        <Field label="Address line 1" error={fe.addressLine1?.[0]} hint="Only shown to tenants after a lease is signed">
          <Input name="addressLine1" required defaultValue={v?.addressLine1} />
        </Field>
        <Field label="Address line 2" error={fe.addressLine2?.[0]}>
          <Input name="addressLine2" defaultValue={v?.addressLine2 ?? ""} />
        </Field>
        <Field label="Locality" error={fe.locality?.[0]}>
          <Input name="locality" required defaultValue={v?.locality} placeholder="Indiranagar" />
        </Field>
        <Field label="City" error={fe.city?.[0]}>
          <Input name="city" required defaultValue={v?.city} placeholder="Bengaluru" onBlur={(e) => setCityHint(e.target.value)} />
        </Field>
        <Field label="State" error={fe.state?.[0]}>
          <Input name="state" required defaultValue={v?.state} placeholder="Karnataka" />
        </Field>
        <Field label="PIN code" error={fe.pincode?.[0]}>
          <Input name="pincode" required inputMode="numeric" pattern="[1-9][0-9]{5}" defaultValue={v?.pincode} />
        </Field>
      </div>
      <PinPicker pin={pin} onChange={setPin} city={cityHint} />
      {(fe.latitude?.[0] || fe.longitude?.[0]) && <p className="text-sm text-bad-fg">{fe.latitude?.[0] ?? fe.longitude?.[0]}</p>}
      <div className="grid gap-4 sm:grid-cols-3 md:grid-cols-6">
        <Field label="Bedrooms" error={fe.bedrooms?.[0]}><Input name="bedrooms" type="number" min={0} required defaultValue={v?.bedrooms ?? 2} /></Field>
        <Field label="Bathrooms" error={fe.bathrooms?.[0]}><Input name="bathrooms" type="number" min={0} required defaultValue={v?.bathrooms ?? 2} /></Field>
        <Field label="Area (sq ft)" error={fe.areaSqft?.[0]}><Input name="areaSqft" type="number" min={1} defaultValue={v?.areaSqft ?? ""} /></Field>
        <Field label="Floor" error={fe.floor?.[0]}><Input name="floor" type="number" defaultValue={v?.floor ?? ""} /></Field>
        <Field label="Total floors" error={fe.totalFloors?.[0]}><Input name="totalFloors" type="number" min={0} defaultValue={v?.totalFloors ?? ""} /></Field>
        <Field label="Furnishing" error={fe.furnishing?.[0]}>
          <FormSelect name="furnishing" defaultValue={v?.furnishing ?? "SEMI_FURNISHED"} options={FURNISHING.map((t) => ({ value: t, label: label(t) }))} />
        </Field>
      </div>
      <Field label="Amenities" hint="Comma separated, e.g. Lift, Parking, Power backup" error={fe.amenities?.[0]}>
        <Input name="amenities" defaultValue={v?.amenities.join(", ")} />
      </Field>
      <ErrorText error={err} />
      <Button type="submit" disabled={busy}>{busy ? "Saving…" : submitLabel}</Button>
    </form>
  );
}

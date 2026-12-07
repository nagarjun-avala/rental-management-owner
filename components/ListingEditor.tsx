"use client";
import Link from "next/link";
import { useState, type FormEvent } from "react";
import { TENANT_PREFERENCES, formatINR, label, paiseToRupees, rupeesToPaise, type ListingDTO, type ListingKind, type PropertyDTO } from "@/contracts";
import { ApiError } from "@/lib/api";
import { BuildingArt, ButtonLink, Panel, Check, ErrorText, Field, Segmented } from "@/components/common";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FormSelect } from "@/components/form-select";
import { Textarea } from "@/components/ui/textarea";
import { ImageIcon } from "lucide-react";
import { Slider } from "@/components/ui/slider";

export type SubmitIntent = "draft" | "publish" | "save";

/**
 * "Add a listing" screen from the design, used for new and existing listings.
 * Real: everything except minimum score (Phase 4) and maintenance terms (Phase 3), shown disabled.
 */
export function ListingEditor({
  property,
  initial,
  initialKind = "RENT",
  onSubmit,
  mode,
}: {
  property: PropertyDTO;
  initial?: ListingDTO;
  initialKind?: ListingKind;
  onSubmit: (body: Record<string, unknown>, intent: SubmitIntent) => Promise<unknown>;
  mode: "create" | "edit";
}) {
  const r = (p: number | null | undefined) => (p == null ? "" : String(paiseToRupees(p)));
  const [kind, setKind] = useState<ListingKind>(initial?.kind ?? initialKind);
  const [title, setTitle] = useState(initial?.title ?? `${property.bedrooms} BHK, ${property.title}, ${property.locality}`);
  const [price, setPrice] = useState(r(initial ? (initial.kind === "RENT" ? initial.rentPaise : initial.salePricePaise) : null));
  const [err, setErr] = useState<unknown>(null);
  const [fe, setFe] = useState<Record<string, string[]>>({});
  const [busy, setBusy] = useState<SubmitIntent | null>(null);
  const canSell = property.type !== "PG_ROOM";

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const intent = ((e.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null)?.value as SubmitIntent | undefined ?? (mode === "edit" ? "save" : "draft");
    const f = new FormData(e.currentTarget);
    const money = (k: string) => rupeesToPaise(Number(f.get(k) || 0));
    const common = {
      title,
      description: String(f.get("description") ?? ""),
      availableFrom: f.get("availableFrom"),
      houseRules: String(f.get("houseRules") ?? "").split("\n").map((s) => s.trim()).filter(Boolean),
    };
    const body =
      kind === "RENT"
        ? {
            ...common,
            rentPaise: money("price"),
            depositPaise: money("deposit"),
            maintenancePaise: money("maintenance"),
            minLeaseMonths: Number(f.get("minLeaseMonths")),
            preferredTenants: f.get("preferredTenants"),
            petsAllowed: f.get("petsAllowed") === "on",
          }
        : { ...common, salePricePaise: money("price"), priceNegotiable: f.get("priceNegotiable") === "on" };
    setBusy(intent);
    setErr(null);
    setFe({});
    try {
      await onSubmit(mode === "create" ? { ...body, kind, propertyId: property.id } : body, intent);
    } catch (e) {
      setErr(e);
      if (e instanceof ApiError) setFe(e.fieldErrors);
    } finally {
      setBusy(null);
    }
  }

  const v = initial;
  const priceNum = Number(price || 0);
  return (
    <form onSubmit={submit} className="flex flex-wrap items-start gap-6">
      <div className="flex min-w-0 flex-[1.5_1_520px] flex-col gap-5">
        <Panel>
          <h2 className="font-display text-[16.5px] font-bold tracking-[-.02em]">The home</h2>
          <Field label="Listing title" error={fe.title?.[0]}>
            <Input name="title" required minLength={5} value={title} onChange={(e) => setTitle(e.target.value)} />
          </Field>
          <Field label="Address" hint="Only your locality is shown publicly. The full address is shared once you send a lease.">
            <Input value={`${property.addressLine1}${property.addressLine2 ? `, ${property.addressLine2}` : ""}, ${property.locality}, ${property.city}`} readOnly disabled />
          </Field>
          <div className="flex flex-wrap gap-3">
            <Field label="Bedrooms" className="flex-[1_1_120px]"><Input value={property.bedrooms} readOnly disabled /></Field>
            <Field label="Area, sq ft" className="flex-[1_1_120px]"><Input value={property.areaSqft?.toLocaleString("en-IN") ?? "—"} readOnly disabled /></Field>
            <Field label="Furnishing" className="flex-[1_1_160px]"><Input value={label(property.furnishing)} readOnly disabled /></Field>
          </div>
          <div className="flex flex-wrap items-center gap-3 rounded-xl border border-dashed p-3.5 text-sm text-muted-foreground">
            <ButtonLink href={`/properties/${property.id}`} variant="outline" className="bg-card text-foreground">
              <ImageIcon /> {property.photos.length ? "Manage photos" : "Add photos"}
            </ButtonLink>
            {property.photos.length ? `${property.photos.length} ${property.photos.length === 1 ? "photo" : "photos"} added. The first is the cover.` : "No photos yet. Listings with photos get far more enquiries."}
            <span className="w-full text-xs">To change the home&apos;s details, edit the property.</span>
          </div>
          <Field label="Description" error={fe.description?.[0]}>
            <Textarea name="description" rows={4} defaultValue={v?.description} placeholder="What makes this home good to live in? Light, layout, transport, neighbours…" />
          </Field>
        </Panel>

        <Panel>
          <h2 className="font-display text-[16.5px] font-bold tracking-[-.02em]">Price</h2>
          {mode === "create" ? (
            <Segmented
              className="self-start"
              value={kind}
              onChange={(k) => (k === "SALE" && !canSell ? undefined : setKind(k))}
              options={[{ value: "RENT", label: "For rent" }, ...(canSell ? [{ value: "SALE" as const, label: "For sale" }] : [])]}
            />
          ) : (
            <div className="text-sm text-muted-foreground">{kind === "RENT" ? "For rent" : "For sale"} · the listing type can&apos;t change after it is created.</div>
          )}
          <div className="flex flex-wrap gap-3">
            <Field label={kind === "RENT" ? "Monthly rent (₹)" : "Asking price (₹)"} className="flex-[1_1_160px]" error={(kind === "RENT" ? fe.rentPaise : fe.salePricePaise)?.[0]}>
              <Input name="price" type="number" min={1} required value={price} onChange={(e) => setPrice(e.target.value)} />
            </Field>
            {kind === "RENT" ? (
              <>
                <Field label="Security deposit (₹)" className="flex-[1_1_160px]" error={fe.depositPaise?.[0]}><Input name="deposit" type="number" min={0} required defaultValue={r(v?.depositPaise)} /></Field>
                <Field label="Maintenance (₹/month)" className="flex-[1_1_160px]" hint="0 if included" error={fe.maintenancePaise?.[0]}><Input name="maintenance" type="number" min={0} defaultValue={r(v?.maintenancePaise) || "0"} /></Field>
              </>
            ) : (
              <label className="flex flex-[1_1_160px] items-end pb-2.5"><Check name="priceNegotiable" defaultChecked={v?.priceNegotiable ?? true}>Price negotiable</Check></label>
            )}
            <Field label={kind === "RENT" ? "Available from" : "Possession from"} className="flex-[1_1_160px]" error={fe.availableFrom?.[0]}>
              <Input name="availableFrom" type="date" required defaultValue={v?.availableFrom ?? new Date().toISOString().slice(0, 10)} />
            </Field>
          </div>
        </Panel>

        <Panel>
          <h2 className="font-display text-[16.5px] font-bold tracking-[-.02em]">{kind === "RENT" ? "Tenant terms" : "Terms"}</h2>
          {kind === "RENT" && (
            <div className="opacity-70" title="Minimum score arrives with HomeTrust in Phase 4">
              <div className="mb-1.5 flex items-baseline justify-between gap-2"><span className="font-semibold">Minimum tenant score <span className="text-xs font-normal text-muted-foreground">· Phase 4</span></span><span className="font-display text-2xl font-bold">650</span></div>
              <Slider min={300} max={900} defaultValue={[650]} disabled className="my-2 w-full" aria-label="Minimum tenant score (available in Phase 4)" />
              <div className="flex justify-between text-xs text-muted-foreground"><span>300</span><span>Applicants below this see what they can do to qualify, like a guarantor</span><span>900</span></div>
            </div>
          )}
          {kind === "RENT" && (
            <div className="flex flex-wrap gap-3">
              <Field label="Minimum lease (months)" className="flex-[1_1_160px]" error={fe.minLeaseMonths?.[0]}><Input name="minLeaseMonths" type="number" min={1} max={60} defaultValue={v?.minLeaseMonths ?? 11} /></Field>
              <Field label="Preferred tenants" className="flex-[1_1_160px]" error={fe.preferredTenants?.[0]}>
                <FormSelect name="preferredTenants" defaultValue={v?.preferredTenants ?? "ANY"} options={TENANT_PREFERENCES.map((t) => ({ value: t, label: label(t) }))} />
              </Field>
            </div>
          )}
          {kind === "RENT" && (
            <div className="flex flex-wrap gap-3 opacity-70" title="Maintenance terms arrive in Phase 3">
              <Field label="Tenant-paid repairs credited, up to · Phase 3" className="flex-[1_1_220px]"><Input disabled value={priceNum ? `${formatINR(rupeesToPaise(priceNum * 0.3))} per lease (30% of one month's rent)` : "30% of one month's rent"} readOnly /></Field>
              <Field label="I will answer tickets within · Phase 3" className="flex-[1_1_220px]"><Input disabled value="24 hours, urgent within 4 hours" readOnly /></Field>
            </div>
          )}
          <Field label="House rules" hint="One per line" error={fe.houseRules?.[0]}>
            <Textarea name="houseRules" rows={3} defaultValue={v?.houseRules.join("\n")} placeholder={"No smoking indoors\nQuiet hours after 10 PM"} />
          </Field>
          {kind === "RENT" && <Check name="petsAllowed" defaultChecked={v?.petsAllowed ?? false}>Pets allowed</Check>}
        </Panel>
      </div>

      <aside className="sticky top-4 flex min-w-0 flex-[1_1_340px] flex-col gap-5">
        <div className="overflow-hidden rounded-2xl border bg-card">
          {property.photos[0] ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={property.photos[0].url} alt="" className="block h-[150px] w-full object-cover" />
          ) : (
            <BuildingArt seed={property.id} className="aspect-[16/9]" />
          )}
          <div className="flex flex-col gap-1.5 p-5">
            <div className="text-xs font-semibold uppercase tracking-[.1em] text-muted-foreground">Preview as tenants see it</div>
            <div className="text-[17px] font-semibold">{title || "Listing title"}</div>
            <div className="text-sm text-muted-foreground">{property.locality} · {property.areaSqft ? `${property.areaSqft.toLocaleString("en-IN")} sq ft · ` : ""}{label(property.furnishing)}</div>
            <div className="mt-1 font-display text-2xl font-bold">
              {priceNum ? formatINR(rupeesToPaise(priceNum)) : "₹—"}
              {kind === "RENT" && <span className="text-sm font-medium text-muted-foreground"> /month</span>}
            </div>
          </div>
        </div>
        <div className="flex flex-col gap-1.5 rounded-2xl bg-accent px-6 py-[22px] text-sm text-accent-foreground">
          <div className="text-base font-semibold">What tenants see</div>
          Title, price, deposit, photos, house rules and your locality are public. Your street address stays private until you send a lease.
        </div>
        <ErrorText error={err} />
        <div className="flex flex-wrap gap-2.5">
          {mode === "create" ? (
            <>
              <Button type="submit" value="draft" variant="outline" size="lg" className="flex-[1_1_140px] rounded-xl" disabled={!!busy}>{busy === "draft" ? "Saving…" : "Save draft"}</Button>
              <Button type="submit" value="publish" size="lg" className="flex-[1_1_140px] rounded-xl" disabled={!!busy}>{busy === "publish" ? "Publishing…" : "Publish listing"}</Button>
            </>
          ) : (
            <Button type="submit" value="save" size="lg" className="flex-1 rounded-xl" disabled={!!busy}>{busy ? "Saving…" : "Save changes"}</Button>
          )}
        </div>
      </aside>
    </form>
  );
}

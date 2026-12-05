"use client";
import Link from "next/link";
import { formatINR, label } from "@/contracts";
import { ButtonLink, Card, Empty, Page, PageTitle, Pill, toneFor } from "@/components/ui";
import { useMyListings } from "@/lib/queries";

export default function Listings() {
  const q = useMyListings();
  const items = q.data?.items ?? [];
  return (
    <Page>
      <PageTitle
        title="Listings"
        sub={`${items.filter((l) => l.status === "ACTIVE").length} live · ${items.filter((l) => l.status === "DRAFT").length} drafts`}
        action={<ButtonLink href="/listings/new">Add a listing</ButtonLink>}
      />
      {items.length ? (
        <Card className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] border-collapse text-sm">
              <thead>
                <tr className="text-left text-xs uppercase tracking-[.08em] text-muted">
                  <th className="px-7 py-3 font-semibold">Listing</th><th className="px-2 py-3 font-semibold">Type</th>
                  <th className="px-2 py-3 text-right font-semibold">Price</th><th className="px-2 py-3 text-right font-semibold">Enquiries</th>
                  <th className="px-7 py-3 text-right font-semibold">Status</th>
                </tr>
              </thead>
              <tbody>
                {items.map((l) => (
                  <tr key={l.id} className="border-t border-line">
                    <td className="px-7 py-3.5">
                      <Link href={`/listings/${l.id}`} className="font-semibold hover:text-tintfg">{l.title}</Link>
                      <div className="text-[13px] text-muted">{l.property.locality}, {l.property.city}</div>
                    </td>
                    <td className="px-2 py-3.5">{l.kind === "RENT" ? "Rent" : "Sale"}</td>
                    <td className="tabular whitespace-nowrap px-2 py-3.5 text-right">{l.kind === "RENT" ? `${formatINR(l.rentPaise ?? 0)}/mo` : formatINR(l.salePricePaise ?? 0)}</td>
                    <td className="tabular px-2 py-3.5 text-right">{l.enquiryCount}</td>
                    <td className="px-7 py-3.5 text-right">{l.takedown ? <Pill tone="bad">Taken down</Pill> : <Pill tone={toneFor(l.status)}>{label(l.status)}</Pill>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      ) : (
        <Empty>{q.isLoading ? "Loading…" : <>No listings yet. <Link href="/listings/new" className="font-semibold text-tintfg">Add your first listing</Link>.</>}</Empty>
      )}
    </Page>
  );
}

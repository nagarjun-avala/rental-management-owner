"use client";
import Link from "next/link";
import { formatINR, label } from "@/contracts";
import { ButtonLink, Panel, Empty, Page, PageTitle, Pill, toneFor } from "@/components/common";
import { useMyListings } from "@/lib/queries";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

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
        <Panel className="p-0">
          <Table className="w-full min-w-[680px]">
              <TableHeader>
                <TableRow className="text-xs uppercase tracking-[.08em] hover:bg-transparent [&>th]:text-muted-foreground">
                  <TableHead className="px-7 py-3 font-semibold">Listing</TableHead><TableHead className="px-2 py-3 font-semibold">Type</TableHead>
                  <TableHead className="px-2 py-3 text-right font-semibold">Price</TableHead><TableHead className="px-2 py-3 text-right font-semibold">Enquiries</TableHead>
                  <TableHead className="px-7 py-3 text-right font-semibold">Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {items.map((l) => (
                  <TableRow key={l.id}>
                    <TableCell className="px-7 py-3.5 whitespace-normal">
                      <Link href={`/listings/${l.id}`} className="font-semibold hover:text-accent-foreground">{l.title}</Link>
                      <div className="text-[13px] text-muted-foreground">{l.property.locality}, {l.property.city}</div>
                    </TableCell>
                    <TableCell className="px-2 py-3.5 whitespace-normal">{l.kind === "RENT" ? "Rent" : "Sale"}</TableCell>
                    <TableCell className="tabular whitespace-nowrap px-2 py-3.5 text-right">{l.kind === "RENT" ? `${formatINR(l.rentPaise ?? 0)}/mo` : formatINR(l.salePricePaise ?? 0)}</TableCell>
                    <TableCell className="tabular px-2 py-3.5 text-right whitespace-normal">{l.enquiryCount}</TableCell>
                    <TableCell className="px-7 py-3.5 text-right whitespace-normal">{l.takedown ? <Pill tone="bad">Taken down</Pill> : <Pill tone={toneFor(l.status)}>{label(l.status)}</Pill>}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
        </Panel>
      ) : (
        <Empty>{q.isLoading ? "Loading…" : <>No listings yet. <Link href="/listings/new" className="font-semibold text-accent-foreground">Add your first listing</Link>.</>}</Empty>
      )}
    </Page>
  );
}

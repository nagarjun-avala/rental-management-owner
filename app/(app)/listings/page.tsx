"use client";
import { RequireAuth } from "@/lib/auth";
import { PlusIcon } from "lucide-react";
import Link from "next/link";
import { formatINR, label } from "@/contracts";
import { ButtonLink, Panel, Empty, Page, PageTitle, Pill, toneFor, LoadingRows } from "@/components/common";
import { useMyListings } from "@/lib/queries";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

function ListingsView() {
  const q = useMyListings();
  const items = q.data?.items ?? [];
  return (
    <Page>
      <PageTitle
        eyebrow="Listings"
        title="Listings"
        sub={`${items.filter((l) => l.status === "ACTIVE").length} live · ${items.filter((l) => l.status === "DRAFT").length} drafts`}
        action={<ButtonLink href="/listings/new"><PlusIcon /> Add a listing</ButtonLink>}
      />
      {items.length ? (
        <Panel>
          <Table className="w-full min-w-[680px]">
              <TableHeader>
                <TableRow className="text-xs uppercase tracking-[.08em] hover:bg-transparent [&>th]:text-muted-foreground">
                  <TableHead >Listing</TableHead><TableHead className="">Type</TableHead>
                  <TableHead className="text-right">Price</TableHead><TableHead className="text-right">Enquiries</TableHead>
                  <TableHead className="text-right">Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {items.map((l) => (
                  <TableRow key={l.id}>
                    <TableCell className="whitespace-normal">
                      <Link href={`/listings/${l.id}`} className="font-semibold hover:text-accent-foreground">{l.title}</Link>
                      <div className="text-[13px] text-muted-foreground">{l.property.locality}, {l.property.city}</div>
                    </TableCell>
                    <TableCell className="whitespace-normal">{l.kind === "RENT" ? "Rent" : "Sale"}</TableCell>
                    <TableCell className="tabular whitespace-nowrap text-right">{l.kind === "RENT" ? `${formatINR(l.rentPaise ?? 0)}/mo` : formatINR(l.salePricePaise ?? 0)}</TableCell>
                    <TableCell className="tabular text-right whitespace-normal">{l.enquiryCount}</TableCell>
                    <TableCell className="text-right whitespace-normal">{l.takedown ? <Pill tone="bad">Taken down</Pill> : <Pill tone={toneFor(l.status)}>{label(l.status)}</Pill>}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
        </Panel>
      ) : (
        q.isLoading ? <LoadingRows /> : <Empty>{<>No listings yet. <Link href="/listings/new" className="font-semibold text-accent-foreground">Add your first listing</Link>.</>}</Empty>
      )}
    </Page>
  );
}

// Signed-in only. The gate sits in the page (not the layout) so Next can render and validate this segment.
export default function Listings() {
  return (
    <RequireAuth>
      <ListingsView />
    </RequireAuth>
  );
}

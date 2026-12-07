"use client";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import type { PropertyDTO } from "@/contracts";
import { PropertyForm } from "@/components/PropertyForm";
import { Panel, Page, PageTitle } from "@/components/common";
import { api } from "@/lib/api";

export default function NewProperty() {
  const router = useRouter();
  const qc = useQueryClient();
  return (
    <Page narrow>
      <PageTitle eyebrow="Properties / New property" title="Add property" sub="The home itself. You add photos and create a rent or sale listing next." />
      <Panel>
        <PropertyForm
          submitLabel="Save property"
          onSubmit={async (body) => {
            const p = await api<PropertyDTO>("/properties", { method: "POST", json: body });
            qc.invalidateQueries({ queryKey: ["properties"] });
            router.push(`/properties/${p.id}`);
          }}
        />
      </Panel>
    </Page>
  );
}

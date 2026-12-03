"use client";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import type { PropertyDTO } from "@/contracts";
import { PropertyForm } from "@/components/PropertyForm";
import { Card, Page, PageTitle } from "@/components/ui";
import { api } from "@/lib/api";

export default function NewProperty() {
  const router = useRouter();
  const qc = useQueryClient();
  return (
    <Page narrow>
      <PageTitle title="Add property" sub="The home itself. You add photos and create a rent or sale listing next." />
      <Card>
        <PropertyForm
          submitLabel="Save property"
          onSubmit={async (body) => {
            const p = await api<PropertyDTO>("/properties", { method: "POST", json: body });
            qc.invalidateQueries({ queryKey: ["properties"] });
            router.push(`/properties/${p.id}`);
          }}
        />
      </Card>
    </Page>
  );
}

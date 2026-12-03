import PropertyClient from "./PropertyClient";

export const instant = false;

export default async function PropertyPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <PropertyClient id={id} />;
}

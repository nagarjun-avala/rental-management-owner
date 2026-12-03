import LeaseClient from "./LeaseClient";

export const instant = false;

export default async function LeasePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <LeaseClient id={id} />;
}

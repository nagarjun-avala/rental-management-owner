"use client";
import { use } from "react";
import { MessagesView } from "@/components/messages";
import { RequireAuth } from "@/lib/auth";

export default function ConversationPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  return (
    <RequireAuth>
      <MessagesView activeId={id} otherSide="tenants and applicants" />
    </RequireAuth>
  );
}

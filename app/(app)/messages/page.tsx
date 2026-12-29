"use client";
import { MessagesView } from "@/components/messages";
import { RequireAuth } from "@/lib/auth";

export default function MessagesPage() {
  return (
    <RequireAuth>
      <MessagesView otherSide="tenants and applicants" />
    </RequireAuth>
  );
}

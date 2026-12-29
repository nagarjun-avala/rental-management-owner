"use client";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import type { ConversationDTO, MessageContactDTO, MessageDTO, MessagePageDTO } from "@/contracts";
import { api } from "./api";
import { useAuth } from "./auth";

/** Direct messages with the other side (contracts/messages.ts). Polls while open; no sockets. */
export const useConversations = () =>
  useQuery({ queryKey: ["conversations"], queryFn: () => api<{ items: ConversationDTO[] }>("/conversations"), refetchInterval: 15_000 });

export function useUnreadMessages() {
  const { user } = useAuth();
  return useQuery({ queryKey: ["conversations", "unread"], queryFn: () => api<{ count: number }>("/conversations/unread"), enabled: !!user, refetchInterval: 30_000 });
}

export const useContacts = (enabled: boolean) =>
  useQuery({ queryKey: ["conversations", "contacts"], queryFn: () => api<{ items: MessageContactDTO[] }>("/conversations/contacts"), enabled });

/** The latest page of a conversation (reading it marks it read). Older pages are fetched on demand. */
export const useMessages = (id: string) =>
  useQuery({ queryKey: ["conversation", id], queryFn: () => api<MessagePageDTO>(`/conversations/${id}/messages`), refetchInterval: 5_000 });

export const olderMessages = (id: string, before: string) => api<MessagePageDTO>(`/conversations/${id}/messages?before=${encodeURIComponent(before)}`);

export function useSendMessage(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: string) => api<MessageDTO>(`/conversations/${id}/messages`, { method: "POST", json: { body } }),
    onSuccess: (m) => {
      qc.setQueryData<MessagePageDTO>(["conversation", id], (p) => (p ? { ...p, items: [...p.items.filter((x) => x.id !== m.id), m] } : p));
      qc.invalidateQueries({ queryKey: ["conversations"] });
    },
  });
}

/** Opens (or creates) the conversation with someone and goes to it. */
export function useOpenConversation() {
  const router = useRouter();
  return useMutation({
    mutationFn: (userId: string) => api<ConversationDTO>("/conversations", { method: "POST", json: { userId } }),
    onSuccess: (c) => router.push(`/messages/${c.id}`),
  });
}

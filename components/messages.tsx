"use client";
import Link from "next/link";
import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { ArrowLeftIcon, MessageSquareIcon, PlusIcon, SendIcon } from "lucide-react";
import type { ConversationDTO, ConversationLinkDTO, MessageDTO } from "@/contracts";
import { MESSAGE_MAX_LENGTH } from "@/contracts";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Avatar, Empty, ErrorText, LoadingRows, Page, PageTitle, Panel } from "@/components/common";
import { olderMessages, useContacts, useConversations, useMessages, useOpenConversation, useSendMessage, useUnreadMessages } from "@/lib/messages";
import { cn } from "@/lib/utils";

const linkText = (links: ConversationLinkDTO[]) => links.map((l) => `${l.kind === "LEASE" ? "Lease" : "Enquiry"} · ${l.label}`).join(", ");

function when(s: string) {
  const d = new Date(s);
  const today = new Date().toDateString() === d.toDateString();
  return today ? d.toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" }) : d.toLocaleDateString("en-IN", { day: "numeric", month: "short" });
}
const stamp = (s: string) => new Date(s).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });

/** "Message owner" / "Message tenant": opens the conversation with that person. */
export function MessageButton({ userId, label = "Message", variant = "outline" }: { userId: string; label?: string; variant?: "outline" | "default" | "ghost" }) {
  const open = useOpenConversation();
  return (
    <span className="inline-flex flex-col gap-1">
      <Button type="button" variant={variant} disabled={open.isPending} onClick={() => open.mutate(userId)}>
        <MessageSquareIcon /> {label}
      </Button>
      {open.error && <ErrorText error={open.error} />}
    </span>
  );
}

function NewMessageDialog({ open, onOpenChange, otherSide }: { open: boolean; onOpenChange: (o: boolean) => void; otherSide: string }) {
  const contacts = useContacts(open);
  const start = useOpenConversation();
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>New message</DialogTitle>
          <DialogDescription>You can message {otherSide} you have a lease or an enquiry with.</DialogDescription>
        </DialogHeader>
        {contacts.isLoading ? (
          <LoadingRows rows={3} />
        ) : contacts.error ? (
          <ErrorText error={contacts.error} />
        ) : !contacts.data?.items.length ? (
          <Empty>No one to message yet.</Empty>
        ) : (
          <ul className="flex max-h-[360px] flex-col gap-1 overflow-y-auto">
            {contacts.data.items.map((c) => (
              <li key={c.userId}>
                <button
                  type="button"
                  disabled={start.isPending}
                  onClick={() => start.mutate(c.userId, { onSuccess: () => onOpenChange(false) })}
                  className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left hover:bg-muted"
                >
                  <Avatar name={c.name} size={38} />
                  <span className="min-w-0">
                    <span className="block font-semibold">{c.name}</span>
                    <span className="block truncate text-[13px] text-muted-foreground">{linkText(c.links)}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
        <ErrorText error={start.error} />
      </DialogContent>
    </Dialog>
  );
}

function ConversationList({ activeId }: { activeId?: string }) {
  const q = useConversations();
  if (q.isLoading) return <LoadingRows rows={4} />;
  if (q.error) return <ErrorText error={q.error} />;
  const items = q.data?.items ?? [];
  if (!items.length) return <Empty>No messages yet. Start one with “New message”.</Empty>;
  return (
    <ul className="flex flex-col gap-1">
      {items.map((c) => (
        <li key={c.id}>
          <Link
            href={`/messages/${c.id}`}
            aria-current={c.id === activeId ? "page" : undefined}
            className={cn("flex items-center gap-3 rounded-xl px-3 py-2.5 hover:bg-muted", c.id === activeId && "bg-muted")}
          >
            <Avatar name={c.other.name} size={40} />
            <span className="min-w-0 flex-1">
              <span className="flex items-baseline justify-between gap-2">
                <span className={cn("truncate", c.unread ? "font-bold" : "font-semibold")}>{c.other.name}</span>
                {c.lastMessage && <span className="shrink-0 text-xs text-muted-foreground">{when(c.lastMessage.createdAt)}</span>}
              </span>
              <span className="flex items-center justify-between gap-2">
                <span className={cn("truncate text-[13px]", c.unread ? "text-foreground" : "text-muted-foreground")}>
                  {c.lastMessage ? `${c.lastMessage.fromMe ? "You: " : ""}${c.lastMessage.body}` : linkText(c.links)}
                </span>
                {c.unread > 0 && (
                  <span className="grid h-5 min-w-5 shrink-0 place-items-center rounded-full bg-primary px-1.5 text-[11px] font-bold text-primary-foreground" aria-label={`${c.unread} unread`}>
                    {c.unread}
                  </span>
                )}
              </span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

function Bubble({ m }: { m: MessageDTO }) {
  return (
    <li className={cn("flex", m.fromMe ? "justify-end" : "justify-start")}>
      <div className={cn("max-w-[78%] rounded-2xl px-3.5 py-2", m.fromMe ? "rounded-br-md bg-primary text-primary-foreground" : "rounded-bl-md bg-muted")}>
        <div className="whitespace-pre-wrap break-words text-[15px]">{m.body}</div>
        <div className={cn("mt-0.5 text-right text-[11px]", m.fromMe ? "text-primary-foreground/75" : "text-muted-foreground")}>{stamp(m.createdAt)}</div>
      </div>
    </li>
  );
}

function Thread({ id }: { id: string }) {
  const q = useMessages(id);
  const send = useSendMessage(id);
  const [body, setBody] = useState("");
  const [older, setOlder] = useState<{ items: MessageDTO[]; cursor: string | null } | null>(null);
  const [loadingOlder, setLoadingOlder] = useState(false);
  const end = useRef<HTMLDivElement>(null);
  const latest = q.data?.items.at(-1)?.id;
  useEffect(() => {
    end.current?.scrollIntoView({ block: "end" });
  }, [latest]);

  if (q.isLoading) return <LoadingRows rows={5} />;
  if (q.error || !q.data) return <ErrorText error={q.error} />;
  const { conversation: c, items } = q.data;
  const cursor = older ? older.cursor : q.data.olderCursor;
  const all = [...(older?.items ?? []), ...items];

  async function loadOlder() {
    if (!cursor) return;
    setLoadingOlder(true);
    try {
      const p = await olderMessages(id, cursor);
      setOlder((o) => ({ items: [...p.items, ...(o?.items ?? [])], cursor: p.olderCursor }));
    } finally {
      setLoadingOlder(false);
    }
  }
  function submit() {
    const text = body.trim();
    if (!text || send.isPending) return;
    send.mutate(text, { onSuccess: () => setBody("") });
  }
  function onKey(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      submit();
    }
  }

  return (
    <div className="flex min-h-[60vh] flex-col">
      <Header c={c} />
      <div className="flex-1 overflow-y-auto py-4 lg:max-h-[calc(100vh-330px)]">
        {cursor && (
          <div className="pb-3 text-center">
            <Button type="button" variant="ghost" size="sm" disabled={loadingOlder} onClick={loadOlder}>Load earlier messages</Button>
          </div>
        )}
        {all.length ? (
          <ul className="flex flex-col gap-2">{all.map((m) => <Bubble key={m.id} m={m} />)}</ul>
        ) : (
          <p className="py-10 text-center text-sm text-muted-foreground">Say hello to {c.other.name}. Keep rent and repair records in their own pages; use messages for everything else.</p>
        )}
        <div ref={end} />
      </div>
      {c.canSend ? (
        <form className="flex flex-col gap-2 border-t pt-3" onSubmit={(e) => { e.preventDefault(); submit(); }}>
          <div className="flex items-end gap-2">
            <Textarea
              rows={1}
              value={body}
              maxLength={MESSAGE_MAX_LENGTH}
              onChange={(e) => setBody(e.target.value)}
              onKeyDown={onKey}
              placeholder={`Message ${c.other.name}…`}
              aria-label="Message"
              className="max-h-40 min-h-11"
            />
            <Button type="submit" size="icon" aria-label="Send" disabled={send.isPending || !body.trim()}>
              <SendIcon />
            </Button>
          </div>
          <ErrorText error={send.error} />
        </form>
      ) : (
        <p className="border-t pt-3 text-center text-sm text-muted-foreground">This account is closed, so it can&apos;t get messages.</p>
      )}
    </div>
  );
}

function Header({ c }: { c: ConversationDTO }) {
  return (
    <div className="flex items-center gap-3 border-b pb-3">
      <Link href="/messages" className="lg:hidden" aria-label="All messages"><ArrowLeftIcon className="size-5" /></Link>
      <Avatar name={c.other.name} size={40} />
      <div className="min-w-0">
        <div className="font-semibold">{c.other.name}</div>
        <div className="truncate text-[13px] text-muted-foreground">{linkText(c.links)}</div>
      </div>
    </div>
  );
}

/** The Messages page: conversations on the left, the open one on the right (one at a time on phones). */
export function MessagesView({ activeId, otherSide }: { activeId?: string; otherSide: string }) {
  const [newOpen, setNewOpen] = useState(false);
  return (
    <Page>
      <PageTitle
        title="Messages"
        sub={`Chat with ${otherSide} you have a lease or an enquiry with`}
        action={<Button type="button" onClick={() => setNewOpen(true)}><PlusIcon /> New message</Button>}
      />
      <div className="flex items-start gap-6">
        <Panel className={cn("w-full gap-2 lg:w-[340px] lg:shrink-0", activeId && "hidden lg:flex")}>
          <ConversationList activeId={activeId} />
        </Panel>
        <Panel className={cn("min-w-0 flex-1", !activeId && "hidden lg:flex")}>
          {activeId ? <Thread key={activeId} id={activeId} /> : <Empty>Pick a conversation, or start a new one.</Empty>}
        </Panel>
      </div>
      <NewMessageDialog open={newOpen} onOpenChange={setNewOpen} otherSide={otherSide} />
    </Page>
  );
}

/** Unread count next to "Messages" in the side menu. */
export function UnreadBadge() {
  const n = useUnreadMessages().data?.count ?? 0;
  if (!n) return null;
  return (
    <span className="ml-auto grid h-5 min-w-5 place-items-center rounded-full bg-primary px-1.5 text-[11px] font-bold text-primary-foreground" aria-label={`${n} unread`}>
      {n > 99 ? "99+" : n}
    </span>
  );
}

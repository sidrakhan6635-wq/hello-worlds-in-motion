import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { formatDistanceToNow } from "date-fns";
import { ArrowLeft, ImagePlus, Send, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import {
  decideMessageRequest,
  deleteConversationFromInbox,
  deleteSentMessage,
  fetchConversations,
  fetchDirectMessages,
  markThreadRead,
  sendDirectMessage,
} from "@/lib/messages-api";
import { uploadImageToMedia } from "@/lib/storage";
import { MediaImage } from "@/components/MediaImage";

export const Route = createFileRoute("/messages")({
  validateSearch: (search: Record<string, unknown>): { to: string | undefined } => ({
    to: typeof search["to"] === "string" && search["to"].length > 0 ? search["to"] : undefined,
  }),
  head: () => ({
    meta: [
      { title: "Messages — Hello App" },
      { name: "description", content: "1-on-1 text and photo messaging on Hello App." },
      { property: "og:title", content: "Messages — Hello App" },
      { property: "og:description", content: "1-on-1 text and photo messaging on Hello App." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: MessagesPage,
});

function MessagesPage() {
  const { to } = Route.useSearch();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<"chats" | "requests">("chats");
  const [activePeerId, setActivePeerId] = useState<string | null>(to ?? null);
  const [text, setText] = useState("");
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [chatToDelete, setChatToDelete] = useState<{ id: string; name: string } | null>(null);
  const [messageToDelete, setMessageToDelete] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (to) setActivePeerId(to);
  }, [to]);

  const convQuery = useQuery({
    queryKey: ["conversations", user?.id],
    queryFn: () => fetchConversations(user!.id),
    enabled: Boolean(user?.id),
  });

  const activePeer = convQuery.data?.find((c) => c.peer.id === activePeerId)?.peer ?? null;

  const threadQuery = useQuery({
    queryKey: ["chat-messages", user?.id, activePeerId],
    queryFn: () => fetchDirectMessages(user!.id, activePeerId!),
    enabled: Boolean(user?.id && activePeerId),
  });

  useEffect(() => {
    if (!user?.id || !activePeerId) return;
    markThreadRead(user.id, activePeerId).then(() => {
      queryClient.invalidateQueries({ queryKey: ["conversations", user.id] });
    });
  }, [user?.id, activePeerId, threadQuery.data?.length, queryClient]);

  useEffect(() => {
    if (!user?.id) return;
    const channel = supabase
      .channel(`hello-dm-${user.id}-${Math.random().toString(36).slice(2)}`)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "messages" }, () => {
        queryClient.invalidateQueries({ queryKey: ["conversations", user.id] });
        if (activePeerId) {
          queryClient.invalidateQueries({ queryKey: ["chat-messages", user.id, activePeerId] });
        }
      })
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [user?.id, activePeerId, queryClient]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [threadQuery.data?.length]);

  const sendMutation = useMutation({
    mutationFn: async () => {
      if (!user || !activePeerId) throw new Error("Select a conversation first.");
      let imageUrl: string | null = null;
      if (photoFile) {
        imageUrl = await uploadImageToMedia(user.id, "messages", photoFile);
      }
      await sendDirectMessage(user.id, activePeerId, text, imageUrl);
    },
    onSuccess: () => {
      setText("");
      setPhotoFile(null);
      if (photoPreview) URL.revokeObjectURL(photoPreview);
      setPhotoPreview(null);
      queryClient.invalidateQueries({ queryKey: ["chat-messages", user?.id, activePeerId] });
      queryClient.invalidateQueries({ queryKey: ["conversations", user?.id] });
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const deleteChatMutation = useMutation({
    mutationFn: (peerId: string) => deleteConversationFromInbox(user!.id, peerId),
    onSuccess: () => {
      toast.success("Chat deleted from your inbox");
      setChatToDelete(null);
      queryClient.invalidateQueries({ queryKey: ["conversations", user?.id] });
      queryClient.invalidateQueries({ queryKey: ["chat-messages", user?.id] });
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const deleteMessageMutation = useMutation({
    mutationFn: (messageId: string) => deleteSentMessage(user!.id, messageId),
    onSuccess: () => {
      toast.success("Message deleted");
      setMessageToDelete(null);
      queryClient.invalidateQueries({ queryKey: ["chat-messages", user?.id, activePeerId] });
      queryClient.invalidateQueries({ queryKey: ["conversations", user?.id] });
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const decideMutation = useMutation({
    mutationFn: (v: { peerId: string; status: "accepted" | "declined" }) =>
      decideMessageRequest(user!.id, v.peerId, v.status),
    onSuccess: (_d, v) => {
      toast.success(v.status === "accepted" ? "Request accepted — moved to Chats" : "Request declined");
      queryClient.invalidateQueries({ queryKey: ["conversations", user?.id] });
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const handlePickPhoto = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (photoPreview) URL.revokeObjectURL(photoPreview);
    setPhotoFile(file);
    setPhotoPreview(URL.createObjectURL(file));
  };

  const handleSend = (e: FormEvent) => {
    e.preventDefault();
    if (!text.trim() && !photoFile) return;
    sendMutation.mutate();
  };

  if (!user) {
    return (
      <div className="p-6 text-center space-y-4 mt-10">
        <h1 className="font-display text-xl font-extrabold text-foreground">Direct Messages</h1>
        <p className="text-sm text-muted-foreground">
          Sign in to chat 1-on-1 with friends via text and gallery photos.
        </p>
        <Button asChild className="rounded-full bg-hello-gradient text-primary-foreground shadow-fab px-8">
          <Link to="/auth">Sign In to Chat</Link>
        </Button>
      </div>
    );
  }

  if (activePeerId && activePeer) {
    const messages = threadQuery.data ?? [];
    return (
      <div className="flex flex-col h-[calc(100vh-8rem)]">
        <div className="flex items-center gap-2.5 border-b border-border bg-card px-3 py-2.5">
          <button
            type="button"
            onClick={() => setActivePeerId(null)}
            aria-label="Back to messages"
            className="rounded-full p-1.5 text-foreground hover:bg-muted"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>
          <Link
            to="/u/$username"
            params={{ username: activePeer.username }}
            className="flex items-center gap-2.5 min-w-0"
          >
            <MediaImage
              src={activePeer.avatar_url}
              alt={activePeer.display_name}
              fallbackText={activePeer.display_name}
              className="h-9 w-9 rounded-full object-cover shrink-0"
            />
            <div className="min-w-0">
              <p className="font-display text-sm font-bold text-foreground truncate">
                {activePeer.display_name}
              </p>
              <p className="text-[11px] text-muted-foreground truncate">@{activePeer.username}</p>
            </div>
          </Link>
        </div>

        <div className="flex-1 overflow-y-auto p-3.5 space-y-2.5">
          {messages.length === 0 ? (
            <p className="text-center text-xs text-muted-foreground py-12">
              Say Hello to {activePeer.display_name}! Send a text or photo below.
            </p>
          ) : (
            messages.map((m) => {
              const mine = m.sender_id === user.id;
              return (
                <div
                  key={m.id}
                  className={`flex items-center gap-1 ${mine ? "justify-end" : "justify-start"}`}
                >
                  {mine && (
                    <button
                      type="button"
                      onClick={() => setMessageToDelete(m.id)}
                      aria-label="Delete message"
                      className="rounded-full p-1.5 text-muted-foreground hover:bg-muted hover:text-destructive"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                  <div
                    className={`max-w-[78%] rounded-2xl px-3.5 py-2 space-y-1.5 ${
                      mine
                        ? "bg-hello-gradient text-primary-foreground rounded-br-sm"
                        : "bg-card border border-border text-foreground rounded-bl-sm"
                    }`}
                  >
                    {m.image_url && (
                      <MediaImage
                        src={m.image_url}
                        alt="Shared photo"
                        className="rounded-xl max-h-56 w-full object-cover"
                      />
                    )}
                    {m.content && <p className="text-sm leading-relaxed break-words">{m.content}</p>}
                    <p className={`text-[10px] ${mine ? "text-primary-foreground/75" : "text-muted-foreground"}`}>
                      {formatDistanceToNow(new Date(m.created_at), { addSuffix: true })}
                    </p>
                  </div>
                </div>
              );
            })
          )}
          <div ref={bottomRef} />
        </div>

        <AlertDialog
          open={messageToDelete !== null}
          onOpenChange={(open) => !open && setMessageToDelete(null)}
        >
          <AlertDialogContent className="max-w-[90vw] rounded-2xl sm:max-w-sm">
            <AlertDialogHeader>
              <AlertDialogTitle>Delete this message?</AlertDialogTitle>
              <AlertDialogDescription>
                It will be deleted permanently for both of you. This can't be undone.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel className="rounded-full">Cancel</AlertDialogCancel>
              <AlertDialogAction
                disabled={deleteMessageMutation.isPending}
                onClick={(e) => {
                  e.preventDefault();
                  if (messageToDelete) deleteMessageMutation.mutate(messageToDelete);
                }}
                className="rounded-full bg-destructive text-destructive-foreground hover:bg-destructive/90"
              >
                Delete
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>

        <div className="border-t border-border bg-card p-2.5 space-y-2">
          {photoPreview && (
            <div className="relative inline-block">
              <img src={photoPreview} alt="Attachment preview" className="h-20 w-20 rounded-xl object-cover" />
              <button
                type="button"
                onClick={() => {
                  setPhotoFile(null);
                  URL.revokeObjectURL(photoPreview);
                  setPhotoPreview(null);
                }}
                aria-label="Remove attachment"
                className="absolute -top-1.5 -right-1.5 rounded-full bg-foreground text-background p-0.5"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
          <form onSubmit={handleSend} className="flex items-center gap-2">
            <input ref={fileRef} type="file" accept="image/*" onChange={handlePickPhoto} className="hidden" />
            <Button
              type="button"
              size="icon"
              variant="ghost"
              onClick={() => fileRef.current?.click()}
              aria-label="Send photo from gallery"
              className="rounded-full text-primary shrink-0"
            >
              <ImagePlus className="h-5 w-5" />
            </Button>
            <Input
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Message..."
              className="rounded-full"
              maxLength={1000}
            />
            <Button
              type="submit"
              size="icon"
              disabled={(!text.trim() && !photoFile) || sendMutation.isPending}
              aria-label="Send message"
              className="rounded-full shrink-0 bg-hello-gradient text-primary-foreground"
            >
              <Send className="h-4 w-4" />
            </Button>
          </form>
        </div>
      </div>
    );
  }

  const all = convQuery.data ?? [];
  const requestCount = all.filter((c) => c.bucket === "requests").length;
  const conversations = all.filter((c) => c.bucket === tab);

  return (
    <div className="p-3.5 space-y-3">
      <h1 className="font-display text-lg font-extrabold text-foreground px-1">Messages</h1>
      <div role="tablist" aria-label="Message folders" className="grid grid-cols-2 gap-1 rounded-full bg-muted p-1">
        {(["chats", "requests"] as const).map((t) => (
          <button
            key={t}
            type="button"
            role="tab"
            aria-selected={tab === t}
            onClick={() => setTab(t)}
            className={`rounded-full py-2 text-sm font-bold transition-colors ${
              tab === t ? "bg-card text-primary shadow-sm" : "text-muted-foreground"
            }`}
          >
            {t === "chats" ? "Chats" : "Requests"}
            {t === "requests" && requestCount > 0 && (
              <span className="ml-1.5 rounded-full bg-primary px-1.5 text-[11px] text-primary-foreground">
                {requestCount}
              </span>
            )}
          </button>
        ))}
      </div>
      <div className="space-y-2">
        {tab === "requests" && conversations.length === 0 && (
          <p className="py-12 text-center text-xs text-muted-foreground">
            No message requests. Messages from people you don't follow show up here.
          </p>
        )}
        {conversations.map(({ peer, lastMessage, unreadCount }) => (
          <div
            key={peer.id}
            className="relative select-none rounded-2xl border border-border bg-card [-webkit-touch-callout:none]"
          >
          <button
            type="button"
            onClick={() => setActivePeerId(peer.id)}
            className={`w-full flex items-center gap-3 rounded-2xl p-3 text-left transition-colors hover:bg-brand-soft/40 ${
              tab === "chats" && lastMessage ? "pr-12" : ""
            }`}
          >
            <MediaImage
              src={peer.avatar_url}
              alt={peer.display_name}
              fallbackText={peer.display_name}
              className="h-12 w-12 rounded-full object-cover ring-2 ring-primary/20 shrink-0"
            />
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between gap-2">
                <span className="font-display text-sm font-bold text-foreground truncate">
                  {peer.display_name}
                </span>
                {lastMessage && (
                  <span className="text-[10px] text-muted-foreground shrink-0">
                    {formatDistanceToNow(new Date(lastMessage.created_at), { addSuffix: true })}
                  </span>
                )}
              </div>
              <p className="text-xs text-muted-foreground truncate mt-0.5">
                {lastMessage
                  ? lastMessage.content || (lastMessage.image_url ? "Sent a photo" : "")
                  : `Tap to chat with @${peer.username}`}
              </p>
            </div>
            {unreadCount > 0 && (
              <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1.5 text-[11px] font-bold text-primary-foreground">
                {unreadCount}
              </span>
            )}
          </button>
          {tab === "chats" && lastMessage && (
            <button
              type="button"
              onClick={() => setChatToDelete({ id: peer.id, name: peer.display_name })}
              aria-label={`Delete chat with ${peer.display_name}`}
              className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full p-2 text-muted-foreground hover:bg-muted hover:text-destructive"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          )}
          {tab === "requests" && (
            <div className="grid grid-cols-2 gap-2 px-3 pb-3">
              <Button
                size="sm"
                disabled={decideMutation.isPending}
                onClick={() => decideMutation.mutate({ peerId: peer.id, status: "accepted" })}
                className="rounded-full bg-hello-gradient text-primary-foreground"
              >
                Accept
              </Button>
              <Button
                size="sm"
                variant="outline"
                disabled={decideMutation.isPending}
                onClick={() => decideMutation.mutate({ peerId: peer.id, status: "declined" })}
                className="rounded-full"
              >
                Decline
              </Button>
            </div>
          )}
          </div>
        ))}
      </div>
      <AlertDialog open={chatToDelete !== null} onOpenChange={(open) => !open && setChatToDelete(null)}>
        <AlertDialogContent className="max-w-[90vw] rounded-2xl sm:max-w-sm">
          <AlertDialogHeader>
            <AlertDialogTitle>Delete chat with {chatToDelete?.name}?</AlertDialogTitle>
            <AlertDialogDescription>
              This removes the whole conversation from your inbox. New messages will start a fresh chat.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="rounded-full">Cancel</AlertDialogCancel>
            <AlertDialogAction
              disabled={deleteChatMutation.isPending}
              onClick={(e) => {
                e.preventDefault();
                if (chatToDelete) deleteChatMutation.mutate(chatToDelete.id);
              }}
              className="rounded-full bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Delete Chat
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
            }

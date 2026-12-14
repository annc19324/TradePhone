"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import type { ChatMessage, ConversationSummary } from "@/lib/types";
import {
  formatRelativeTime,
  formatTimeShort,
  formatVnd,
} from "@/lib/validation";
import { uploadImageFile } from "@/lib/imageUploadClient";
import { useAuth } from "./AuthProvider";

interface ChatWorkspaceProps {
  initialConvId?: number | null;
  initialPhoneId?: number | null;
  compact?: boolean;
}

const USER_QUICK_PROMPTS = [
  "Máy này còn hàng không shop?",
  "Mình muốn thu cũ đổi mới sang máy này, shop định giá giúp mình nhé.",
  "Shop gửi thêm ảnh thực tế và thông tin pin giúp mình được không?",
];

export function ChatWorkspace({
  initialConvId = null,
  initialPhoneId = null,
  compact = false,
}: ChatWorkspaceProps) {
  const { user, refreshAuth } = useAuth();
  const isAdmin = user?.role === "admin";

  const [conversations, setConversations] = useState<ConversationSummary[]>([]);
  const [loadingConvs, setLoadingConvs] = useState(true);
  const [selectedConvId, setSelectedConvId] = useState<number | null>(
    initialConvId
  );
  const [searchConv, setSearchConv] = useState("");

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [activeConvDetail, setActiveConvDetail] =
    useState<ConversationSummary | null>(null);
  const [loadingMsgs, setLoadingMsgs] = useState(false);

  const [draft, setDraft] = useState("");
  const [pendingImage, setPendingImage] = useState<{
    id: string;
    url: string;
  } | null>(null);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState<string | null>(null);
  const [previewImgUrl, setPreviewImgUrl] = useState<string | null>(null);

  const [creatingGeneral, setCreatingGeneral] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const handledInitPhoneRef = useRef(false);
  const prevMsgCountRef = useRef(0);

  const loadConversations = useCallback(async () => {
    try {
      const res = await fetch("/api/conversations", { cache: "no-store" });
      if (!res.ok) return;
      const data = await res.json();
      const list = (data.conversations || []) as ConversationSummary[];
      setConversations(list);
      setSelectedConvId((current) => {
        if (current && list.some((c) => c.id === current)) return current;
        if (initialConvId && list.some((c) => c.id === initialConvId)) {
          return initialConvId;
        }
        return list[0]?.id ?? null;
      });
    } finally {
      setLoadingConvs(false);
    }
  }, [initialConvId]);

  // If navigated with ?phone=ID, auto-create/open conversation for that phone
  useEffect(() => {
    if (!user || isAdmin || !initialPhoneId || handledInitPhoneRef.current) {
      return;
    }
    handledInitPhoneRef.current = true;
    (async () => {
      try {
        const res = await fetch("/api/conversations", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ phoneId: initialPhoneId }),
        });
        const data = await res.json();
        if (res.ok && data.conversationId) {
          setSelectedConvId(data.conversationId);
        }
      } finally {
        await loadConversations();
      }
    })();
  }, [user, isAdmin, initialPhoneId, loadConversations]);

  useEffect(() => {
    if (!user) return;
    loadConversations();
    const timer = setInterval(() => {
      if (document.visibilityState === "visible") {
        loadConversations();
      }
    }, 5000);
    return () => clearInterval(timer);
  }, [user, loadConversations]);

  const loadMessages = useCallback(
    async (convId: number, silent = false) => {
      if (!silent) setLoadingMsgs(true);
      try {
        const res = await fetch(`/api/conversations/${convId}/messages`, {
          cache: "no-store",
        });
        if (!res.ok) return;
        const data = await res.json();
        const nextMsgs = (data.messages || []) as ChatMessage[];
        setMessages(nextMsgs);
        if (data.conversation) {
          setActiveConvDetail((prev) => ({
            ...data.conversation,
            lastMessageText: prev?.lastMessageText ?? null,
            lastMessageHasImage: prev?.lastMessageHasImage ?? false,
            lastSenderRole: prev?.lastSenderRole ?? null,
            unreadCount: 0,
          }));
        }
        // Clear unread badge in local list & navbar
        setConversations((prev) =>
          prev.map((c) => (c.id === convId ? { ...c, unreadCount: 0 } : c))
        );
        refreshAuth();
      } finally {
        if (!silent) setLoadingMsgs(false);
      }
    },
    [refreshAuth]
  );

  useEffect(() => {
    if (!selectedConvId) {
      setMessages([]);
      setActiveConvDetail(null);
      return;
    }
    prevMsgCountRef.current = 0;
    loadMessages(selectedConvId, false);

    const timer = setInterval(() => {
      if (document.visibilityState === "visible") {
        loadMessages(selectedConvId, true);
      }
    }, 2500);
    return () => clearInterval(timer);
  }, [selectedConvId, loadMessages]);

  useEffect(() => {
    if (messages.length > prevMsgCountRef.current) {
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }
    prevMsgCountRef.current = messages.length;
  }, [messages]);

  const handleStartGeneralChat = async () => {
    setCreatingGeneral(true);
    try {
      const res = await fetch("/api/conversations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          subject: "Tư vấn & Định giá Thu cũ đổi mới",
        }),
      });
      const data = await res.json();
      if (res.ok && data.conversationId) {
        await loadConversations();
        setSelectedConvId(data.conversationId);
      }
    } finally {
      setCreatingGeneral(false);
    }
  };

  const handleImagePick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = "";

    setSendError(null);
    setUploadingImage(true);
    try {
      const uploaded = await uploadImageFile(file);
      setPendingImage({ id: uploaded.id, url: uploaded.url });
    } catch (err) {
      setSendError(
        err instanceof Error ? err.message : "Không thể tải ảnh lên."
      );
    } finally {
      setUploadingImage(false);
    }
  };

  const handleSend = async (customText?: string) => {
    if (!selectedConvId) return;
    const text = (customText ?? draft).trim();
    if (!text && !pendingImage) return;

    setSending(true);
    setSendError(null);
    try {
      const res = await fetch(
        `/api/conversations/${selectedConvId}/messages`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            content: text,
            imageId: pendingImage?.id ?? null,
          }),
        }
      );
      const data = await res.json();
      if (!res.ok) {
        setSendError(data.error || "Không thể gửi tin nhắn.");
        return;
      }

      setDraft("");
      setPendingImage(null);
      if (data.message) {
        setMessages((prev) => [...prev, data.message]);
      }
      await loadConversations();
    } catch {
      setSendError("Lỗi kết nối khi gửi tin nhắn.");
    } finally {
      setSending(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const filteredConversations = conversations.filter((c) => {
    const q = searchConv.trim().toLowerCase();
    if (!q) return true;
    return [
      c.customer.fullName,
      c.customer.phone,
      c.customer.email,
      c.phone?.title || "",
      c.subject || "",
      c.lastMessageText || "",
    ]
      .join(" ")
      .toLowerCase()
      .includes(q);
  });

  const currentSummary =
    conversations.find((c) => c.id === selectedConvId) || activeConvDetail;

  return (
    <div
      className={`grid overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm lg:grid-cols-12 ${
        compact ? "h-[680px]" : "h-[calc(100vh-11rem)] min-h-[560px]"
      }`}
    >
      {/* Left Sidebar: Conversations List */}
      <aside
        className={`flex flex-col border-r border-slate-200 bg-slate-50/70 lg:col-span-4 ${
          selectedConvId ? "hidden lg:flex" : "flex"
        }`}
      >
        <div className="border-b border-slate-200 bg-white p-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 text-sm font-bold text-slate-950">
              <i className="fa-solid fa-inbox text-sky-600" aria-hidden="true" />
              <span>
                {isAdmin ? "Hội thoại khách hàng" : "Tin nhắn của bạn"}
              </span>
            </h2>
            {!isAdmin && (
              <button
                type="button"
                onClick={handleStartGeneralChat}
                disabled={creatingGeneral}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-slate-950 px-2.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-sky-600 disabled:opacity-60"
              >
                <i
                  className={`fa-solid ${
                    creatingGeneral ? "fa-spinner fa-spin" : "fa-plus"
                  } text-[10px]`}
                  aria-hidden="true"
                />
                <span>Tư vấn mới</span>
              </button>
            )}
          </div>

          <div className="relative mt-3">
            <i
              className="fa-solid fa-magnifying-glass pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-xs text-slate-400"
              aria-hidden="true"
            />
            <input
              type="text"
              value={searchConv}
              onChange={(e) => setSearchConv(e.target.value)}
              placeholder={
                isAdmin ? "Tìm tên, SĐT, mẫu máy..." : "Tìm cuộc trò chuyện..."
              }
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-xs text-slate-900 outline-none focus:border-sky-500 focus:bg-white"
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto">
          {loadingConvs ? (
            <div className="flex items-center justify-center py-12 text-slate-400">
              <i className="fa-solid fa-spinner fa-spin text-lg" aria-hidden="true" />
            </div>
          ) : filteredConversations.length === 0 ? (
            <div className="px-5 py-12 text-center">
              <i
                className="fa-solid fa-comments text-3xl text-slate-300"
                aria-hidden="true"
              />
              <p className="mt-3 text-xs font-semibold text-slate-700">
                {isAdmin
                  ? "Chưa có tin nhắn nào từ khách hàng"
                  : "Chưa có cuộc trò chuyện nào"}
              </p>
              {!isAdmin && (
                <p className="mt-1 text-xs text-slate-500">
                  Nhấn &ldquo;Tư vấn mới&rdquo; hoặc chọn một điện thoại để bắt
                  đầu trao đổi.
                </p>
              )}
            </div>
          ) : (
            <div className="divide-y divide-slate-200/70">
              {filteredConversations.map((conv) => {
                const active = conv.id === selectedConvId;
                return (
                  <button
                    key={conv.id}
                    type="button"
                    onClick={() => setSelectedConvId(conv.id)}
                    className={`flex w-full cursor-pointer items-start gap-3 px-4 py-3.5 text-left transition-colors ${
                      active
                        ? "bg-sky-50/90 border-l-2 border-l-sky-600"
                        : "hover:bg-white"
                    }`}
                  >
                    <div className="relative h-11 w-11 shrink-0 overflow-hidden rounded-xl border border-slate-200 bg-slate-950 text-sky-400">
                      {conv.phone?.coverImageUrl ? (
                        <img
                          src={conv.phone.coverImageUrl}
                          alt={conv.phone.title}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center">
                          <i
                            className={`fa-solid ${
                              isAdmin ? "fa-user" : "fa-arrows-rotate"
                            } text-sm`}
                            aria-hidden="true"
                          />
                        </div>
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate text-xs font-bold text-slate-950">
                          {isAdmin
                            ? conv.customer.fullName
                            : conv.phone?.title ||
                              conv.subject ||
                              "Tư vấn & Trade-in"}
                        </span>
                        <span className="shrink-0 font-mono text-[10px] text-slate-400">
                          {formatRelativeTime(conv.lastMessageAt)}
                        </span>
                      </div>

                      {isAdmin && (
                        <div className="mt-0.5 flex items-center gap-2 font-mono text-[11px] text-sky-700">
                          <span>{conv.customer.phone}</span>
                          {conv.phone && (
                            <span className="truncate text-slate-400">
                              • {conv.phone.title}
                            </span>
                          )}
                        </div>
                      )}

                      <div className="mt-1 flex items-center justify-between gap-2">
                        <p className="truncate text-xs text-slate-500">
                          {conv.lastMessageText
                            ? conv.lastMessageText
                            : conv.lastMessageHasImage
                            ? "[Hình ảnh]"
                            : "Bắt đầu cuộc trò chuyện"}
                        </p>
                        {conv.unreadCount > 0 && (
                          <span className="inline-flex min-w-5 shrink-0 items-center justify-center rounded-full bg-sky-600 px-1.5 py-0.5 font-mono text-[10px] font-bold text-white">
                            {conv.unreadCount}
                          </span>
                        )}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </aside>

      {/* Right Pane: Active Chat */}
      <section
        className={`flex flex-col bg-white lg:col-span-8 ${
          selectedConvId ? "flex" : "hidden lg:flex"
        }`}
      >
        {!selectedConvId || !currentSummary ? (
          <div className="flex flex-1 flex-col items-center justify-center px-6 text-center">
            <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
              <i className="fa-solid fa-comments text-2xl" aria-hidden="true" />
            </span>
            <h3 className="mt-4 text-base font-bold text-slate-900">
              Chọn một cuộc trò chuyện
            </h3>
            <p className="mt-1 max-w-sm text-xs text-slate-500">
              {isAdmin
                ? "Chọn khách hàng ở danh sách bên trái để xem thông tin liên hệ và phản hồi tin nhắn."
                : "Chọn cuộc trò chuyện bên trái hoặc tạo tư vấn mới để nhắn tin trực tiếp với TradePhone."}
            </p>
            {!isAdmin && (
              <button
                type="button"
                onClick={handleStartGeneralChat}
                disabled={creatingGeneral}
                className="mt-4 inline-flex cursor-pointer items-center gap-2 rounded-xl bg-slate-950 px-4 py-2.5 text-xs font-semibold text-white hover:bg-sky-600"
              >
                <i className="fa-solid fa-plus" aria-hidden="true" />
                <span>Bắt đầu tư vấn Trade-in</span>
              </button>
            )}
          </div>
        ) : (
          <>
            {/* Chat Header */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-4 py-3.5">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setSelectedConvId(null)}
                  aria-label="Quay lại danh sách"
                  className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-slate-200 text-slate-600 lg:hidden"
                >
                  <i className="fa-solid fa-arrow-left text-xs" aria-hidden="true" />
                </button>

                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-950 text-sky-400">
                  <i
                    className={`fa-solid ${
                      isAdmin ? "fa-user" : "fa-headset"
                    } text-sm`}
                    aria-hidden="true"
                  />
                </span>

                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm font-bold text-slate-950">
                      {isAdmin
                        ? currentSummary.customer.fullName
                        : "Admin TradePhone"}
                    </h3>
                    {!isAdmin && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                        <i className="fa-solid fa-circle-check text-[9px]" aria-hidden="true" />
                        Chính thức
                      </span>
                    )}
                  </div>
                  {isAdmin ? (
                    <div className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-slate-500">
                      <a
                        href={`tel:${currentSummary.customer.phone}`}
                        className="font-mono font-medium text-sky-700 hover:underline"
                      >
                        <i className="fa-solid fa-phone mr-1 text-[10px]" aria-hidden="true" />
                        {currentSummary.customer.phone}
                      </a>
                      <span>
                        <i className="fa-solid fa-envelope mr-1 text-[10px]" aria-hidden="true" />
                        {currentSummary.customer.email}
                      </span>
                    </div>
                  ) : (
                    <div className="text-xs text-slate-500">
                      {currentSummary.subject || "Hỗ trợ mua bán & thu cũ đổi mới"}
                    </div>
                  )}
                </div>
              </div>

              {currentSummary.phone && (
                <Link
                  href={`/phones/${currentSummary.phone.id}`}
                  className="flex items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 transition-colors hover:border-sky-400 hover:bg-sky-50/50"
                >
                  {currentSummary.phone.coverImageUrl && (
                    <img
                      src={currentSummary.phone.coverImageUrl}
                      alt={currentSummary.phone.title}
                      className="h-9 w-9 rounded-lg object-cover"
                    />
                  )}
                  <div className="max-w-[200px]">
                    <div className="truncate text-xs font-bold text-slate-900">
                      {currentSummary.phone.title}
                    </div>
                    <div className="font-mono text-[11px] font-semibold text-sky-700">
                      {formatVnd(currentSummary.phone.price)}
                    </div>
                  </div>
                  <i
                    className="fa-solid fa-arrow-up-right-from-square text-[10px] text-slate-400"
                    aria-hidden="true"
                  />
                </Link>
              )}
            </div>

            {/* Messages Timeline */}
            <div className="tech-grid-light flex-1 overflow-y-auto px-4 py-5">
              {loadingMsgs ? (
                <div className="flex h-full items-center justify-center text-slate-400">
                  <i className="fa-solid fa-spinner fa-spin text-xl" aria-hidden="true" />
                </div>
              ) : messages.length === 0 ? (
                <div className="flex h-full flex-col items-center justify-center text-center">
                  <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-sky-50 text-sky-600">
                    <i className="fa-solid fa-paper-plane text-lg" aria-hidden="true" />
                  </span>
                  <p className="mt-3 text-sm font-semibold text-slate-800">
                    Bắt đầu cuộc trò chuyện
                  </p>
                  <p className="mt-1 max-w-sm text-xs text-slate-500">
                    {isAdmin
                      ? "Gửi tin nhắn chào hoặc báo giá cho khách hàng."
                      : "Gửi tin nhắn hoặc chụp ảnh chiếc điện thoại bạn muốn Trade-in để shop báo giá nhanh."}
                  </p>
                  {!isAdmin && (
                    <div className="mt-4 flex flex-wrap justify-center gap-2">
                      {USER_QUICK_PROMPTS.map((prompt) => (
                        <button
                          key={prompt}
                          type="button"
                          onClick={() => handleSend(prompt)}
                          className="cursor-pointer rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 shadow-xs transition-colors hover:border-sky-400 hover:text-sky-700"
                        >
                          {prompt}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              ) : (
                <div className="space-y-3">
                  {messages.map((msg) => {
                    const isMine =
                      (isAdmin && msg.senderRole === "admin") ||
                      (!isAdmin && msg.senderRole === "user");
                    return (
                      <div
                        key={msg.id}
                        className={`flex flex-col ${
                          isMine ? "items-end" : "items-start"
                        }`}
                      >
                        <div
                          className={`max-w-[82%] rounded-2xl px-3.5 py-2.5 shadow-xs sm:max-w-[70%] ${
                            isMine
                              ? "rounded-br-sm bg-slate-950 text-white"
                              : "rounded-bl-sm border border-slate-200 bg-white text-slate-900"
                          }`}
                        >
                          {!isMine && (
                            <div className="mb-1 text-[10px] font-bold uppercase tracking-wider text-sky-600">
                              {msg.senderRole === "admin"
                                ? "Admin TradePhone"
                                : msg.senderName}
                            </div>
                          )}

                          {msg.imageUrl && (
                            <img
                              src={msg.imageUrl}
                              alt="Ảnh đính kèm"
                              onClick={() => setPreviewImgUrl(msg.imageUrl)}
                              className="mb-2 max-h-60 cursor-zoom-in rounded-xl object-cover"
                            />
                          )}

                          {msg.content && (
                            <p className="whitespace-pre-wrap break-words text-sm leading-relaxed">
                              {msg.content}
                            </p>
                          )}

                          <div
                            className={`mt-1 flex items-center justify-end gap-1.5 font-mono text-[10px] ${
                              isMine ? "text-slate-400" : "text-slate-400"
                            }`}
                          >
                            <span>{formatTimeShort(msg.createdAt)}</span>
                            {isMine && (
                              <i
                                className={`fa-solid ${
                                  msg.isRead
                                    ? "fa-check-double text-sky-400"
                                    : "fa-check"
                                }`}
                                aria-hidden="true"
                              />
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                  <div ref={messagesEndRef} />
                </div>
              )}
            </div>

            {/* Composer */}
            <div className="border-t border-slate-200 bg-white p-3 sm:p-4">
              {sendError && (
                <div className="mb-2 rounded-lg bg-rose-50 px-3 py-1.5 text-xs text-rose-600">
                  <i className="fa-solid fa-circle-exclamation mr-1.5" aria-hidden="true" />
                  {sendError}
                </div>
              )}

              {pendingImage && (
                <div className="mb-2.5 inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 p-1.5 pr-3">
                  <img
                    src={pendingImage.url}
                    alt="Ảnh sắp gửi"
                    className="h-12 w-12 rounded-lg object-cover"
                  />
                  <span className="text-xs font-medium text-slate-600">
                    Ảnh đính kèm
                  </span>
                  <button
                    type="button"
                    onClick={() => setPendingImage(null)}
                    aria-label="Xóa ảnh đính kèm"
                    className="ml-1 cursor-pointer text-slate-400 hover:text-rose-600"
                  >
                    <i className="fa-solid fa-xmark" aria-hidden="true" />
                  </button>
                </div>
              )}

              <div className="flex items-end gap-2">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleImagePick}
                  className="hidden"
                />

                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={uploadingImage || sending}
                  title="Gửi hình ảnh"
                  className="flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-600 transition-colors hover:border-sky-400 hover:bg-sky-50 hover:text-sky-600 disabled:opacity-50"
                >
                  <i
                    className={`fa-solid ${
                      uploadingImage ? "fa-spinner fa-spin" : "fa-image"
                    } text-sm`}
                    aria-hidden="true"
                  />
                </button>

                <textarea
                  rows={1}
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder="Nhập tin nhắn... (Enter để gửi)"
                  className="max-h-28 flex-1 resize-none rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-950 outline-none transition-colors focus:border-sky-500 focus:bg-white"
                />

                <button
                  type="button"
                  onClick={() => handleSend()}
                  disabled={sending || (!draft.trim() && !pendingImage)}
                  className="flex h-11 shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-sky-600 px-4 text-sm font-semibold text-white transition-colors hover:bg-sky-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <i
                    className={`fa-solid ${
                      sending ? "fa-spinner fa-spin" : "fa-paper-plane"
                    } text-xs`}
                    aria-hidden="true"
                  />
                  <span className="hidden sm:inline">Gửi</span>
                </button>
              </div>
            </div>
          </>
        )}
      </section>

      {/* Lightbox for chat images */}
      {previewImgUrl && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/90 p-4"
          onClick={() => setPreviewImgUrl(null)}
        >
          <button
            type="button"
            onClick={() => setPreviewImgUrl(null)}
            aria-label="Đóng ảnh"
            className="absolute right-5 top-5 flex h-10 w-10 cursor-pointer items-center justify-center rounded-full bg-white/10 text-white"
          >
            <i className="fa-solid fa-xmark text-lg" aria-hidden="true" />
          </button>
          <img
            src={previewImgUrl}
            alt="Xem ảnh lớn"
            onClick={(e) => e.stopPropagation()}
            className="max-h-[88vh] max-w-[92vw] rounded-xl object-contain"
          />
        </div>
      )}
    </div>
  );
}

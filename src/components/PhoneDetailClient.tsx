"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { PhoneListing } from "@/lib/types";
import {
  formatRelativeTime,
  formatVnd,
  PHONE_STATUS_LABELS,
  TRADE_TYPE_LABELS,
} from "@/lib/validation";
import { useAuth } from "./AuthProvider";

interface PhoneDetailClientProps {
  phone: PhoneListing;
}

export function PhoneDetailClient({ phone }: PhoneDetailClientProps) {
  const router = useRouter();
  const { user } = useAuth();
  const [activeIndex, setActiveIndex] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [startingChat, setStartingChat] = useState(false);
  const [showAuthPrompt, setShowAuthPrompt] = useState(false);

  const images = phone.images;
  const activeImage = images[activeIndex] || null;

  const handlePrev = () => {
    if (images.length <= 1) return;
    setActiveIndex((prev) => (prev - 1 + images.length) % images.length);
  };

  const handleNext = () => {
    if (images.length <= 1) return;
    setActiveIndex((prev) => (prev + 1) % images.length);
  };

  const handleStartChat = async () => {
    if (!user) {
      setShowAuthPrompt(true);
      return;
    }

    if (user.role === "admin") {
      router.push("/admin?tab=messages");
      return;
    }

    setStartingChat(true);
    try {
      const res = await fetch("/api/conversations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phoneId: phone.id }),
      });
      const data = await res.json();
      if (res.ok && data.conversationId) {
        router.push(`/messages?conv=${data.conversationId}`);
      } else {
        router.push(`/messages?phone=${phone.id}`);
      }
    } finally {
      setStartingChat(false);
    }
  };

  const specItems = [
    { label: "Hãng sản xuất", value: phone.brand, icon: "fa-tag" },
    { label: "Tình trạng máy", value: phone.condition, icon: "fa-shield-halved" },
    { label: "Dung lượng", value: phone.storage || "Đang cập nhật", icon: "fa-hard-drive" },
    { label: "RAM", value: phone.ram || "Đang cập nhật", icon: "fa-microchip" },
    { label: "Màu sắc", value: phone.color || "Đang cập nhật", icon: "fa-palette" },
    {
      label: "Tình trạng Pin",
      value: phone.batteryHealth || "Đang cập nhật",
      icon: "fa-battery-three-quarters",
    },
    { label: "Bảo hành", value: phone.warranty || "Theo thỏa thuận", icon: "fa-award" },
    {
      label: "Phụ kiện kèm theo",
      value: phone.accessories || "Theo mô tả",
      icon: "fa-box-open",
    },
  ];

  const statusColor =
    phone.status === "available"
      ? "bg-emerald-50 text-emerald-700 border-emerald-200"
      : phone.status === "reserved"
      ? "bg-amber-50 text-amber-700 border-amber-200"
      : "bg-slate-100 text-slate-600 border-slate-200";

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
      {/* Breadcrumb */}
      <div className="mb-5 flex items-center justify-between">
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-sm font-medium text-slate-500 transition-colors hover:text-slate-950"
        >
          <i className="fa-solid fa-arrow-left text-xs" aria-hidden="true" />
          <span>Quay lại kho máy</span>
        </Link>

        <span className="font-mono text-xs text-slate-400">
          #TP-{String(phone.id).padStart(4, "0")} • Đăng{" "}
          {formatRelativeTime(phone.createdAt)}
        </span>
      </div>

      <div className="grid gap-8 lg:grid-cols-12">
        {/* Left: Image Gallery */}
        <div className="lg:col-span-7">
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white p-3">
            <div className="relative aspect-[4/3] overflow-hidden rounded-xl bg-slate-100">
              {activeImage ? (
                <img
                  src={activeImage.url}
                  alt={`${phone.title} - ảnh ${activeIndex + 1}`}
                  onClick={() => setLightboxOpen(true)}
                  className="h-full w-full cursor-zoom-in object-contain bg-slate-950/5"
                />
              ) : (
                <div className="flex h-full w-full flex-col items-center justify-center gap-2 text-slate-400">
                  <i
                    className="fa-solid fa-mobile-screen-button text-5xl"
                    aria-hidden="true"
                  />
                  <span className="font-mono text-xs">Chưa có ảnh sản phẩm</span>
                </div>
              )}

              {images.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={handlePrev}
                    aria-label="Ảnh trước"
                    className="absolute left-3 top-1/2 flex h-10 w-10 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-slate-950/75 text-white transition-colors hover:bg-slate-950"
                  >
                    <i className="fa-solid fa-chevron-left text-sm" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={handleNext}
                    aria-label="Ảnh tiếp theo"
                    className="absolute right-3 top-1/2 flex h-10 w-10 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-slate-950/75 text-white transition-colors hover:bg-slate-950"
                  >
                    <i className="fa-solid fa-chevron-right text-sm" aria-hidden="true" />
                  </button>
                </>
              )}

              {activeImage && (
                <button
                  type="button"
                  onClick={() => setLightboxOpen(true)}
                  className="absolute bottom-3 right-3 inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-slate-950/75 px-3 py-1.5 font-mono text-xs text-white backdrop-blur-sm hover:bg-slate-950"
                >
                  <i className="fa-solid fa-expand text-[11px]" aria-hidden="true" />
                  <span>
                    {activeIndex + 1}/{images.length}
                  </span>
                </button>
              )}
            </div>

            {images.length > 1 && (
              <div className="mt-3 grid grid-cols-5 gap-2 sm:grid-cols-6">
                {images.map((img, idx) => (
                  <button
                    key={img.id}
                    type="button"
                    onClick={() => setActiveIndex(idx)}
                    className={`aspect-square cursor-pointer overflow-hidden rounded-lg border-2 transition-all ${
                      idx === activeIndex
                        ? "border-sky-600 ring-2 ring-sky-600/20"
                        : "border-transparent opacity-70 hover:opacity-100"
                    }`}
                  >
                    <img
                      src={img.url}
                      alt={`Ảnh thu nhỏ ${idx + 1}`}
                      className="h-full w-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Description */}
          <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
            <h2 className="flex items-center gap-2 text-base font-bold text-slate-950">
              <i className="fa-solid fa-file-lines text-sky-600" aria-hidden="true" />
              <span>Mô tả chi tiết</span>
            </h2>
            {phone.description ? (
              <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-slate-600">
                {phone.description}
              </p>
            ) : (
              <p className="mt-3 text-sm text-slate-400">
                Liên hệ trực tiếp qua tin nhắn để nhận thêm hình ảnh, video test
                máy và báo giá thu cũ đổi mới chi tiết.
              </p>
            )}
          </div>
        </div>

        {/* Right: Pricing, CTA, Specs */}
        <div className="lg:col-span-5">
          <div className="sticky top-22 space-y-5">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-md bg-sky-50 px-2.5 py-1 font-mono text-xs font-bold uppercase text-sky-700">
                  {phone.brand}
                </span>
                <span
                  className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-semibold ${statusColor}`}
                >
                  <i
                    className={`fa-solid ${
                      phone.status === "available"
                        ? "fa-circle-check"
                        : phone.status === "reserved"
                        ? "fa-clock"
                        : "fa-ban"
                    } text-[11px]`}
                    aria-hidden="true"
                  />
                  {PHONE_STATUS_LABELS[phone.status]}
                </span>
                <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600">
                  <i className="fa-solid fa-arrows-rotate text-[10px] text-sky-600" aria-hidden="true" />
                  {TRADE_TYPE_LABELS[phone.tradeType]}
                </span>
              </div>

              <h1 className="mt-3 text-2xl font-bold tracking-tight text-slate-950">
                {phone.title}
              </h1>

              <div className="mt-4 rounded-xl bg-slate-950 p-4 text-white">
                <div className="text-xs font-medium uppercase tracking-wider text-slate-400">
                  Giá giao dịch
                </div>
                <div className="mt-1 font-mono text-3xl font-bold text-sky-400">
                  {formatVnd(phone.price)}
                </div>
                {phone.tradeNote && (
                  <div className="mt-2.5 flex items-start gap-2 rounded-lg border border-sky-500/30 bg-sky-500/10 px-3 py-2 text-xs text-sky-200">
                    <i
                      className="fa-solid fa-arrows-rotate mt-0.5 text-sky-400"
                      aria-hidden="true"
                    />
                    <span>{phone.tradeNote}</span>
                  </div>
                )}
              </div>

              {/* Action buttons */}
              <div className="mt-5 space-y-2.5">
                {user?.role === "admin" ? (
                  <Link
                    href={`/admin?edit=${phone.id}`}
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-sky-600 px-5 py-3.5 text-sm font-semibold text-white transition-colors hover:bg-sky-700"
                  >
                    <i className="fa-solid fa-pen-to-square" aria-hidden="true" />
                    <span>Chỉnh sửa sản phẩm này</span>
                  </Link>
                ) : (
                  <button
                    type="button"
                    onClick={handleStartChat}
                    disabled={startingChat}
                    className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-sky-600 px-5 py-3.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-sky-700 disabled:opacity-60"
                  >
                    <i
                      className={`fa-solid ${
                        startingChat ? "fa-spinner fa-spin" : "fa-comments"
                      }`}
                      aria-hidden="true"
                    />
                    <span>
                      {startingChat
                        ? "Đang mở hội thoại..."
                        : "Nhắn tin trao đổi / Trade máy"}
                    </span>
                  </button>
                )}

                {showAuthPrompt && !user && (
                  <div className="rounded-xl border border-sky-200 bg-sky-50 p-4">
                    <div className="flex items-start gap-2.5">
                      <i
                        className="fa-solid fa-lock mt-0.5 text-sky-600"
                        aria-hidden="true"
                      />
                      <div className="flex-1 text-xs text-slate-700">
                        <p className="font-semibold text-slate-900">
                          Cần tài khoản để nhắn tin trực tiếp
                        </p>
                        <p className="mt-1 text-slate-600">
                          Bạn có thể xem mọi sản phẩm miễn phí. Để nhắn tin hỏi
                          máy hoặc báo giá Trade-in, vui lòng đăng nhập hoặc tạo
                          tài khoản nhanh.
                        </p>
                        <div className="mt-3 flex flex-wrap gap-2">
                          <Link
                            href={`/login?redirect=${encodeURIComponent(
                              `/messages?phone=${phone.id}`
                            )}`}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-slate-950 px-3.5 py-2 text-xs font-semibold text-white hover:bg-sky-600"
                          >
                            <i className="fa-solid fa-right-to-bracket" aria-hidden="true" />
                            <span>Đăng nhập</span>
                          </Link>
                          <Link
                            href={`/register?redirect=${encodeURIComponent(
                              `/messages?phone=${phone.id}`
                            )}`}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-100"
                          >
                            <i className="fa-solid fa-user-plus" aria-hidden="true" />
                            <span>Tạo tài khoản</span>
                          </Link>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Technical Specs */}
            <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
              <h2 className="flex items-center gap-2 text-base font-bold text-slate-950">
                <i className="fa-solid fa-microchip text-sky-600" aria-hidden="true" />
                <span>Thông số kỹ thuật</span>
              </h2>
              <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {specItems.map((spec) => (
                  <div
                    key={spec.label}
                    className="rounded-xl border border-slate-100 bg-slate-50/80 px-3.5 py-2.5"
                  >
                    <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-400">
                      <i
                        className={`fa-solid ${spec.icon} w-3.5 text-center text-sky-600`}
                        aria-hidden="true"
                      />
                      <span>{spec.label}</span>
                    </div>
                    <div className="mt-1 font-mono text-xs font-semibold text-slate-900">
                      {spec.value}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Lightbox */}
      {lightboxOpen && activeImage && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/92 p-4"
          onClick={() => setLightboxOpen(false)}
        >
          <button
            type="button"
            onClick={() => setLightboxOpen(false)}
            aria-label="Đóng xem ảnh lớn"
            className="absolute right-5 top-5 flex h-10 w-10 cursor-pointer items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20"
          >
            <i className="fa-solid fa-xmark text-lg" aria-hidden="true" />
          </button>

          {images.length > 1 && (
            <>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  handlePrev();
                }}
                aria-label="Ảnh trước"
                className="absolute left-4 top-1/2 flex h-11 w-11 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20"
              >
                <i className="fa-solid fa-chevron-left" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  handleNext();
                }}
                aria-label="Ảnh sau"
                className="absolute right-4 top-1/2 flex h-11 w-11 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20"
              >
                <i className="fa-solid fa-chevron-right" aria-hidden="true" />
              </button>
            </>
          )}

          <img
            src={activeImage.url}
            alt={phone.title}
            onClick={(e) => e.stopPropagation()}
            className="max-h-[88vh] max-w-[92vw] rounded-xl object-contain"
          />
        </div>
      )}
    </div>
  );
}

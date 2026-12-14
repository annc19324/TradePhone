"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { useAuth } from "@/components/AuthProvider";
import { ChatWorkspace } from "@/components/ChatWorkspace";

function MessagesContent() {
  const { user, loading } = useAuth();
  const searchParams = useSearchParams();
  const phoneParam = searchParams.get("phone");
  const convParam = searchParams.get("conv");

  const phoneId = phoneParam ? Number(phoneParam) : null;
  const convId = convParam ? Number(convParam) : null;

  const currentUrl =
    phoneParam
      ? `/messages?phone=${encodeURIComponent(phoneParam)}`
      : convParam
      ? `/messages?conv=${encodeURIComponent(convParam)}`
      : "/messages";

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center text-slate-400">
        <i className="fa-solid fa-spinner fa-spin text-2xl" aria-hidden="true" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="mx-auto flex min-h-[calc(100vh-11rem)] max-w-xl items-center px-4 py-12">
        <div className="w-full rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-950 text-sky-400">
            <i className="fa-solid fa-comments text-2xl" aria-hidden="true" />
          </div>
          <h1 className="mt-5 text-2xl font-bold tracking-tight text-slate-950">
            Đăng nhập để nhắn tin trực tiếp
          </h1>
          <p className="mt-2.5 text-sm leading-relaxed text-slate-500">
            Bạn có thể xem toàn bộ kho máy và thông số hoàn toàn miễn phí mà
            không cần tài khoản. Để nhắn tin hỏi tình trạng máy hoặc gửi ảnh
            định giá thu cũ đổi mới, vui lòng đăng nhập hoặc tạo tài khoản.
          </p>

          <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
            <Link
              href={`/login?redirect=${encodeURIComponent(currentUrl)}`}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-slate-950 px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-sky-600"
            >
              <i className="fa-solid fa-right-to-bracket text-xs" aria-hidden="true" />
              <span>Đăng nhập</span>
            </Link>
            <Link
              href={`/register?redirect=${encodeURIComponent(currentUrl)}`}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-6 py-3 text-sm font-semibold text-slate-800 transition-colors hover:bg-slate-50"
            >
              <i className="fa-solid fa-user-plus text-xs" aria-hidden="true" />
              <span>Tạo tài khoản mới</span>
            </Link>
          </div>

          <div className="mt-6 border-t border-slate-100 pt-4">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-900"
            >
              <i className="fa-solid fa-arrow-left text-[11px]" aria-hidden="true" />
              <span>Quay lại xem kho máy</span>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-950">
            <i className="fa-solid fa-comments mr-2 text-sky-600" aria-hidden="true" />
            Trung tâm nhắn tin &amp; Trade-in
          </h1>
          <p className="mt-0.5 text-xs text-slate-500">
            Trao đổi trực tiếp, gửi ảnh máy cũ để định giá thu cũ đổi mới nhanh
            chóng.
          </p>
        </div>
        <Link
          href="/"
          className="hidden items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 sm:inline-flex"
        >
          <i className="fa-solid fa-layer-group text-[11px]" aria-hidden="true" />
          <span>Xem kho máy</span>
        </Link>
      </div>

      <ChatWorkspace
        initialConvId={convId && Number.isInteger(convId) ? convId : null}
        initialPhoneId={phoneId && Number.isInteger(phoneId) ? phoneId : null}
      />
    </div>
  );
}

export default function MessagesPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[60vh] items-center justify-center text-slate-400">
          <i className="fa-solid fa-spinner fa-spin text-2xl" aria-hidden="true" />
        </div>
      }
    >
      <MessagesContent />
    </Suspense>
  );
}

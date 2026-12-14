"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import type {
  AdminOverviewStats,
  PhoneListing,
  PhoneStatus,
} from "@/lib/types";
import {
  formatRelativeTime,
  formatVnd,
  PHONE_STATUS_LABELS,
} from "@/lib/validation";
import { useAuth } from "./AuthProvider";
import { PhoneFormModal } from "./PhoneFormModal";
import { ChatWorkspace } from "./ChatWorkspace";

type AdminTab = "phones" | "messages" | "users";

interface RegisteredCustomer {
  id: number;
  fullName: string;
  email: string;
  phone: string;
  createdAt: string;
  conversationCount: number;
}

export function AdminDashboardClient({
  defaultTab = "phones",
}: {
  defaultTab?: AdminTab;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user, loading: authLoading, refreshAuth } = useAuth();

  const tabParam = searchParams.get("tab") as AdminTab | null;
  const editParam = searchParams.get("edit");

  const [activeTab, setActiveTab] = useState<AdminTab>(
    tabParam && ["phones", "messages", "users"].includes(tabParam)
      ? tabParam
      : defaultTab
  );

  const [stats, setStats] = useState<AdminOverviewStats>({
    totalPhones: 0,
    availablePhones: 0,
    reservedPhones: 0,
    soldPhones: 0,
    totalUsers: 0,
    totalConversations: 0,
    unreadMessages: 0,
  });
  const [phones, setPhones] = useState<PhoneListing[]>([]);
  const [customers, setCustomers] = useState<RegisteredCustomer[]>([]);
  const [loadingData, setLoadingData] = useState(true);

  const [phoneSearch, setPhoneSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  const [modalOpen, setModalOpen] = useState(false);
  const [editingPhone, setEditingPhone] = useState<PhoneListing | null>(null);
  const [deletingPhone, setDeletingPhone] = useState<PhoneListing | null>(null);
  const [deletingBusy, setDeletingBusy] = useState(false);
  const [selectedConvForChat, setSelectedConvForChat] = useState<number | null>(
    null
  );

  useEffect(() => {
    if (tabParam && ["phones", "messages", "users"].includes(tabParam)) {
      setActiveTab(tabParam);
    }
  }, [tabParam]);

  const loadAll = useCallback(async () => {
    try {
      const [overviewRes, phonesRes] = await Promise.all([
        fetch("/api/admin/overview", { cache: "no-store" }),
        fetch("/api/phones", { cache: "no-store" }),
      ]);

      if (overviewRes.ok) {
        const overviewData = await overviewRes.json();
        setStats(overviewData.stats);
        setCustomers(overviewData.users || []);
      }

      if (phonesRes.ok) {
        const phonesData = await phonesRes.json();
        setPhones(phonesData.phones || []);
      }
    } finally {
      setLoadingData(false);
    }
  }, []);

  useEffect(() => {
    if (user?.role === "admin") {
      loadAll();
    }
  }, [user, loadAll]);

  // Open edit modal if ?edit=ID is passed
  useEffect(() => {
    if (!editParam || phones.length === 0) return;
    const target = phones.find((p) => p.id === Number(editParam));
    if (target) {
      setEditingPhone(target);
      setModalOpen(true);
      router.replace("/admin");
    }
  }, [editParam, phones, router]);

  const handleQuickStatusChange = async (
    phoneId: number,
    nextStatus: PhoneStatus
  ) => {
    setPhones((prev) =>
      prev.map((p) => (p.id === phoneId ? { ...p, status: nextStatus } : p))
    );
    await fetch(`/api/admin/phones/${phoneId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: nextStatus }),
    });
    await loadAll();
  };

  const handleConfirmDelete = async () => {
    if (!deletingPhone) return;
    setDeletingBusy(true);
    try {
      const res = await fetch(`/api/admin/phones/${deletingPhone.id}`, {
        method: "DELETE",
      });
      if (res.ok) {
        setDeletingPhone(null);
        await loadAll();
      }
    } finally {
      setDeletingBusy(false);
    }
  };

  const handleMessageCustomer = async (customerId: number) => {
    const res = await fetch("/api/conversations", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        userId: customerId,
        subject: "Hỗ trợ từ Admin TradePhone",
      }),
    });
    const data = await res.json();
    if (res.ok && data.conversationId) {
      setSelectedConvForChat(data.conversationId);
      setActiveTab("messages");
    }
  };

  if (authLoading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center text-slate-400">
        <i className="fa-solid fa-spinner fa-spin text-2xl" aria-hidden="true" />
      </div>
    );
  }

  if (!user || user.role !== "admin") {
    return (
      <div className="mx-auto flex min-h-[calc(100vh-11rem)] max-w-md items-center px-4 py-12">
        <div className="w-full rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-950 text-sky-400">
            <i className="fa-solid fa-shield-halved text-2xl" aria-hidden="true" />
          </div>
          <h1 className="mt-4 text-xl font-bold text-slate-950">
            Khu vực dành cho Quản trị viên
          </h1>
          <p className="mt-2 text-sm text-slate-500">
            Vui lòng đăng nhập bằng tài khoản quản trị để đăng ảnh, quản lý kho
            điện thoại và phản hồi tin nhắn khách hàng.
          </p>
          <div className="mt-6 flex justify-center gap-3">
            <Link
              href="/login?redirect=/admin"
              className="inline-flex items-center gap-2 rounded-xl bg-slate-950 px-5 py-2.5 text-sm font-semibold text-white hover:bg-sky-600"
            >
              <i className="fa-solid fa-right-to-bracket text-xs" aria-hidden="true" />
              <span>Đăng nhập Admin</span>
            </Link>
            <Link
              href="/"
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              <span>Về trang chủ</span>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const filteredPhones = phones.filter((p) => {
    if (statusFilter !== "all" && p.status !== statusFilter) return false;
    const q = phoneSearch.trim().toLowerCase();
    if (!q) return true;
    return [p.title, p.brand, p.storage || "", p.color || ""]
      .join(" ")
      .toLowerCase()
      .includes(q);
  });

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold uppercase tracking-wider text-sky-600">
            <i className="fa-solid fa-shield-halved" aria-hidden="true" />
            <span>ADMIN CONSOLE • @{user.username}</span>
          </div>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-950">
            Quản lý hệ thống TradePhone
          </h1>
        </div>

        <button
          type="button"
          onClick={() => {
            setEditingPhone(null);
            setModalOpen(true);
          }}
          className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-slate-950 px-5 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-sky-600"
        >
          <i className="fa-solid fa-plus text-xs" aria-hidden="true" />
          <span>Đăng điện thoại mới</span>
        </button>
      </div>

      {/* KPI Cards */}
      <div className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-semibold uppercase tracking-wider">
              Tổng số máy
            </span>
            <i className="fa-solid fa-mobile-screen-button text-sky-600" aria-hidden="true" />
          </div>
          <div className="mt-2 font-mono text-2xl font-bold text-slate-950">
            {stats.totalPhones}
          </div>
          <div className="mt-0.5 text-xs text-slate-500">
            Đã bán: {stats.soldPhones} • Đang giao dịch: {stats.reservedPhones}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-semibold uppercase tracking-wider">
              Sẵn sàng bán
            </span>
            <i className="fa-solid fa-circle-check text-emerald-600" aria-hidden="true" />
          </div>
          <div className="mt-2 font-mono text-2xl font-bold text-emerald-600">
            {stats.availablePhones}
          </div>
          <div className="mt-0.5 text-xs text-slate-500">
            Hiển thị công khai trên web
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-semibold uppercase tracking-wider">
              Khách hàng
            </span>
            <i className="fa-solid fa-users text-sky-600" aria-hidden="true" />
          </div>
          <div className="mt-2 font-mono text-2xl font-bold text-slate-950">
            {stats.totalUsers}
          </div>
          <div className="mt-0.5 text-xs text-slate-500">
            {stats.totalConversations} cuộc hội thoại
          </div>
        </div>

        <div
          onClick={() => setActiveTab("messages")}
          className="cursor-pointer rounded-2xl border border-slate-200 bg-white p-4 transition-colors hover:border-sky-400"
        >
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-semibold uppercase tracking-wider">
              Tin chưa đọc
            </span>
            <i className="fa-solid fa-comments text-amber-500" aria-hidden="true" />
          </div>
          <div className="mt-2 font-mono text-2xl font-bold text-sky-600">
            {stats.unreadMessages}
          </div>
          <div className="mt-0.5 text-xs text-slate-500">
            Nhấn để mở hộp thư khách hàng
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="mt-6 flex flex-wrap gap-2 border-b border-slate-200 pb-3">
        <button
          type="button"
          onClick={() => setActiveTab("phones")}
          className={`inline-flex cursor-pointer items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition-colors ${
            activeTab === "phones"
              ? "bg-slate-950 text-white"
              : "bg-white text-slate-600 border border-slate-200 hover:bg-slate-50"
          }`}
        >
          <i className="fa-solid fa-layer-group text-xs" aria-hidden="true" />
          <span>Kho máy ({phones.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("messages")}
          className={`inline-flex cursor-pointer items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition-colors ${
            activeTab === "messages"
              ? "bg-slate-950 text-white"
              : "bg-white text-slate-600 border border-slate-200 hover:bg-slate-50"
          }`}
        >
          <i className="fa-solid fa-comments text-xs" aria-hidden="true" />
          <span>Tin nhắn khách hàng</span>
          {stats.unreadMessages > 0 && (
            <span className="rounded-full bg-sky-500 px-2 py-0.5 font-mono text-[11px] font-bold text-white">
              {stats.unreadMessages}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("users")}
          className={`inline-flex cursor-pointer items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition-colors ${
            activeTab === "users"
              ? "bg-slate-950 text-white"
              : "bg-white text-slate-600 border border-slate-200 hover:bg-slate-50"
          }`}
        >
          <i className="fa-solid fa-address-book text-xs" aria-hidden="true" />
          <span>Khách đăng ký ({customers.length})</span>
        </button>
      </div>

      {/* Tab Content */}
      <div className="mt-5">
        {activeTab === "phones" && (
          <div className="rounded-2xl border border-slate-200 bg-white shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 p-4">
              <div className="relative min-w-[240px] flex-1">
                <i
                  className="fa-solid fa-magnifying-glass pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-xs text-slate-400"
                  aria-hidden="true"
                />
                <input
                  type="text"
                  value={phoneSearch}
                  onChange={(e) => setPhoneSearch(e.target.value)}
                  placeholder="Tìm kiếm trong kho máy..."
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-sm outline-none focus:border-sky-500 focus:bg-white"
                />
              </div>

              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                aria-label="Lọc trạng thái kho"
                className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-medium text-slate-700 outline-none focus:border-sky-500"
              >
                <option value="all">Tất cả trạng thái</option>
                <option value="available">Còn hàng</option>
                <option value="reserved">Đang giao dịch</option>
                <option value="sold">Đã bán</option>
              </select>
            </div>

            {loadingData ? (
              <div className="flex justify-center py-14 text-slate-400">
                <i className="fa-solid fa-spinner fa-spin text-xl" aria-hidden="true" />
              </div>
            ) : filteredPhones.length === 0 ? (
              <div className="px-6 py-16 text-center">
                <i
                  className="fa-solid fa-box-open text-3xl text-slate-300"
                  aria-hidden="true"
                />
                <p className="mt-3 text-sm font-semibold text-slate-800">
                  Chưa có điện thoại nào trong danh sách
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setEditingPhone(null);
                    setModalOpen(true);
                  }}
                  className="mt-4 inline-flex cursor-pointer items-center gap-2 rounded-xl bg-slate-950 px-4 py-2.5 text-xs font-semibold text-white hover:bg-sky-600"
                >
                  <i className="fa-solid fa-plus" aria-hidden="true" />
                  <span>Đăng chiếc điện thoại đầu tiên</span>
                </button>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
                    <tr>
                      <th className="px-4 py-3 font-semibold">Sản phẩm</th>
                      <th className="px-4 py-3 font-semibold">Thông số</th>
                      <th className="px-4 py-3 font-semibold">Giá bán</th>
                      <th className="px-4 py-3 font-semibold">Trạng thái</th>
                      <th className="px-4 py-3 text-right font-semibold">
                        Thao tác
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredPhones.map((phone) => (
                      <tr key={phone.id} className="hover:bg-slate-50/70">
                        <td className="px-4 py-3.5">
                          <div className="flex items-center gap-3">
                            <div className="h-14 w-14 shrink-0 overflow-hidden rounded-xl border border-slate-200 bg-slate-100">
                              {phone.coverImageUrl ? (
                                <img
                                  src={phone.coverImageUrl}
                                  alt={phone.title}
                                  className="h-full w-full object-cover"
                                />
                              ) : (
                                <div className="flex h-full w-full items-center justify-center text-slate-400">
                                  <i
                                    className="fa-solid fa-mobile-screen-button"
                                    aria-hidden="true"
                                  />
                                </div>
                              )}
                            </div>
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5">
                                <span className="font-mono text-[10px] font-bold uppercase text-sky-600">
                                  {phone.brand}
                                </span>
                                {phone.featured && (
                                  <span className="rounded bg-slate-950 px-1.5 py-0.5 text-[10px] font-semibold text-sky-400">
                                    Nổi bật
                                  </span>
                                )}
                              </div>
                              <div className="max-w-xs truncate font-bold text-slate-950">
                                {phone.title}
                              </div>
                              <div className="text-xs text-slate-400">
                                {phone.images.length} ảnh •{" "}
                                {formatRelativeTime(phone.createdAt)}
                              </div>
                            </div>
                          </div>
                        </td>

                        <td className="px-4 py-3.5">
                          <div className="flex flex-wrap gap-1">
                            <span className="rounded bg-slate-100 px-2 py-0.5 text-xs text-slate-700">
                              {phone.condition}
                            </span>
                            {phone.storage && (
                              <span className="rounded bg-slate-100 px-2 py-0.5 font-mono text-xs text-slate-700">
                                {phone.storage}
                              </span>
                            )}
                            {phone.batteryHealth && (
                              <span className="rounded bg-slate-100 px-2 py-0.5 font-mono text-xs text-slate-700">
                                Pin {phone.batteryHealth}
                              </span>
                            )}
                          </div>
                        </td>

                        <td className="px-4 py-3.5 font-mono font-bold text-slate-950">
                          {formatVnd(phone.price)}
                        </td>

                        <td className="px-4 py-3.5">
                          <select
                            value={phone.status}
                            onChange={(e) =>
                              handleQuickStatusChange(
                                phone.id,
                                e.target.value as PhoneStatus
                              )
                            }
                            aria-label={`Đổi trạng thái ${phone.title}`}
                            className={`cursor-pointer rounded-lg border px-2.5 py-1.5 text-xs font-semibold outline-none ${
                              phone.status === "available"
                                ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                                : phone.status === "reserved"
                                ? "border-amber-200 bg-amber-50 text-amber-700"
                                : "border-slate-200 bg-slate-100 text-slate-600"
                            }`}
                          >
                            <option value="available">
                              {PHONE_STATUS_LABELS.available}
                            </option>
                            <option value="reserved">
                              {PHONE_STATUS_LABELS.reserved}
                            </option>
                            <option value="sold">
                              {PHONE_STATUS_LABELS.sold}
                            </option>
                          </select>
                        </td>

                        <td className="px-4 py-3.5 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <Link
                              href={`/phones/${phone.id}`}
                              title="Xem trên trang công khai"
                              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100"
                            >
                              <i className="fa-solid fa-eye text-xs" aria-hidden="true" />
                            </Link>
                            <button
                              type="button"
                              onClick={() => {
                                setEditingPhone(phone);
                                setModalOpen(true);
                              }}
                              title="Chỉnh sửa"
                              className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-slate-200 text-sky-600 hover:bg-sky-50"
                            >
                              <i className="fa-solid fa-pen-to-square text-xs" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeletingPhone(phone)}
                              title="Xóa sản phẩm"
                              className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-slate-200 text-rose-600 hover:bg-rose-50"
                            >
                              <i className="fa-solid fa-trash text-xs" aria-hidden="true" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {activeTab === "messages" && (
          <ChatWorkspace initialConvId={selectedConvForChat} compact />
        )}

        {activeTab === "users" && (
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
            {customers.length === 0 ? (
              <div className="px-6 py-16 text-center">
                <i
                  className="fa-solid fa-users text-3xl text-slate-300"
                  aria-hidden="true"
                />
                <p className="mt-3 text-sm font-semibold text-slate-700">
                  Chưa có khách hàng đăng ký
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
                    <tr>
                      <th className="px-4 py-3 font-semibold">Họ và tên</th>
                      <th className="px-4 py-3 font-semibold">Số điện thoại</th>
                      <th className="px-4 py-3 font-semibold">Email</th>
                      <th className="px-4 py-3 font-semibold">Hội thoại</th>
                      <th className="px-4 py-3 font-semibold">Ngày tạo</th>
                      <th className="px-4 py-3 text-right font-semibold">
                        Liên hệ
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {customers.map((c) => (
                      <tr key={c.id} className="hover:bg-slate-50/70">
                        <td className="px-4 py-3 font-semibold text-slate-950">
                          {c.fullName}
                        </td>
                        <td className="px-4 py-3 font-mono text-sky-700">
                          {c.phone}
                        </td>
                        <td className="px-4 py-3 text-slate-600">{c.email}</td>
                        <td className="px-4 py-3 font-mono text-xs text-slate-600">
                          {c.conversationCount}
                        </td>
                        <td className="px-4 py-3 text-xs text-slate-500">
                          {formatRelativeTime(c.createdAt)}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <button
                            type="button"
                            onClick={() => handleMessageCustomer(c.id)}
                            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-slate-950 px-3 py-1.5 text-xs font-semibold text-white hover:bg-sky-600"
                          >
                            <i className="fa-solid fa-comment-dots text-[11px]" aria-hidden="true" />
                            <span>Nhắn tin</span>
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Add / Edit Phone Modal */}
      {modalOpen && (
        <PhoneFormModal
          initialPhone={editingPhone}
          onClose={() => {
            setModalOpen(false);
            setEditingPhone(null);
          }}
          onSaved={async () => {
            await loadAll();
            await refreshAuth();
          }}
        />
      )}

      {/* Delete Confirmation Dialog */}
      {deletingPhone && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
            <div className="flex items-start gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-100 text-rose-600">
                <i className="fa-solid fa-triangle-exclamation" aria-hidden="true" />
              </span>
              <div>
                <h3 className="text-base font-bold text-slate-950">
                  Xác nhận xóa điện thoại
                </h3>
                <p className="mt-1 text-sm text-slate-600">
                  Bạn có chắc chắn muốn xóa{" "}
                  <strong className="text-slate-950">
                    {deletingPhone.title}
                  </strong>{" "}
                  khỏi kho máy? Thao tác này không thể hoàn tác.
                </p>
              </div>
            </div>

            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeletingPhone(null)}
                disabled={deletingBusy}
                className="cursor-pointer rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-50"
              >
                Hủy
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                disabled={deletingBusy}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-700 disabled:opacity-60"
              >
                <i
                  className={`fa-solid ${
                    deletingBusy ? "fa-spinner fa-spin" : "fa-trash"
                  } text-xs`}
                  aria-hidden="true"
                />
                <span>{deletingBusy ? "Đang xóa..." : "Xóa ngay"}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

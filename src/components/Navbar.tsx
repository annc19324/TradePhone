"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { useAuth } from "./AuthProvider";

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, unreadCount, loading, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
    setMobileOpen(false);
    router.push("/");
    router.refresh();
  };

  const isActive = (href: string) => {
    if (href === "/") return pathname === "/";
    return pathname.startsWith(href);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-8">
          <Link
            href="/"
            className="flex items-center gap-2.5 text-slate-950 transition-opacity hover:opacity-85"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-950 text-sky-400 shadow-sm">
              <i className="fa-solid fa-mobile-screen-button text-sm" aria-hidden="true" />
            </span>
            <div className="leading-none">
              <span className="font-mono text-base font-bold tracking-tight text-slate-950">
                TRADE<span className="text-sky-600">PHONE</span>
              </span>
              <span className="mt-0.5 block text-[10px] font-medium uppercase tracking-widest text-slate-400">
                Tech Exchange
              </span>
            </div>
          </Link>

          <nav className="hidden items-center gap-1 md:flex">
            <Link
              href="/"
              className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-medium transition-colors ${
                isActive("/")
                  ? "bg-slate-950 text-white"
                  : "text-slate-600 hover:bg-slate-100 hover:text-slate-950"
              }`}
            >
              <i className="fa-solid fa-layer-group text-xs" aria-hidden="true" />
              <span>Kho máy</span>
            </Link>

            <Link
              href={user?.role === "admin" ? "/admin?tab=messages" : "/messages"}
              className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-medium transition-colors ${
                isActive("/messages")
                  ? "bg-slate-950 text-white"
                  : "text-slate-600 hover:bg-slate-100 hover:text-slate-950"
              }`}
            >
              <i className="fa-solid fa-comments text-xs" aria-hidden="true" />
              <span>Nhắn tin</span>
              {unreadCount > 0 && (
                <span className="inline-flex min-w-5 items-center justify-center rounded-full bg-sky-500 px-1.5 py-0.5 font-mono text-[11px] font-bold text-white">
                  {unreadCount > 99 ? "99+" : unreadCount}
                </span>
              )}
            </Link>

            {user?.role === "admin" && (
              <Link
                href="/admin"
                className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-medium transition-colors ${
                  isActive("/admin")
                    ? "bg-sky-600 text-white"
                    : "text-sky-700 hover:bg-sky-50"
                }`}
              >
                <i className="fa-solid fa-gauge-high text-xs" aria-hidden="true" />
                <span>Quản trị</span>
              </Link>
            )}
          </nav>
        </div>

        <div className="hidden items-center gap-2.5 md:flex">
          {loading ? (
            <span className="h-9 w-28 animate-pulse rounded-lg bg-slate-100" />
          ) : user ? (
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5">
                <i
                  className={`fa-solid ${
                    user.role === "admin"
                      ? "fa-shield-halved text-sky-600"
                      : "fa-circle-user text-slate-500"
                  } text-sm`}
                  aria-hidden="true"
                />
                <div className="leading-tight">
                  <div className="max-w-[140px] truncate text-xs font-semibold text-slate-900">
                    {user.fullName}
                  </div>
                  <div className="font-mono text-[10px] text-slate-500">
                    {user.role === "admin" ? `@${user.username}` : user.phone}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 transition-colors hover:border-slate-300 hover:bg-slate-100 hover:text-slate-950"
              >
                <i className="fa-solid fa-right-from-bracket" aria-hidden="true" />
                <span>Đăng xuất</span>
              </button>
            </div>
          ) : (
            <>
              <Link
                href="/login"
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3.5 py-2 text-sm font-medium text-slate-700 transition-colors hover:border-slate-300 hover:bg-slate-50 hover:text-slate-950"
              >
                <i className="fa-solid fa-right-to-bracket text-xs" aria-hidden="true" />
                <span>Đăng nhập</span>
              </Link>
              <Link
                href="/register"
                className="inline-flex items-center gap-1.5 rounded-lg bg-slate-950 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-sky-600"
              >
                <i className="fa-solid fa-user-plus text-xs" aria-hidden="true" />
                <span>Đăng ký</span>
              </Link>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={() => setMobileOpen((v) => !v)}
          aria-label="Mở menu điều hướng"
          className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-lg border border-slate-200 text-slate-700 md:hidden"
        >
          <i
            className={`fa-solid ${mobileOpen ? "fa-xmark" : "fa-bars"} text-base`}
            aria-hidden="true"
          />
        </button>
      </div>

      {mobileOpen && (
        <div className="border-t border-slate-200 bg-white px-4 py-4 md:hidden">
          <div className="flex flex-col gap-1.5">
            <Link
              href="/"
              onClick={() => setMobileOpen(false)}
              className={`flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm font-medium ${
                isActive("/") ? "bg-slate-950 text-white" : "text-slate-700"
              }`}
            >
              <i className="fa-solid fa-layer-group w-4 text-center" aria-hidden="true" />
              <span>Kho máy</span>
            </Link>

            <Link
              href={user?.role === "admin" ? "/admin?tab=messages" : "/messages"}
              onClick={() => setMobileOpen(false)}
              className={`flex items-center justify-between rounded-lg px-3 py-2.5 text-sm font-medium ${
                isActive("/messages")
                  ? "bg-slate-950 text-white"
                  : "text-slate-700"
              }`}
            >
              <span className="flex items-center gap-2.5">
                <i className="fa-solid fa-comments w-4 text-center" aria-hidden="true" />
                <span>Nhắn tin</span>
              </span>
              {unreadCount > 0 && (
                <span className="rounded-full bg-sky-500 px-2 py-0.5 font-mono text-xs font-bold text-white">
                  {unreadCount}
                </span>
              )}
            </Link>

            {user?.role === "admin" && (
              <Link
                href="/admin"
                onClick={() => setMobileOpen(false)}
                className={`flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm font-medium ${
                  isActive("/admin")
                    ? "bg-sky-600 text-white"
                    : "text-sky-700"
                }`}
              >
                <i className="fa-solid fa-gauge-high w-4 text-center" aria-hidden="true" />
                <span>Trang Quản trị</span>
              </Link>
            )}

            <div className="my-2 border-t border-slate-100" />

            {user ? (
              <div className="flex items-center justify-between px-2 py-1">
                <div>
                  <div className="text-sm font-semibold text-slate-900">
                    {user.fullName}
                  </div>
                  <div className="font-mono text-xs text-slate-500">
                    {user.role === "admin" ? `@${user.username}` : user.phone}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700"
                >
                  <i className="fa-solid fa-right-from-bracket" aria-hidden="true" />
                  <span>Đăng xuất</span>
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2 pt-1">
                <Link
                  href="/login"
                  onClick={() => setMobileOpen(false)}
                  className="flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 py-2.5 text-sm font-medium text-slate-700"
                >
                  <i className="fa-solid fa-right-to-bracket text-xs" aria-hidden="true" />
                  <span>Đăng nhập</span>
                </Link>
                <Link
                  href="/register"
                  onClick={() => setMobileOpen(false)}
                  className="flex items-center justify-center gap-1.5 rounded-lg bg-slate-950 py-2.5 text-sm font-medium text-white"
                >
                  <i className="fa-solid fa-user-plus text-xs" aria-hidden="true" />
                  <span>Đăng ký</span>
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}

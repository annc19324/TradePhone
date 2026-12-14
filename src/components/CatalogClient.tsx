"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import type { PhoneListing } from "@/lib/types";
import { PHONE_BRANDS } from "@/lib/validation";
import { PhoneCard } from "./PhoneCard";
import { useAuth } from "./AuthProvider";

interface CatalogClientProps {
  initialPhones: PhoneListing[];
}

export function CatalogClient({ initialPhones }: CatalogClientProps) {
  const { user } = useAuth();
  const [search, setSearch] = useState("");
  const [brand, setBrand] = useState("all");
  const [tradeType, setTradeType] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [sortBy, setSortBy] = useState("default");

  const brandsInCatalog = useMemo(() => {
    const set = new Set<string>();
    initialPhones.forEach((p) => set.add(p.brand));
    PHONE_BRANDS.slice(0, 6).forEach((b) => set.add(b));
    return Array.from(set);
  }, [initialPhones]);

  const filteredPhones = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = initialPhones.filter((p) => {
      if (q) {
        const haystack = [
          p.title,
          p.brand,
          p.color || "",
          p.storage || "",
          p.ram || "",
          p.condition,
          p.description || "",
        ]
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }

      if (brand !== "all" && p.brand.toLowerCase() !== brand.toLowerCase()) {
        return false;
      }

      if (tradeType === "trade") {
        if (p.tradeType !== "trade" && p.tradeType !== "both") return false;
      } else if (tradeType === "sell") {
        if (p.tradeType !== "sell" && p.tradeType !== "both") return false;
      }

      if (statusFilter !== "all" && p.status !== statusFilter) {
        return false;
      }

      return true;
    });

    if (sortBy === "price_asc") {
      return [...list].sort((a, b) => a.price - b.price);
    }
    if (sortBy === "price_desc") {
      return [...list].sort((a, b) => b.price - a.price);
    }
    if (sortBy === "newest") {
      return [...list].sort(
        (a, b) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
    }
    return list;
  }, [initialPhones, search, brand, tradeType, statusFilter, sortBy]);

  const availableCount = initialPhones.filter(
    (p) => p.status === "available"
  ).length;
  const tradeCount = initialPhones.filter(
    (p) => p.tradeType === "trade" || p.tradeType === "both"
  ).length;

  const hasActiveFilters =
    search.trim() !== "" ||
    brand !== "all" ||
    tradeType !== "all" ||
    statusFilter !== "all" ||
    sortBy !== "default";

  const resetFilters = () => {
    setSearch("");
    setBrand("all");
    setTradeType("all");
    setStatusFilter("all");
    setSortBy("default");
  };

  return (
    <div>
      {/* Tech Hero */}
      <section className="tech-grid-dark border-b border-slate-800 text-white">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
          <div className="grid items-center gap-10 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <div className="inline-flex items-center gap-2 rounded-full border border-sky-500/30 bg-sky-500/10 px-3 py-1 font-mono text-xs text-sky-300">
                <i className="fa-solid fa-microchip text-[11px]" aria-hidden="true" />
                <span>SMARTPHONE EXCHANGE SYSTEM</span>
              </div>

              <h1 className="mt-4 text-3xl font-bold tracking-tight text-white sm:text-4xl lg:text-5xl">
                Mua bán &amp; Thu cũ đổi mới{" "}
                <span className="text-sky-400">điện thoại minh bạch</span>
              </h1>

              <p className="mt-4 max-w-2xl text-sm leading-relaxed text-slate-300 sm:text-base">
                Xem đầy đủ hình ảnh thực tế, tình trạng pin, cấu hình và giá bán
                mà không cần đăng nhập. Khi cần trao đổi hoặc định giá thu cũ
                đổi mới, tạo tài khoản trong vài giây để nhắn tin trực tiếp.
              </p>

              <div className="mt-7 flex flex-wrap items-center gap-3">
                <a
                  href="#catalog"
                  className="inline-flex items-center gap-2 rounded-xl bg-sky-500 px-5 py-3 text-sm font-semibold text-slate-950 transition-colors hover:bg-sky-400"
                >
                  <i className="fa-solid fa-layer-group text-xs" aria-hidden="true" />
                  <span>Xem kho máy</span>
                </a>
                <Link
                  href="/messages"
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-900/80 px-5 py-3 text-sm font-semibold text-white transition-colors hover:border-sky-400/60 hover:bg-slate-800"
                >
                  <i className="fa-solid fa-arrows-rotate text-xs text-sky-400" aria-hidden="true" />
                  <span>Nhắn tin định giá Trade-in</span>
                </Link>
                {user?.role === "admin" && (
                  <Link
                    href="/admin"
                    className="inline-flex items-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-3 text-sm font-semibold text-emerald-300 transition-colors hover:bg-emerald-500/20"
                  >
                    <i className="fa-solid fa-plus text-xs" aria-hidden="true" />
                    <span>Đăng máy mới</span>
                  </Link>
                )}
              </div>
            </div>

            <div className="lg:col-span-5">
              <div className="grid grid-cols-2 gap-3 rounded-2xl border border-slate-800 bg-slate-900/75 p-4 backdrop-blur-sm">
                <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-4">
                  <div className="flex items-center justify-between text-sky-400">
                    <i className="fa-solid fa-mobile-screen-button text-base" aria-hidden="true" />
                    <span className="font-mono text-[10px] uppercase text-slate-500">
                      STOCK
                    </span>
                  </div>
                  <div className="mt-3 font-mono text-2xl font-bold text-white">
                    {availableCount}
                  </div>
                  <div className="mt-0.5 text-xs text-slate-400">
                    Máy sẵn sàng giao dịch
                  </div>
                </div>

                <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-4">
                  <div className="flex items-center justify-between text-emerald-400">
                    <i className="fa-solid fa-arrows-rotate text-base" aria-hidden="true" />
                    <span className="font-mono text-[10px] uppercase text-slate-500">
                      TRADE
                    </span>
                  </div>
                  <div className="mt-3 font-mono text-2xl font-bold text-white">
                    {tradeCount}
                  </div>
                  <div className="mt-0.5 text-xs text-slate-400">
                    Hỗ trợ thu cũ đổi mới
                  </div>
                </div>

                <div className="col-span-2 flex items-center justify-between rounded-xl border border-slate-800 bg-slate-950/70 px-4 py-3">
                  <div className="flex items-center gap-3">
                    <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-sky-500/15 text-sky-400">
                      <i className="fa-solid fa-shield-halved text-sm" aria-hidden="true" />
                    </span>
                    <div>
                      <div className="text-xs font-semibold text-white">
                        Kiểm tra trực quan — Thông số rõ ràng
                      </div>
                      <div className="text-[11px] text-slate-400">
                        Xem tự do không cần đăng nhập • Chat trực tiếp với Admin
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Catalog Controls & Grid */}
      <section
        id="catalog"
        className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8"
      >
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
          <div className="grid gap-3 md:grid-cols-12">
            <div className="relative md:col-span-5">
              <i
                className="fa-solid fa-magnifying-glass pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm text-slate-400"
                aria-hidden="true"
              />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Tìm tên máy, dung lượng, màu sắc (vd: iPhone 15 Pro, S24 Ultra)..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-4 text-sm text-slate-900 outline-none transition-colors focus:border-sky-500 focus:bg-white"
              />
            </div>

            <div className="grid grid-cols-3 gap-2 md:col-span-7">
              <select
                value={tradeType}
                onChange={(e) => setTradeType(e.target.value)}
                aria-label="Lọc loại giao dịch"
                className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs font-medium text-slate-700 outline-none focus:border-sky-500 focus:bg-white sm:text-sm"
              >
                <option value="all">Mọi hình thức</option>
                <option value="trade">Hỗ trợ Trade-in</option>
                <option value="sell">Bán thẳng</option>
              </select>

              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                aria-label="Lọc trạng thái"
                className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs font-medium text-slate-700 outline-none focus:border-sky-500 focus:bg-white sm:text-sm"
              >
                <option value="all">Tất cả trạng thái</option>
                <option value="available">Còn hàng</option>
                <option value="reserved">Đang giao dịch</option>
                <option value="sold">Đã bán</option>
              </select>

              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                aria-label="Sắp xếp"
                className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs font-medium text-slate-700 outline-none focus:border-sky-500 focus:bg-white sm:text-sm"
              >
                <option value="default">Mặc định</option>
                <option value="newest">Mới đăng nhất</option>
                <option value="price_asc">Giá tăng dần</option>
                <option value="price_desc">Giá giảm dần</option>
              </select>
            </div>
          </div>

          {/* Brand pills */}
          <div className="mt-3.5 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3.5">
            <span className="mr-1 text-xs font-medium text-slate-400">
              <i className="fa-solid fa-sliders mr-1.5" aria-hidden="true" />
              Hãng:
            </span>
            <button
              type="button"
              onClick={() => setBrand("all")}
              className={`cursor-pointer rounded-lg px-3 py-1 text-xs font-semibold transition-colors ${
                brand === "all"
                  ? "bg-slate-950 text-white"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              Tất cả
            </button>
            {brandsInCatalog.map((b) => (
              <button
                key={b}
                type="button"
                onClick={() => setBrand(b)}
                className={`cursor-pointer rounded-lg px-3 py-1 text-xs font-semibold transition-colors ${
                  brand.toLowerCase() === b.toLowerCase()
                    ? "bg-sky-600 text-white"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                {b}
              </button>
            ))}

            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="ml-auto inline-flex cursor-pointer items-center gap-1 text-xs font-semibold text-sky-600 hover:text-sky-700"
              >
                <i className="fa-solid fa-rotate-left text-[11px]" aria-hidden="true" />
                <span>Xóa bộ lọc</span>
              </button>
            )}
          </div>
        </div>

        {/* Results header */}
        <div className="mt-6 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <h2 className="text-lg font-bold text-slate-950">
              Danh sách điện thoại
            </h2>
            <span className="rounded-md bg-slate-200/80 px-2 py-0.5 font-mono text-xs font-semibold text-slate-700">
              {filteredPhones.length}
            </span>
          </div>
        </div>

        {filteredPhones.length === 0 ? (
          <div className="mt-6 flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
            <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
              <i
                className="fa-solid fa-mobile-screen-button text-2xl"
                aria-hidden="true"
              />
            </span>
            <h3 className="mt-4 text-base font-bold text-slate-900">
              {initialPhones.length === 0
                ? "Kho máy đang được cập nhật"
                : "Không tìm thấy điện thoại phù hợp"}
            </h3>
            <p className="mt-1.5 max-w-md text-sm text-slate-500">
              {initialPhones.length === 0
                ? "Quản trị viên chưa đăng mẫu máy nào. Bạn vẫn có thể nhắn tin trực tiếp để hỏi tìm máy hoặc định giá thu cũ đổi mới."
                : "Thử đổi từ khóa tìm kiếm hoặc bỏ bớt bộ lọc để xem toàn bộ máy hiện có."}
            </p>
            <div className="mt-5 flex flex-wrap justify-center gap-2.5">
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                  <i className="fa-solid fa-rotate-left text-xs" aria-hidden="true" />
                  <span>Đặt lại bộ lọc</span>
                </button>
              )}
              {user?.role === "admin" ? (
                <Link
                  href="/admin"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-slate-950 px-4 py-2.5 text-sm font-semibold text-white hover:bg-sky-600"
                >
                  <i className="fa-solid fa-plus text-xs" aria-hidden="true" />
                  <span>Đăng điện thoại đầu tiên</span>
                </Link>
              ) : (
                <Link
                  href="/messages"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-slate-950 px-4 py-2.5 text-sm font-semibold text-white hover:bg-sky-600"
                >
                  <i className="fa-solid fa-comments text-xs" aria-hidden="true" />
                  <span>Nhắn tin hỏi máy</span>
                </Link>
              )}
            </div>
          </div>
        ) : (
          <div className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {filteredPhones.map((phone) => (
              <PhoneCard key={phone.id} phone={phone} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

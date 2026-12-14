"use client";

import Link from "next/link";
import type { PhoneListing } from "@/lib/types";
import {
  formatVnd,
  PHONE_STATUS_LABELS,
  TRADE_TYPE_LABELS,
} from "@/lib/validation";

interface PhoneCardProps {
  phone: PhoneListing;
}

const STATUS_BADGE_STYLES = {
  available: "bg-emerald-50 text-emerald-700 border-emerald-200",
  reserved: "bg-amber-50 text-amber-700 border-amber-200",
  sold: "bg-slate-100 text-slate-600 border-slate-200",
};

export function PhoneCard({ phone }: PhoneCardProps) {
  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200/90 bg-white transition-all duration-200 hover:-translate-y-0.5 hover:border-slate-900/30 hover:shadow-lg hover:shadow-slate-900/5">
      <Link
        href={`/phones/${phone.id}`}
        className="relative block aspect-[4/3] overflow-hidden bg-slate-100"
      >
        {phone.coverImageUrl ? (
          <img
            src={phone.coverImageUrl}
            alt={phone.title}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-slate-100 text-slate-400">
            <i
              className="fa-solid fa-mobile-screen-button text-3xl"
              aria-hidden="true"
            />
            <span className="font-mono text-xs">Chưa có ảnh</span>
          </div>
        )}

        <div className="absolute left-3 top-3 flex flex-wrap items-center gap-1.5">
          <span
            className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-[11px] font-semibold backdrop-blur-sm ${STATUS_BADGE_STYLES[phone.status]}`}
          >
            <i
              className={`fa-solid ${
                phone.status === "available"
                  ? "fa-circle-check"
                  : phone.status === "reserved"
                  ? "fa-clock"
                  : "fa-ban"
              } text-[10px]`}
              aria-hidden="true"
            />
            {PHONE_STATUS_LABELS[phone.status]}
          </span>

          {phone.featured && (
            <span className="inline-flex items-center gap-1 rounded-md bg-slate-950/90 px-2 py-0.5 text-[11px] font-semibold text-sky-400 backdrop-blur-sm">
              <i className="fa-solid fa-bolt text-[10px]" aria-hidden="true" />
              Nổi bật
            </span>
          )}
        </div>

        {(phone.tradeType === "trade" || phone.tradeType === "both") && (
          <span className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-md bg-sky-600/95 px-2 py-0.5 text-[11px] font-semibold text-white shadow-sm backdrop-blur-sm">
            <i className="fa-solid fa-arrows-rotate text-[10px]" aria-hidden="true" />
            Trade-in
          </span>
        )}

        {phone.images.length > 1 && (
          <span className="absolute bottom-2.5 right-2.5 inline-flex items-center gap-1 rounded-md bg-slate-950/75 px-2 py-0.5 font-mono text-[11px] text-white backdrop-blur-sm">
            <i className="fa-solid fa-images text-[10px]" aria-hidden="true" />
            {phone.images.length}
          </span>
        )}
      </Link>

      <div className="flex flex-1 flex-col p-4">
        <div className="mb-1 flex items-center justify-between gap-2">
          <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-sky-600">
            {phone.brand}
          </span>
          <span className="text-[11px] text-slate-400">
            {TRADE_TYPE_LABELS[phone.tradeType]}
          </span>
        </div>

        <Link
          href={`/phones/${phone.id}`}
          className="line-clamp-2 text-base font-bold text-slate-950 transition-colors hover:text-sky-600"
        >
          {phone.title}
        </Link>

        <div className="mt-2.5 flex flex-wrap gap-1.5">
          {phone.storage && (
            <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-0.5 font-mono text-[11px] font-medium text-slate-700">
              <i className="fa-solid fa-hard-drive text-[10px] text-slate-400" aria-hidden="true" />
              {phone.storage}
            </span>
          )}
          {phone.ram && (
            <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-0.5 font-mono text-[11px] font-medium text-slate-700">
              <i className="fa-solid fa-microchip text-[10px] text-slate-400" aria-hidden="true" />
              {phone.ram}
            </span>
          )}
          {phone.batteryHealth && (
            <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-0.5 font-mono text-[11px] font-medium text-slate-700">
              <i className="fa-solid fa-battery-three-quarters text-[10px] text-emerald-600" aria-hidden="true" />
              Pin {phone.batteryHealth}
            </span>
          )}
          <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700">
            <i className="fa-solid fa-shield-halved text-[10px] text-slate-400" aria-hidden="true" />
            {phone.condition}
          </span>
        </div>

        <div className="mt-auto pt-4">
          <div className="flex items-baseline justify-between border-t border-slate-100 pt-3">
            <div>
              <div className="font-mono text-lg font-bold tracking-tight text-slate-950">
                {formatVnd(phone.price)}
              </div>
              {phone.tradeNote && (
                <div className="mt-0.5 line-clamp-1 text-xs text-sky-700">
                  <i className="fa-solid fa-arrows-rotate mr-1 text-[10px]" aria-hidden="true" />
                  {phone.tradeNote}
                </div>
              )}
            </div>
          </div>

          <div className="mt-3 grid grid-cols-2 gap-2">
            <Link
              href={`/phones/${phone.id}`}
              className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition-colors hover:border-slate-900 hover:text-slate-950"
            >
              <i className="fa-solid fa-eye text-[11px]" aria-hidden="true" />
              <span>Chi tiết</span>
            </Link>
            <Link
              href={`/messages?phone=${phone.id}`}
              className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-slate-950 px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-sky-600"
            >
              <i className="fa-solid fa-comment-dots text-[11px]" aria-hidden="true" />
              <span>Nhắn tin</span>
            </Link>
          </div>
        </div>
      </div>
    </article>
  );
}

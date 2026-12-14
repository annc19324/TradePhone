import Link from "next/link";

export function Footer() {
  return (
    <footer className="mt-auto border-t border-slate-200 bg-white">
      <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 py-8 sm:flex-row sm:px-6 lg:px-8">
        <div className="flex items-center gap-2.5">
          <span className="flex h-7 w-7 items-center justify-center rounded-md bg-slate-950 text-sky-400">
            <i className="fa-solid fa-mobile-screen-button text-xs" aria-hidden="true" />
          </span>
          <span className="font-mono text-sm font-bold text-slate-900">
            TRADE<span className="text-sky-600">PHONE</span>
          </span>
          <span className="text-xs text-slate-400">
            — Nền tảng mua bán &amp; thu cũ đổi mới điện thoại
          </span>
        </div>

        <div className="flex items-center gap-5 text-xs text-slate-500">
          <Link href="/" className="hover:text-slate-900">
            <i className="fa-solid fa-layer-group mr-1.5" aria-hidden="true" />
            Kho máy
          </Link>
          <Link href="/messages" className="hover:text-slate-900">
            <i className="fa-solid fa-comments mr-1.5" aria-hidden="true" />
            Nhắn tin
          </Link>
          <Link href="/login" className="hover:text-slate-900">
            <i className="fa-solid fa-shield-halved mr-1.5" aria-hidden="true" />
            Tài khoản
          </Link>
        </div>
      </div>
    </footer>
  );
}

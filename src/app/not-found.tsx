import Link from "next/link";

export default function NotFoundPage() {
  return (
    <div className="mx-auto flex min-h-[65vh] max-w-md flex-col items-center justify-center px-4 text-center">
      <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-950 text-sky-400">
        <i className="fa-solid fa-compass text-2xl" aria-hidden="true" />
      </span>
      <h1 className="mt-5 font-mono text-4xl font-bold text-slate-950">404</h1>
      <p className="mt-2 text-sm text-slate-500">
        Không tìm thấy trang hoặc sản phẩm bạn yêu cầu.
      </p>
      <Link
        href="/"
        className="mt-6 inline-flex items-center gap-2 rounded-xl bg-slate-950 px-5 py-2.5 text-sm font-semibold text-white hover:bg-sky-600"
      >
        <i className="fa-solid fa-arrow-left text-xs" aria-hidden="true" />
        <span>Quay lại kho máy</span>
      </Link>
    </div>
  );
}

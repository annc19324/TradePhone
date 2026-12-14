import { Suspense } from "react";
import { AdminDashboardClient } from "@/components/AdminDashboardClient";

export default function AdminMessagesPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[60vh] items-center justify-center text-slate-400">
          <i className="fa-solid fa-spinner fa-spin text-2xl" aria-hidden="true" />
        </div>
      }
    >
      <AdminDashboardClient defaultTab="messages" />
    </Suspense>
  );
}

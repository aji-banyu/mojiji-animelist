"use client";

import { Suspense } from "react";
import AuthGuard from "@/components/AuthGuard";
import ReminderWorkspace from "@/components/reminder/ReminderWorkspace";
import ReminderLoading from "@/app/reminder/loading";

/**
 * Halaman /reminder/ (MJ-132):
 * Dibungkus AuthGuard & Suspense agar kompatibel dengan ekspor statis Next.js.
 */
export default function ReminderPage() {
  return (
    <AuthGuard>
      <Suspense fallback={<ReminderLoading />}>
        <ReminderWorkspace />
      </Suspense>
    </AuthGuard>
  );
}

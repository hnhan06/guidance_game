import { Suspense } from "react";
import { QaWorkspace } from "@/frontend/components/qa/QaWorkspace";

export default function QaPage() {
  return (
    <Suspense
      fallback={
        <div className="sxs-card p-6 text-sm text-[var(--text-muted)]">
          Đang tải Trung Tâm Hỏi–Đáp ML...
        </div>
      }
    >
      <QaWorkspace />
    </Suspense>
  );
}

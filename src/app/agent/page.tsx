import { Suspense } from "react";
import { AgentWorkspace } from "@/frontend/components/agent/AgentWorkspace";

export default function AgentPage() {
  return (
    <Suspense
      fallback={
        <div className="sxs-card p-6 text-sm text-[var(--text-muted)]">
          Đang tải Trợ Lý Agent &amp; Bộ Công Cụ...
        </div>
      }
    >
      <AgentWorkspace />
    </Suspense>
  );
}

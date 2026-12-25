import type { Metadata } from "next";
import { Suspense } from "react";
import { AgentWorkspace } from "@/frontend/components/agent/AgentWorkspace";

export const metadata: Metadata = {
  title: "Tối Ưu Sức Mạnh ML (Boss & Top Server) | Sword x Staff Wiki",
  description:
    "Đánh giá độ nhạy ATK vs Tinh Thông trước Griffin/Flamoenix/Orochi, phát hiện Lực Chiến Ảo, Radar 6 trục & Đọ 1-vs-1 với Top Server, cộng máy tính Sao Nguyên Thủy.",
};

export default function AgentPage() {
  return (
    <Suspense
      fallback={
        <div className="sxs-card p-6 text-sm text-[var(--text-muted)]">
          Đang tải Tối Ưu Sức Mạnh ML &amp; Bộ Công Cụ...
        </div>
      }
    >
      <AgentWorkspace />
    </Suspense>
  );
}

"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { EXTENSION_REGISTRY, type ExtensionMeta } from "@/extensions/registry";
import { PowerAuditPanel } from "@/frontend/components/tools/PowerAuditPanel";
import { AccountThresholdsPanel } from "@/frontend/components/tools/AccountThresholdsPanel";
import { DailyChecklistPanel } from "@/frontend/components/tools/DailyChecklistPanel";
import { SpdAndTreasurePanel } from "@/frontend/components/tools/SpdAndTreasurePanel";

function ToolsContent() {
  const params = useSearchParams();
  const tabParam = params.get("tab") as ExtensionMeta["tabKey"] | null;
  const [activeTab, setActiveTab] = useState<ExtensionMeta["tabKey"]>(
    tabParam && EXTENSION_REGISTRY.some((e) => e.tabKey === tabParam) ? tabParam : "power-audit"
  );

  useEffect(() => {
    if (tabParam && EXTENSION_REGISTRY.some((e) => e.tabKey === tabParam)) {
      setActiveTab(tabParam);
    }
  }, [tabParam]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-50 sm:text-3xl">
          Bộ Công Cụ Tương Tác &amp; <span className="text-amber-400">Cố Vấn AI</span>
        </h1>
        <p className="mt-1.5 text-sm text-slate-400">
          Tất cả số liệu bạn nhập được tự động lưu ngay trên trình duyệt (localStorage) — không cần đăng nhập.
        </p>
      </div>

      {/* Extension Tabs */}
      <div className="flex flex-wrap gap-2">
        {EXTENSION_REGISTRY.map((ext) => (
          <button
            key={ext.id}
            onClick={() => setActiveTab(ext.tabKey)}
            className={`rounded-xl border px-3.5 py-2 text-xs font-semibold transition sm:text-sm ${
              activeTab === ext.tabKey
                ? "border-amber-400 bg-amber-500/20 text-amber-300"
                : "border-[#25314d] bg-[#131a2a] text-slate-300 hover:border-slate-500"
            }`}
          >
            {ext.nameVi}
          </button>
        ))}
      </div>

      {activeTab === "power-audit" && <PowerAuditPanel />}
      {activeTab === "thresholds" && <AccountThresholdsPanel />}
      {activeTab === "daily" && <DailyChecklistPanel />}
      {activeTab === "calculators" && <SpdAndTreasurePanel />}
    </div>
  );
}

export default function ToolsPage() {
  return (
    <Suspense fallback={<div className="text-sm text-slate-400">Đang tải bộ công cụ...</div>}>
      <ToolsContent />
    </Suspense>
  );
}

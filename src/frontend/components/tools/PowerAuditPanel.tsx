"use client";

import { useMemo, useRef, useState } from "react";
import { analyzeCurrentPower, parseGameNumber } from "@/extensions/power-audit";
import type { AiAuditResponse } from "@/backend/audit-service";
import type { EphemeralImageInput } from "@/backend/gemini-advisor";
import type { BudgetTier, ClassBranchSlug, PowerAuditInput } from "@/database/types";
import { useLocalStorage } from "@/frontend/hooks/useLocalStorage";
import { SeverityBadge, TierBadge, VerdictBadge } from "@/frontend/components/ui/Badges";
import {
  AlertTriangle,
  Bot,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Flame,
  ImagePlus,
  Info,
  Loader2,
  RotateCcw,
  Shield,
  Sparkles,
  Trash2,
} from "lucide-react";

const DEFAULT_AUDIT_INPUT: PowerAuditInput = {
  level: 55,
  combatPower: 195000,
  serverDay: 7,
  classBranch: "sorcerer",
  budget: "light",
  currentMap: "Rặng Núi Tro Tàn V",
  totalClassLevel: 44,
  t2ClassLevel: 14,
  // Khớp mẫu thực tế bảng Thuộc Tính Nhân Vật (Tổng Hợp) trong game
  atkFlat: 15400,
  defFlat: 11100,
  hpFlat: 56000,
  playerSpd: 8970,
  bossSpd: 5200,
  critRatePct: 1.6,
  critDmgPct: 50,
  critResPct: 6.39,
  blockRatePct: 6.91,
  blockDmgResPct: 100,
  accuracyPct: 10,
  buffDmgPct: 4,
  dmgResPct: 5.36,
  healBuffPct: 10.2,
  monsterDmgPct: 3.5,
  monsterDmgResPct: 3,
  effectHitFlat: 2140,
  effectResFlat: 850,
  elementalMasteryFlat: 728,
  elementalMasteryPct: 0,
  elementalResFlat: 0,
  physicalMasteryFlat: 226,
  physicalResFlat: 0,
  harmonyWind: 783,
  harmonyWater: 600,
  harmonyFire: 302,
  harmonyLight: 595,
  harmonyDark: 825,
  equipmentNote: "",
  relicNote: "",
  equippedSkillsNote: "",
  fantomonTeamNote: "",
  stellatie: 140,
  skillTickets: 30,
  dawnium: 2600,
  fateFruits: 180,
  petCrystals: 45,
  aurodrasilEnergy: 1650,
  spareGearShards: 16,
  relicRollPct: 48,
  userQuestion: "",
};

interface QueuedScreenshot extends EphemeralImageInput {
  name: string;
}

function fileToBase64(file: File): Promise<QueuedScreenshot> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result || "");
      const commaIdx = dataUrl.indexOf(",");
      const base64 = commaIdx >= 0 ? dataUrl.slice(commaIdx + 1) : dataUrl;
      resolve({
        name: file.name || "screenshot.png",
        mimeType: file.type || "image/png",
        base64,
      });
    };
    reader.onerror = () => reject(new Error("Không thể đọc tệp ảnh."));
    reader.readAsDataURL(file);
  });
}

function renderFormattedAdvice(text: string) {
  return text.split("\n").map((line, lineIdx) => {
    const parts = line.split(/(\*\*[^*]+\*\*)/g);
    return (
      <div key={lineIdx} className={line.trim() === "" ? "h-2" : ""}>
        {parts.map((part, pIdx) =>
          part.startsWith("**") && part.endsWith("**") ? (
            <strong key={pIdx} className="font-bold text-amber-300">
              {part.slice(2, -2)}
            </strong>
          ) : (
            <span key={pIdx}>{part}</span>
          )
        )}
      </div>
    );
  });
}

function GameNumberField({
  label,
  hint,
  value,
  onChange,
  suffix,
  accent,
  step = 1,
}: {
  label: string;
  hint?: string;
  value: number;
  onChange: (num: number) => void;
  suffix?: string;
  accent?: "boss" | "def";
  step?: number;
}) {
  const [text, setText] = useState(String(value));
  const [focused, setFocused] = useState(false);

  const displayValue = focused ? text : String(value);

  const adjust = (delta: number) => {
    const next = Math.max(0, Number((value + delta).toFixed(2)));
    onChange(next);
    setText(String(next));
  };

  return (
    <label className="space-y-1 text-xs">
      <span className="flex items-center justify-between gap-1 text-slate-300">
        <span className="truncate font-semibold">{label}</span>
        {suffix && <span className="shrink-0 font-mono text-[10px] text-slate-400">{suffix}</span>}
      </span>
      <div
        className={`flex items-center overflow-hidden rounded-xl border bg-[#0b0f19] ${
          accent === "boss"
            ? "border-amber-500/40 focus-within:border-amber-400"
            : "border-[#2b364d] focus-within:border-sky-400"
        }`}
      >
        <button
          type="button"
          onClick={() => adjust(-step)}
          className="px-2 py-2 font-mono text-sm font-bold text-slate-400 transition hover:bg-[#192238] hover:text-amber-300"
          aria-label={`Giảm ${label}`}
        >
          −
        </button>
        <input
          type="text"
          inputMode="decimal"
          value={displayValue}
          onFocus={() => {
            setText(String(value));
            setFocused(true);
          }}
          onChange={(e) => {
            setText(e.target.value);
            onChange(parseGameNumber(e.target.value));
          }}
          onBlur={() => setFocused(false)}
          placeholder="VD: 15.4K"
          className="w-full min-w-0 bg-transparent px-1.5 py-2 text-center font-mono text-slate-100 outline-none"
        />
        <button
          type="button"
          onClick={() => adjust(step)}
          className="px-2 py-2 font-mono text-sm font-bold text-slate-400 transition hover:bg-[#192238] hover:text-amber-300"
          aria-label={`Tăng ${label}`}
        >
          +
        </button>
      </div>
      {hint && <span className="block text-[10px] leading-snug text-slate-400">{hint}</span>}
    </label>
  );
}

export function PowerAuditPanel() {
  const [input, setInput, resetInput] = useLocalStorage<PowerAuditInput>(
    "sxs_v1_power_audit_v2",
    DEFAULT_AUDIT_INPUT
  );
  const [showSurvival, setShowSurvival] = useState(false);
  const [queuedImages, setQueuedImages] = useState<QueuedScreenshot[]>([]);
  const [aiResult, setAiResult] = useState<AiAuditResponse | null>(null);
  const [loadingAi, setLoadingAi] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const report = useMemo(() => analyzeCurrentPower(input), [input]);

  const setNum = (field: keyof PowerAuditInput, val: number) => {
    setInput((prev) => ({ ...prev, [field]: Number.isFinite(val) ? val : 0 }));
  };

  async function handleFilesSelected(files: FileList | null) {
    if (!files || files.length === 0) return;
    const remainingSlots = Math.max(0, 3 - queuedImages.length);
    const chosen = Array.from(files)
      .filter((f) => ["image/png", "image/jpeg", "image/webp"].includes(f.type) && f.size <= 3_000_000)
      .slice(0, remainingSlots);
    if (chosen.length === 0) {
      setAiError("Chỉ chấp nhận ảnh PNG/JPG/WEBP dung lượng ≤ 3MB mỗi ảnh.");
      return;
    }
    try {
      const loaded = await Promise.all(chosen.map(fileToBase64));
      setQueuedImages((prev) => [...prev, ...loaded].slice(0, 3));
      setAiError(null);
    } catch {
      setAiError("Không thể đọc tệp ảnh vừa chọn.");
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  async function handlePasteImage(e: React.ClipboardEvent) {
    const items = e.clipboardData?.items;
    if (!items) return;
    const imageFiles: File[] = [];
    for (const item of Array.from(items)) {
      if (["image/png", "image/jpeg", "image/webp"].includes(item.type)) {
        const f = item.getAsFile();
        if (f && f.size <= 3_000_000) imageFiles.push(f);
      }
    }
    if (imageFiles.length === 0) return;
    const remainingSlots = Math.max(0, 3 - queuedImages.length);
    try {
      const loaded = await Promise.all(imageFiles.slice(0, remainingSlots).map(fileToBase64));
      setQueuedImages((prev) => [...prev, ...loaded].slice(0, 3));
      setAiError(null);
    } catch {
      setAiError("Không thể đọc ảnh vừa dán từ clipboard.");
    }
  }

  async function handleAskGemini() {
    setLoadingAi(true);
    setAiError(null);
    const imagesToSend: EphemeralImageInput[] = queuedImages.map(({ base64, mimeType }) => ({
      base64,
      mimeType,
    }));
    try {
      const res = await fetch("/api/ai-advisor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...input,
          ephemeralImages: imagesToSend,
        }),
      });
      if (!res.ok) {
        const err = (await res.json()) as { error?: string };
        throw new Error(err.error || "Không thể phân tích lúc này.");
      }
      const data = (await res.json()) as AiAuditResponse;
      setAiResult(data);
      // Clear screenshots from RAM only after successful analysis (keep on error for retry)
      setQueuedImages([]);
    } catch (e) {
      setAiError(e instanceof Error ? e.message : "Lỗi kết nối máy chủ phân tích.");
    } finally {
      setLoadingAi(false);
    }
  }

  return (
    <div className="space-y-6" onPaste={handlePasteImage}>
      {/* Header */}
      <div className="flex flex-col gap-3 rounded-3xl border border-amber-500/30 bg-gradient-to-r from-[#17213a] to-[#131a2a] p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2 text-amber-300">
            <Sparkles className="h-5 w-5" />
            <h2 className="text-lg font-bold">Kiểm Tra Sức Mạnh &amp; Tối Ưu Sát Thương Lên Boss</h2>
          </div>
          <p className="mt-1 text-xs text-slate-300">
            Thiết kế khớp y hệt bảng <strong>Thuộc Tính Nhân Vật → Tổng Hợp</strong> trong game bản Việt Nam. Bạn có thể gõ thẳng kiểu <code className="text-amber-300">15.4K</code>, <code className="text-amber-300">8.97K</code>, <code className="text-amber-300">2.14K</code> hoặc dán ảnh chụp bảng thuộc tính (<code>Ctrl+V</code>) để AI tự đọc rồi xóa ảnh ngay.
          </p>
        </div>
        <button
          onClick={() => {
            resetInput();
            setQueuedImages([]);
            setAiResult(null);
          }}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-[#2b364d] bg-[#0e1422] px-4 py-2 text-xs font-semibold text-slate-300 hover:border-amber-400/50 hover:text-amber-300"
        >
          <RotateCcw className="h-3.5 w-3.5" /> Nạp mẫu thực tế
        </button>
      </div>

      {/* Quick Cheat-Sheet: Where Boss DPS actually comes from (Tab Chi Tiết in game) */}
      <div className="rounded-2xl border border-sky-500/30 bg-sky-500/5 p-4 text-xs text-slate-300">
        <div className="flex items-center gap-2 font-bold text-sky-300">
          <Info className="h-4 w-4 shrink-0" />
          Đọc nhanh 6 nguồn tăng Sát Thương Boss thực (xem ở tab &ldquo;Chi Tiết&rdquo; trong game):
        </div>
        <div className="mt-2 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          <div>• <strong>Trang Bị:</strong> Nguồn lớn nhất của <em>Công, Tốc Độ, Tinh Thông Nguyên Tố</em> (né dòng <em>BUFF Trị Liệu</em> nếu là DPS).</div>
          <div>• <strong>Cổ Vật:</strong> Nguồn duy nhất của <em>5 hệ Hòa Hợp</em> &amp; <em>5 hệ Lá Chắn</em> — dồn 4 ô 1 hệ chính, tránh dàn trải 5 hệ!</div>
          <div>• <strong>BUFF Đồng Hành:</strong> Nguồn chính của <em>BUFF ST %</em> (Lv 20) &amp; <em>Chí Mạng / Chính Xác / Chặn</em> (Lv 50).</div>
          <div>• <strong>Khám Phá Bản Đồ &amp; Guild:</strong> Cộng thẳng <em>Tỷ Lệ Chí Mạng %</em> &amp; <em>Tăng ST Với Quái Vật %</em>.</div>
          <div>• <strong>Chính Xác % vs Trúng Hiệu Quả:</strong> <em>Chính Xác %</em> chống Boss Chặn đòn; <em>Trúng Hiệu Quả</em> (số) giúp gắn debuff Ăn Mòn/Chậm.</div>
          <div>• <strong>Ngoại Hình (Skin):</strong> Cộng rất nhỏ (~54 Công, 1% ST Quái) — không nên tốn tài nguyên quý.</div>
        </div>
      </div>

      {/* Main Form Grid */}
      <div className="grid gap-5 lg:grid-cols-2">
        {/* LEFT: Mirroring Thuộc Tính Nhân Vật -> Tổng Hợp */}
        <div className="space-y-5">
          {/* 1A: Account Info */}
          <div className="rounded-3xl border border-[#25314d] bg-[#131a2a] p-5 space-y-4">
            <h3 className="text-sm font-bold text-slate-100">1. Hồ Sơ Tài Khoản &amp; Thuộc Tính Chính</h3>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              <GameNumberField label="Cấp hiện tại" step={1} value={input.level} onChange={(v) => setNum("level", v)} />
              <GameNumberField label="Lực chiến (LC)" step={5000} hint="Gõ 195K hoặc 195000" value={input.combatPower} onChange={(v) => setNum("combatPower", v)} />
              <GameNumberField label="Ngày server" step={1} value={input.serverDay} onChange={(v) => setNum("serverDay", v)} />
              <label className="space-y-1 text-xs">
                <span className="font-semibold text-slate-300">Nhánh nghề</span>
                <select value={input.classBranch} onChange={(e) => setInput((p) => ({ ...p, classBranch: e.target.value as ClassBranchSlug }))} className="w-full rounded-xl border border-[#2b364d] bg-[#0b0f19] px-2.5 py-2 text-slate-100 outline-none focus:border-amber-400">
                  <option value="sorcerer">Thuật Sĩ / Đại Pháp Sư</option>
                  <option value="sage">Hiền Triết / Bí Thuật Sư</option>
                  <option value="duelist">Đấu Sĩ / Cuồng Chiến</option>
                  <option value="knight">Kỵ Sĩ / Thánh Kỵ Sĩ</option>
                </select>
              </label>
              <label className="space-y-1 text-xs">
                <span className="font-semibold text-slate-300">Ngân sách</span>
                <select value={input.budget} onChange={(e) => setInput((p) => ({ ...p, budget: e.target.value as BudgetTier }))} className="w-full rounded-xl border border-[#2b364d] bg-[#0b0f19] px-2.5 py-2 text-slate-100 outline-none focus:border-amber-400">
                  <option value="f2p">F2P (Cày chay)</option>
                  <option value="light">Nạp nhẹ</option>
                  <option value="mid">Nạp vừa</option>
                </select>
              </label>
              <label className="space-y-1 text-xs">
                <span className="font-semibold text-slate-300">Tổng nghề / T2</span>
                <div className="grid grid-cols-2 gap-1.5">
                  <input type="number" title="Tổng cấp nghề (/48)" value={input.totalClassLevel} onChange={(e) => setNum("totalClassLevel", Number(e.target.value) || 0)} className="w-full rounded-xl border border-[#2b364d] bg-[#0b0f19] px-2 py-2 font-mono text-slate-100 outline-none focus:border-amber-400" />
                  <input type="number" title="Cấp nghề T2 (/16)" value={input.t2ClassLevel} onChange={(e) => setNum("t2ClassLevel", Number(e.target.value) || 0)} className="w-full rounded-xl border border-[#2b364d] bg-[#0b0f19] px-2 py-2 font-mono text-slate-100 outline-none focus:border-amber-400" />
                </div>
              </label>

              {/* 4 Thuộc Tính Chính trong game */}
              <GameNumberField label="Công" step={500} suffix="Số (15.4K)" value={input.atkFlat ?? 0} onChange={(v) => setNum("atkFlat", v)} accent="boss" />
              <GameNumberField label="Thủ" step={500} suffix="Số (11.1K)" value={input.defFlat ?? 0} onChange={(v) => setNum("defFlat", v)} />
              <GameNumberField label="HP" step={1000} suffix="Số (56K)" value={input.hpFlat ?? 0} onChange={(v) => setNum("hpFlat", v)} />
              <GameNumberField label="Tốc Độ (Bạn)" step={200} suffix="8.97K" value={input.playerSpd} onChange={(v) => setNum("playerSpd", v)} accent="boss" />
              <GameNumberField label="Tốc Độ Boss" step={200} suffix="0 = bỏ qua" value={input.bossSpd} onChange={(v) => setNum("bossSpd", v)} />
              <label className="space-y-1 text-xs">
                <span className="font-semibold text-slate-300">Map / Ải đang đi</span>
                <input type="text" value={input.currentMap} onChange={(e) => setInput((p) => ({ ...p, currentMap: e.target.value }))} className="w-full rounded-xl border border-[#2b364d] bg-[#0b0f19] px-3 py-2 text-slate-100 outline-none focus:border-amber-400" />
              </label>
            </div>
          </div>

          {/* 1B: Boss DPS Core Stats (Exact VN names) */}
          <div className="rounded-3xl border border-amber-500/35 bg-[#131a2a] p-5 space-y-4">
            <div className="flex items-center gap-2 text-sm font-bold text-amber-300">
              <Flame className="h-4 w-4" />
              2. Chỉ Số Tăng Sát Thương Lên Boss (Điền Từ Bảng &ldquo;Tổng Hợp&rdquo;)
            </div>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              <GameNumberField label="Tỷ Lệ Chí Mạng" suffix="%" hint="Rất quan trọng! Cần > 20–40%" value={input.critRatePct} onChange={(v) => setNum("critRatePct", v)} accent="boss" />
              <GameNumberField label="ST Chí Mạng" suffix="%" hint="Gốc 50%, tăng từ đồ & ngọc" value={input.critDmgPct ?? 50} onChange={(v) => setNum("critDmgPct", v)} accent="boss" />
              <GameNumberField label="Chính Xác" suffix="%" hint="Chống Boss Chặn đòn (≠ Trúng HQ)" value={input.accuracyPct} onChange={(v) => setNum("accuracyPct", v)} accent="boss" />
              <GameNumberField label="BUFF ST" suffix="%" hint="Nhân thẳng ST (từ Đồng Hành Lv 20)" value={input.buffDmgPct ?? 0} onChange={(v) => setNum("buffDmgPct", v)} accent="boss" />
              <GameNumberField label="Tăng ST Với Quái Vật" suffix="%" hint="Từ Khám Phá Bản Đồ & Guild" value={input.monsterDmgPct ?? 0} onChange={(v) => setNum("monsterDmgPct", v)} accent="boss" />
              <GameNumberField label="Trúng Hiệu Quả" step={100} suffix="Số (2.14K)" hint="Gắn debuff Ăn Mòn / Làm Chậm" value={input.effectHitFlat ?? 0} onChange={(v) => setNum("effectHitFlat", v)} accent="boss" />
              <GameNumberField label="Tinh Thông Nguyên Tố" step={50} suffix="Số (728)" hint="Lõi ST Thuật Sĩ & Hiền Triết" value={input.elementalMasteryFlat ?? 0} onChange={(v) => setNum("elementalMasteryFlat", v)} accent="boss" />
              <GameNumberField label="Tinh Thông Vật Lý" step={50} suffix="Số (226)" hint="Lõi ST Đấu Sĩ / Cuồng Chiến" value={input.physicalMasteryFlat ?? 0} onChange={(v) => setNum("physicalMasteryFlat", v)} accent="boss" />
              <GameNumberField label="BUFF Trị Liệu" suffix="%" hint="Dòng LC ảo nếu bạn chơi DPS!" value={input.healBuffPct ?? 0} onChange={(v) => setNum("healBuffPct", v)} />
            </div>

            {/* 5 Elemental Harmonies (from Relics) */}
            <div className="rounded-2xl border border-[#25314d] bg-[#0e1422] p-3.5 space-y-2.5">
              <div className="text-xs font-bold text-sky-300">
                Hòa Hợp 5 Nguyên Tố (Từ Cổ Vật — Số phẳng)
              </div>
              <div className="grid grid-cols-5 gap-2">
                <GameNumberField label="Gió" value={input.harmonyWind ?? 0} onChange={(v) => setNum("harmonyWind", v)} />
                <GameNumberField label="Nước" value={input.harmonyWater ?? 0} onChange={(v) => setNum("harmonyWater", v)} />
                <GameNumberField label="Lửa" value={input.harmonyFire ?? 0} onChange={(v) => setNum("harmonyFire", v)} />
                <GameNumberField label="Sáng" value={input.harmonyLight ?? 0} onChange={(v) => setNum("harmonyLight", v)} />
                <GameNumberField label="Tối" value={input.harmonyDark ?? 0} onChange={(v) => setNum("harmonyDark", v)} />
              </div>
            </div>

            {/* Collapsible Survival & Resistance Section */}
            <div className="rounded-2xl border border-[#25314d] bg-[#0e1422] p-3.5">
              <button
                type="button"
                onClick={() => setShowSurvival((s) => !s)}
                className="flex w-full items-center justify-between text-xs font-bold text-slate-200"
              >
                <span className="flex items-center gap-1.5">
                  <Shield className="h-4 w-4 text-sky-400" />
                  Thuộc Tính Phòng Thủ, Chặn &amp; Kháng (Bắt buộc cho Kỵ Sĩ / Đi ải khó)
                </span>
                {showSurvival ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
              </button>
              {showSurvival && (
                <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
                  <GameNumberField label="Tỷ Lệ Chặn" suffix="%" hint="Kỵ Sĩ cần đẩy > 100%" value={input.blockRatePct} onChange={(v) => setNum("blockRatePct", v)} />
                  <GameNumberField label="Kháng Chặn ST" suffix="%" value={input.blockDmgResPct ?? 100} onChange={(v) => setNum("blockDmgResPct", v)} />
                  <GameNumberField label="Kháng Chí Mạng" suffix="%" value={input.critResPct ?? 0} onChange={(v) => setNum("critResPct", v)} />
                  <GameNumberField label="Kháng ST" suffix="%" value={input.dmgResPct ?? 0} onChange={(v) => setNum("dmgResPct", v)} />
                  <GameNumberField label="Kháng ST Từ Quái" suffix="%" value={input.monsterDmgResPct ?? 0} onChange={(v) => setNum("monsterDmgResPct", v)} />
                  <GameNumberField label="Kháng Hiệu Quả" suffix="Số" value={input.effectResFlat ?? 0} onChange={(v) => setNum("effectResFlat", v)} />
                  <GameNumberField label="Kháng Nguyên Tố" suffix="Số (Mũ)" value={input.elementalResFlat ?? 0} onChange={(v) => setNum("elementalResFlat", v)} />
                  <GameNumberField label="Kháng Vật Lý" suffix="Số (Áo)" value={input.physicalResFlat ?? 0} onChange={(v) => setNum("physicalResFlat", v)} />
                </div>
              )}
            </div>
          </div>
        </div>

        {/* RIGHT: Surplus Inventory + Deep Build Context + Ephemeral Image OCR */}
        <div className="rounded-3xl border border-[#25314d] bg-[#131a2a] p-5 space-y-4">
          <h3 className="text-sm font-bold text-sky-300">3. Kho Đồ Đang Thừa, Trang Bị / Skill &amp; Đọc Ảnh Game</h3>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <GameNumberField label="Stellatie" step={10} value={input.stellatie} onChange={(v) => setNum("stellatie", v)} />
            <GameNumberField label="Vé Kỹ Năng" step={5} value={input.skillTickets} onChange={(v) => setNum("skillTickets", v)} />
            <GameNumberField label="Dawnium" step={100} value={input.dawnium} onChange={(v) => setNum("dawnium", v)} />
            <GameNumberField label="Trái Định Mệnh" step={10} value={input.fateFruits} onChange={(v) => setNum("fateFruits", v)} />
            <GameNumberField label="Tinh Thể Pet" step={5} value={input.petCrystals} onChange={(v) => setNum("petCrystals", v)} />
            <GameNumberField label="NL Bí Bảo" step={100} value={input.aurodrasilEnergy} onChange={(v) => setNum("aurodrasilEnergy", v)} />
            <GameNumberField label="Mảnh Đồ Dư" step={1} value={input.spareGearShards} onChange={(v) => setNum("spareGearShards", v)} />
            <GameNumberField label="% Cổ Vật Vùng" step={5} suffix="%" value={input.relicRollPct} onChange={(v) => setNum("relicRollPct", v)} />
          </div>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <input type="text" value={input.equipmentNote ?? ""} onChange={(e) => setInput((p) => ({ ...p, equipmentNote: e.target.value }))} placeholder="Trang bị 5 ô (VD: VK Vàng Tinh Thông, Mũ Tím Kháng NT...)" className="w-full rounded-xl border border-[#2b364d] bg-[#0b0f19] px-3 py-2 text-xs text-slate-100 placeholder-slate-500 outline-none focus:border-sky-400" />
            <input type="text" value={input.relicNote ?? ""} onChange={(e) => setInput((p) => ({ ...p, relicNote: e.target.value }))} placeholder="Cổ Vật & Cộng Hưởng (VD: 4 ô Ánh Sáng, có Lucky Statue...)" className="w-full rounded-xl border border-[#2b364d] bg-[#0b0f19] px-3 py-2 text-xs text-slate-100 placeholder-slate-500 outline-none focus:border-sky-400" />
            <input type="text" value={input.equippedSkillsNote ?? ""} onChange={(e) => setInput((p) => ({ ...p, equippedSkillsNote: e.target.value }))} placeholder="Bộ Skill đang lắp (4 Chiến Kỹ + 4 Bí Thuật)" className="w-full rounded-xl border border-[#2b364d] bg-[#0b0f19] px-3 py-2 text-xs text-slate-100 placeholder-slate-500 outline-none focus:border-sky-400" />
            <input type="text" value={input.fantomonTeamNote ?? ""} onChange={(e) => setInput((p) => ({ ...p, fantomonTeamNote: e.target.value }))} placeholder="Đội hình 4 Ảo Thú (VD: Ô 1 Zeioletus, Ô 2-4...)" className="w-full rounded-xl border border-[#2b364d] bg-[#0b0f19] px-3 py-2 text-xs text-slate-100 placeholder-slate-500 outline-none focus:border-sky-400" />
          </div>

          {/* Ephemeral Screenshot OCR Dropzone */}
          <div className="rounded-2xl border border-dashed border-sky-400/45 bg-sky-500/5 p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-bold text-sky-300">
                <ImagePlus className="h-4 w-4" />
                Đọc ảnh chụp bảng Thuộc Tính / Đồ (Tối đa 3 ảnh • Ctrl+V hoặc Chọn file)
              </div>
              <input ref={fileInputRef} type="file" accept="image/png,image/jpeg,image/webp" multiple onChange={(e) => handleFilesSelected(e.target.files)} className="hidden" />
              <button type="button" onClick={() => fileInputRef.current?.click()} disabled={queuedImages.length >= 3} className="rounded-full border border-sky-400/50 bg-sky-500/15 px-3 py-1 text-xs font-semibold text-sky-200 hover:bg-sky-500/25 disabled:opacity-50">
                + Chọn ảnh ({queuedImages.length}/3)
              </button>
            </div>
            <p className="mt-1 text-[11px] text-slate-400">
              Chụp bảng <em>Thuộc Tính Nhân Vật</em> hoặc <em>Trang Bị/Túi đồ</em> để AI đọc nhanh. <strong>Ảnh tự động xóa sạch khỏi bộ nhớ ngay sau khi phân tích, không lưu trữ.</strong>
            </p>
            {queuedImages.length > 0 && (
              <div className="mt-2.5 flex flex-wrap gap-2">
                {queuedImages.map((img, i) => (
                  <span key={`${img.name}-${i}`} className="inline-flex items-center gap-1.5 rounded-full border border-[#2b364d] bg-[#0e1422] px-3 py-1 text-[11px] text-slate-200">
                    <span className="max-w-[140px] truncate">{img.name}</span>
                    <button type="button" onClick={() => setQueuedImages((prev) => prev.filter((_, idx) => idx !== i))} className="text-red-300 hover:text-red-200" aria-label="Xóa ảnh">
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>

          <textarea
            rows={2}
            value={input.userQuestion ?? ""}
            onChange={(e) => setInput((p) => ({ ...p, userQuestion: e.target.value }))}
            placeholder="Câu hỏi tình huống riêng cho AI (VD: Làm sao kéo Chí Mạng từ 1.6% lên nhanh nhất để đánh Boss?)..."
            className="w-full rounded-xl border border-[#2b364d] bg-[#0b0f19] px-3 py-2 text-xs text-slate-100 placeholder-slate-500 outline-none focus:border-amber-400"
          />

          <button
            onClick={handleAskGemini}
            disabled={loadingAi}
            className="sxs-btn-primary flex w-full items-center justify-center gap-2 px-4 py-3 text-sm transition hover:opacity-90 disabled:opacity-60"
          >
            {loadingAi ? <Loader2 className="h-4 w-4 animate-spin" /> : <Bot className="h-4 w-4" />}
            {loadingAi
              ? queuedImages.length > 0
                ? `Đang đọc ${queuedImages.length} ảnh & phân tích bằng Gemini AI...`
                : "Đang gọi Gemini AI phân tích sâu..."
              : queuedImages.length > 0
                ? `Đọc ${queuedImages.length} Ảnh + Phân Tích Sâu (Tự Xóa Ảnh)`
                : "Phân Tích Chuyên Sâu Bằng Gemini AI"}
          </button>
        </div>
      </div>

      {/* Gemini AI Output Box */}
      {aiError && (
        <div className="rounded-2xl border border-red-500/40 bg-red-500/10 p-4 text-xs text-red-200">
          {aiError}
        </div>
      )}
      {aiResult && (
        <div className="rounded-3xl border border-amber-400/40 bg-gradient-to-br from-[#1b243f] to-[#131a2a] p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-sm font-bold text-amber-300">
              <Bot className="h-5 w-5" />
              Phân Tích Chuyên Sâu Từ Cố Vấn AI
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {aiResult.imagesProcessed > 0 && (
                <span className="rounded-full border border-emerald-400/40 bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-300">
                  Đã đọc {aiResult.imagesProcessed} ảnh &amp; đã xóa khỏi bộ nhớ
                </span>
              )}
              <span className="rounded-full border border-sky-400/40 bg-sky-500/15 px-2.5 py-0.5 font-mono text-[11px] text-sky-300">
                {aiResult.aiMode === "gemini" ? `Gemini Live (${aiResult.modelUsed})` : "Rule Engine Fallback"}
              </span>
            </div>
          </div>
          {aiResult.fallbackReason && (
            <p className="mt-1.5 text-[11px] text-amber-200/80">{aiResult.fallbackReason}</p>
          )}
          <div className="mt-3 space-y-1 text-xs leading-relaxed text-slate-200 sm:text-sm">
            {renderFormattedAdvice(aiResult.aiAdvice)}
          </div>
        </div>
      )}

      {/* Instant Rule Engine Results */}
      <div className="space-y-5">
        <div className="rounded-3xl border border-[#25314d] bg-[#131a2a] p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <TierBadge tier={report.detectedTier} />
              <h3 className="text-base font-bold text-slate-100">{report.lcVerdictTitle}</h3>
            </div>
            <SeverityBadge severity={report.lcStatus} label={`${report.lcRatioPct}% mốc chuẩn`} />
          </div>
          <p className="mt-2 text-xs leading-relaxed text-slate-300 sm:text-sm">{report.lcVerdictSummary}</p>

          {report.warnings.length > 0 && (
            <div className="mt-3 space-y-1.5 rounded-2xl border border-red-500/30 bg-red-500/10 p-3.5">
              {report.warnings.map((w) => (
                <div key={w} className="flex items-start gap-2 text-xs font-medium text-red-200">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-red-400" />
                  <span>{w}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          {report.gachaDecisions.map((g) => (
            <div key={g.channel} className="rounded-3xl border border-[#25314d] bg-[#131a2a] p-4">
              <h4 className="text-xs font-bold text-slate-100">{g.title}</h4>
              <div className="mt-2">
                <VerdictBadge action={g.action} label={g.actionLabel} />
              </div>
              <p className="mt-2 text-xs leading-relaxed text-slate-300">{g.reason}</p>
            </div>
          ))}
        </div>

        <div className="grid gap-5 lg:grid-cols-2">
          <div className="rounded-3xl border border-[#25314d] bg-[#131a2a] p-5">
            <h3 className="text-sm font-bold text-emerald-300">Chẩn Đoán Sát Thương Boss Thực (Khớp Thuộc Tính Game)</h3>
            <ul className="mt-3 space-y-2 text-xs leading-relaxed text-slate-300">
              {report.realPowerActions.map((a) => (
                <li key={a} className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                  <span>{a}</span>
                </li>
              ))}
            </ul>
          </div>
          <div className="rounded-3xl border border-[#25314d] bg-[#131a2a] p-5">
            <h3 className="text-sm font-bold text-sky-300">Kế Hoạch Đi Map &amp; Cày Đồ / Giữ Lượt</h3>
            <ul className="mt-3 space-y-2 text-xs leading-relaxed text-slate-300">
              {report.mapAndGearPlan.map((m) => (
                <li key={m} className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-sky-400" />
                  <span>{m}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="rounded-3xl border border-[#25314d] bg-[#131a2a] p-5">
          <h3 className="text-base font-bold text-amber-300">Bảng Phán Quyết Đồ Đang Thừa: Dùng Ngay Hay Để Dành?</h3>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full min-w-[580px] text-left text-xs">
              <thead>
                <tr className="border-b border-[#25314d] text-slate-400">
                  <th className="py-2 pr-3">Vật Phẩm / Tài Nguyên</th>
                  <th className="py-2 pr-3">Đang Có</th>
                  <th className="py-2 pr-3">Phán Quyết</th>
                  <th className="py-2">Hướng Dẫn Chi Tiết</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1f2940]">
                {report.inventoryVerdicts.map((v) => (
                  <tr key={v.item}>
                    <td className="py-2.5 pr-3 font-semibold text-slate-100">{v.item}</td>
                    <td className="py-2.5 pr-3 font-mono text-sky-300">{v.amountLabel}</td>
                    <td className="py-2.5 pr-3">
                      <VerdictBadge action={v.action} label={v.actionLabel} />
                    </td>
                    <td className="py-2.5 text-slate-300">{v.advice}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}

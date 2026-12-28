"use client";

import { useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  Camera,
  CheckCircle2,
  ImagePlus,
  Loader2,
  Trash2,
  X,
  Zap,
} from "lucide-react";
import type { ClassBranchSlug, PowerAuditInput } from "@/database/types";
import { OCR_SLOTS, type OcrSlotId } from "@/extensions/local-ocr-parser";
import { useLocalOcr, type OcrSlotInputMap } from "@/frontend/hooks/useLocalOcr";

interface Props {
  title: string;
  subtitle: string;
  mode?: "7-slot" | "single";
  classBranch?: ClassBranchSlug;
  onStatsExtracted: (stats: Partial<PowerAuditInput>) => void;
}

interface SlotEntry {
  file: File;
  previewUrl: string;
}

const SLOT_CONFIG: ReadonlyArray<{ id: OcrSlotId; label: string }> = [
  { id: "stats_top", label: "1. Thuộc tính trên" },
  { id: "stats_bottom", label: "2. Thuộc tính dưới" },
  { id: "tech_1", label: "3. Kỹ thuật 1" },
  { id: "tech_2", label: "4. Kỹ thuật 2" },
  { id: "arcana_1", label: "5. Bí thuật 1" },
  { id: "arcana_2", label: "6. Bí thuật 2" },
  { id: "fantomon", label: "7. Fantomon" },
];

export function ScreenshotStatUploader({
  title,
  subtitle,
  mode = "7-slot",
  classBranch,
  onStatsExtracted,
}: Props) {
  const multiInputRef = useRef<HTMLInputElement | null>(null);
  const slotInputRef = useRef<HTMLInputElement | null>(null);
  const targetSlotRef = useRef<OcrSlotId>("stats_top");

  const [slotFiles, setSlotFiles] = useState<Partial<Record<OcrSlotId, SlotEntry>>>({});
  const slotFilesRef = useRef(slotFiles);
  slotFilesRef.current = slotFiles;

  const [status, setStatus] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  const { runLocalOcr, isScanning, progress } = useLocalOcr();

  useEffect(() => {
    return () => {
      for (const entry of Object.values(slotFilesRef.current)) {
        if (entry) URL.revokeObjectURL(entry.previewUrl);
      }
    };
  }, []);

  const filledSlotIds = OCR_SLOTS.filter((id) => Boolean(slotFiles[id]));
  const filledCount = filledSlotIds.length;

  const assignFiles = (files: File[], explicitSlot?: OcrSlotId) => {
    const imageFiles = files.filter(
      (f) => f.type.startsWith("image/") || /\.(png|jpe?g|webp)$/i.test(f.name)
    );
    if (imageFiles.length === 0) return;

    setStatus(null);
    setSlotFiles((prev) => {
      const next = { ...prev };

      if (mode === "single") {
        const prevEntry = next.stats_top;
        if (prevEntry) URL.revokeObjectURL(prevEntry.previewUrl);
        next.stats_top = {
          file: imageFiles[0],
          previewUrl: URL.createObjectURL(imageFiles[0]),
        };
        return next;
      }

      if (explicitSlot) {
        const prevEntry = next[explicitSlot];
        if (prevEntry) URL.revokeObjectURL(prevEntry.previewUrl);
        next[explicitSlot] = {
          file: imageFiles[0],
          previewUrl: URL.createObjectURL(imageFiles[0]),
        };
        return next;
      }

      let fileIdx = 0;
      for (const slotId of OCR_SLOTS) {
        if (fileIdx >= imageFiles.length) break;
        if (!next[slotId]) {
          const file = imageFiles[fileIdx++];
          next[slotId] = {
            file,
            previewUrl: URL.createObjectURL(file),
          };
        }
      }
      return next;
    });
  };

  const clearSlot = (slotId: OcrSlotId) => {
    setSlotFiles((prev) => {
      const entry = prev[slotId];
      if (!entry) return prev;
      URL.revokeObjectURL(entry.previewUrl);
      const next = { ...prev };
      delete next[slotId];
      return next;
    });
  };

  const clearAll = () => {
    setSlotFiles((prev) => {
      for (const entry of Object.values(prev)) {
        if (entry) URL.revokeObjectURL(entry.previewUrl);
      }
      return {};
    });
    setStatus(null);
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLDivElement>) => {
    const items = e.clipboardData?.items;
    if (!items) return;
    const pastedFiles: File[] = [];
    for (const item of Array.from(items)) {
      if (item.type.startsWith("image/")) {
        const file = item.getAsFile();
        if (file) pastedFiles.push(file);
      }
    }
    if (pastedFiles.length > 0) {
      e.preventDefault();
      assignFiles(pastedFiles);
    }
  };

  const handleQuickScan = async () => {
    if (filledCount === 0 || isScanning) return;
    setStatus(null);

    const inputMap: OcrSlotInputMap = {};
    for (const slotId of filledSlotIds) {
      const entry = slotFiles[slotId];
      if (entry) inputMap[slotId] = entry.file;
    }

    try {
      const result = await runLocalOcr(inputMap, classBranch);
      onStatsExtracted(result.stats);
      setStatus({
        type: "success",
        message: `Đã nhận diện ${result.detectedFieldsCount} chỉ số từ ${filledCount} ảnh.`,
      });
    } catch {
      setStatus({
        type: "error",
        message: "Không thể đọc ảnh. Vui lòng thử ảnh rõ nét hơn hoặc nhập tay bên dưới.",
      });
    }
  };

  const singleEntry = slotFiles.stats_top;

  return (
    <div
      onPaste={handlePaste}
      tabIndex={0}
      className="rounded-2xl border border-dashed border-[var(--accent-primary)]/45 bg-[var(--accent-primary-soft)]/50 p-4 space-y-3 transition focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]"
    >
      <input
        ref={multiInputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        multiple={mode === "7-slot"}
        className="hidden"
        onChange={(e) => {
          const files = e.target.files ? Array.from(e.target.files) : [];
          if (files.length > 0) assignFiles(files);
          e.target.value = "";
        }}
      />
      <input
        ref={slotInputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        className="hidden"
        onChange={(e) => {
          const files = e.target.files ? Array.from(e.target.files) : [];
          if (files.length > 0) assignFiles(files, targetSlotRef.current);
          e.target.value = "";
        }}
      />

      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--accent-primary)] text-white shadow-sm">
            {isScanning ? <Loader2 className="h-5 w-5 animate-spin" /> : <Camera className="h-5 w-5" />}
          </div>
          <div>
            <div className="text-xs font-extrabold text-[var(--text-primary)]">{title}</div>
            <p className="mt-0.5 text-[11px] text-[var(--text-secondary)]">
              {subtitle} · Hỗ trợ <kbd className="font-mono">Ctrl+V</kbd>
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={isScanning}
            onClick={() => multiInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-1.5 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent-primary)] disabled:opacity-60"
          >
            <ImagePlus className="h-3.5 w-3.5" />
            {mode === "7-slot" ? "Chọn nhiều ảnh" : "Chọn ảnh"}
          </button>

          {filledCount > 0 && (
            <button
              type="button"
              disabled={isScanning}
              onClick={clearAll}
              className="inline-flex items-center gap-1 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-semibold text-[var(--text-muted)] hover:text-red-500 disabled:opacity-60"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Xóa hết
            </button>
          )}
        </div>
      </div>

      {/* 7-Slot Grid */}
      {mode === "7-slot" ? (
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:grid-cols-7">
          {SLOT_CONFIG.map((slot) => {
            const entry = slotFiles[slot.id];
            return (
              <div
                key={slot.id}
                role="button"
                tabIndex={0}
                onClick={() => {
                  if (isScanning) return;
                  targetSlotRef.current = slot.id;
                  slotInputRef.current?.click();
                }}
                onKeyDown={(e) => {
                  if ((e.key === "Enter" || e.key === " ") && !isScanning) {
                    e.preventDefault();
                    targetSlotRef.current = slot.id;
                    slotInputRef.current?.click();
                  }
                }}
                className={`group relative flex flex-col overflow-hidden rounded-xl border text-left transition cursor-pointer ${
                  entry
                    ? "border-[var(--accent-primary)] bg-[var(--bg-surface)]"
                    : "border-dashed border-[var(--border-subtle)] bg-[var(--bg-surface)]/70 hover:border-[var(--accent-primary)]/60"
                }`}
              >
                <div className="relative flex h-20 w-full items-center justify-center overflow-hidden bg-[var(--bg-muted)]">
                  {entry ? (
                    <>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={entry.previewUrl}
                        alt={slot.label}
                        className="h-full w-full object-cover"
                      />
                      <button
                        type="button"
                        aria-label={`Xóa ${slot.label}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          clearSlot(slot.id);
                        }}
                        className="absolute right-1 top-1 flex h-5 w-5 items-center justify-center rounded-full bg-black/65 text-white hover:bg-red-600"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </>
                  ) : (
                    <ImagePlus className="h-5 w-5 text-[var(--text-muted)] transition group-hover:text-[var(--accent-primary)]" />
                  )}
                </div>
                <div className="px-2 py-1.5 text-[11px] font-bold text-[var(--text-secondary)] truncate">
                  {slot.label}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        singleEntry && (
          <div className="flex items-center justify-between gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-2.5">
            <div className="flex items-center gap-3 min-w-0">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={singleEntry.previewUrl}
                alt="Ảnh đã chọn"
                className="h-12 w-12 shrink-0 rounded-lg object-cover border border-[var(--border-subtle)]"
              />
              <div className="min-w-0">
                <div className="truncate text-xs font-bold text-[var(--text-primary)]">
                  {singleEntry.file.name || "Ảnh đã dán"}
                </div>
                <div className="text-[11px] text-[var(--text-muted)]">
                  {(singleEntry.file.size / 1024).toFixed(0)} KB
                </div>
              </div>
            </div>
            <button
              type="button"
              disabled={isScanning}
              aria-label="Xóa ảnh"
              onClick={() => clearSlot("stats_top")}
              className="rounded-full p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-muted)] hover:text-red-500"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )
      )}

      {/* Action Button */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          disabled={isScanning || filledCount === 0}
          onClick={() => void handleQuickScan()}
          className="inline-flex items-center gap-1.5 rounded-full bg-[var(--accent-primary)] px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:opacity-95 disabled:opacity-50"
        >
          {isScanning ? (
            <>
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              {`Đang đọc ảnh ${progress ? progress.label : ""}...`}
            </>
          ) : (
            <>
              <Zap className="h-3.5 w-3.5" />
              Quét ảnh
            </>
          )}
        </button>
      </div>

      {/* Status */}
      {status && (
        <div
          className={`flex items-start gap-2 rounded-xl border px-3 py-2 text-xs font-semibold ${
            status.type === "success"
              ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
              : "border-amber-500/40 bg-amber-500/10 text-amber-800 dark:text-amber-200"
          }`}
        >
          {status.type === "success" ? (
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
          ) : (
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          )}
          <span>{status.message}</span>
        </div>
      )}
    </div>
  );
}

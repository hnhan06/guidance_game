"use client";

import { useRef, useState } from "react";
import { Camera, CheckCircle2, ImagePlus, Loader2, AlertCircle } from "lucide-react";
import type { PowerAuditInput } from "@/database/types";

interface Props {
  title: string;
  subtitle: string;
  onStatsExtracted: (stats: Partial<PowerAuditInput>) => void;
}

async function compressImageToBase64(file: File): Promise<{ base64: string; mimeType: string }> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Không thể đọc tệp ảnh."));
    reader.onload = () => {
      const dataUrl = String(reader.result || "");
      const img = new Image();
      img.onerror = () => reject(new Error("Tệp không phải hình ảnh hợp lệ."));
      img.onload = () => {
        const maxDim = 1600;
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          const ratio = Math.min(maxDim / width, maxDim / height);
          width = Math.round(width * ratio);
          height = Math.round(height * ratio);
        }
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          resolve({
            base64: dataUrl.split(",")[1] || "",
            mimeType: file.type || "image/jpeg",
          });
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        const compressed = canvas.toDataURL("image/jpeg", 0.85);
        resolve({
          base64: compressed.split(",")[1] || "",
          mimeType: "image/jpeg",
        });
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  });
}

export function ScreenshotStatUploader({ title, subtitle, onStatsExtracted }: Props) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  const processFile = async (file: File) => {
    setLoading(true);
    setStatus(null);
    try {
      const { base64, mimeType } = await compressImageToBase64(file);
      const res = await fetch("/api/ocr-stats", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ imageBase64: base64, mimeType }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        setStatus({
          type: "error",
          message: json.errorVi || "Không thể đọc thông số từ ảnh.",
        });
        return;
      }

      onStatsExtracted(json.stats as Partial<PowerAuditInput>);
      const warningText =
        Array.isArray(json.warningsVi) && json.warningsVi.length > 0
          ? ` (${json.warningsVi[0]})`
          : "";
      setStatus({
        type: "success",
        message: `Đã nhận diện ${json.detectedFieldsCount} chỉ số từ ảnh! Kiểm tra lại các ô bên dưới.${warningText}`,
      });
    } catch {
      setStatus({
        type: "error",
        message: "Lỗi khi xử lý hoặc gửi ảnh lên máy chủ OCR.",
      });
    } finally {
      setLoading(false);
    }
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLDivElement>) => {
    const items = e.clipboardData?.items;
    if (!items) return;
    for (const item of Array.from(items)) {
      if (item.type.startsWith("image/")) {
        const file = item.getAsFile();
        if (file) {
          e.preventDefault();
          void processFile(file);
          return;
        }
      }
    }
  };

  return (
    <div
      onPaste={handlePaste}
      tabIndex={0}
      className="rounded-2xl border border-dashed border-[var(--accent-primary)]/45 bg-[var(--accent-primary-soft)]/50 p-4 transition focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--accent-primary)] text-white shadow-sm">
            {loading ? <Loader2 className="h-5 w-5 animate-spin" /> : <Camera className="h-5 w-5" />}
          </div>
          <div>
            <div className="text-xs font-extrabold text-[var(--text-primary)]">{title}</div>
            <p className="mt-0.5 text-[11px] text-[var(--text-secondary)]">
              {subtitle} (Hỗ trợ chọn ảnh, kéo thả hoặc dán trực tiếp <kbd className="font-mono">Ctrl+V</kbd>).
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <input
            ref={inputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) void processFile(file);
              e.target.value = "";
            }}
          />
          <button
            type="button"
            disabled={loading}
            onClick={() => inputRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-full bg-[var(--accent-primary)] px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:opacity-95 disabled:opacity-60"
          >
            <ImagePlus className="h-3.5 w-3.5" />
            {loading ? "Đang đọc ảnh..." : "Chọn ảnh thông số"}
          </button>
        </div>
      </div>

      {status && (
        <div
          className={`mt-3 flex items-start gap-2 rounded-xl border px-3 py-2 text-xs font-semibold ${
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

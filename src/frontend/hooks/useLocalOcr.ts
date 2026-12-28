"use client";

import { useCallback, useState } from "react";
import type { ClassBranchSlug } from "@/database/types";
import {
  OCR_SLOTS,
  mergeSevenSlotOcrResults,
  type OcrSlotId,
  type SevenSlotOcrResult,
} from "@/extensions/local-ocr-parser";

export interface LocalOcrProgress {
  current: number;
  total: number;
  slot: OcrSlotId;
  label: string;
}

export type OcrSlotInputMap = Partial<Record<OcrSlotId, File | Blob | string>>;

function clampByte(value: number): number {
  return value < 0 ? 0 : value > 255 ? 255 : value;
}

/**
 * Browser-only Canvas preprocessing: grayscale + contrast boost to improve
 * tesseract.js accuracy on dark/stylized game UI screenshots.
 */
async function preprocessImageForOcr(
  source: File | Blob | string
): Promise<Blob | File | string> {
  if (typeof window === "undefined" || typeof document === "undefined") {
    return source;
  }

  let objectUrl: string | null = null;
  try {
    const imgSrc =
      typeof source === "string" ? source : (objectUrl = URL.createObjectURL(source));

    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.crossOrigin = "anonymous";
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("Không thể đọc ảnh để quét OCR."));
      el.src = imgSrc;
    });

    const scale = img.naturalWidth > 0 && img.naturalWidth < 900 ? 1.5 : 1;
    const width = Math.max(1, Math.round(img.naturalWidth * scale));
    const height = Math.max(1, Math.round(img.naturalHeight * scale));

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return source;

    ctx.drawImage(img, 0, 0, width, height);

    const imageData = ctx.getImageData(0, 0, width, height);
    const data = imageData.data;
    const contrast = 1.45;

    for (let i = 0; i < data.length; i += 4) {
      const gray = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
      const boosted = clampByte((gray - 128) * contrast + 128);
      data[i] = boosted;
      data[i + 1] = boosted;
      data[i + 2] = boosted;
    }

    ctx.putImageData(imageData, 0, 0);

    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob((result) => resolve(result), "image/png")
    );
    return blob ?? source;
  } catch {
    return source;
  } finally {
    if (objectUrl) {
      URL.revokeObjectURL(objectUrl);
    }
  }
}

export function useLocalOcr() {
  const [isScanning, setIsScanning] = useState(false);
  const [progress, setProgress] = useState<LocalOcrProgress | null>(null);
  const [error, setError] = useState<string | null>(null);

  const runLocalOcr = useCallback(
    async (
      slots: OcrSlotInputMap,
      classBranch?: ClassBranchSlug
    ): Promise<SevenSlotOcrResult> => {
      const activeSlots = OCR_SLOTS.filter((slot) => Boolean(slots[slot]));
      if (activeSlots.length === 0) {
        return mergeSevenSlotOcrResults({}, classBranch);
      }

      setIsScanning(true);
      setError(null);
      setProgress({
        current: 0,
        total: activeSlots.length,
        slot: activeSlots[0],
        label: `0/${activeSlots.length}`,
      });

      const slotTexts: Partial<Record<OcrSlotId, string>> = {};
      let worker: Awaited<ReturnType<typeof import("tesseract.js")["createWorker"]>> | null =
        null;

      try {
        const { createWorker } = await import("tesseract.js");
        worker = await createWorker(["vie", "eng"]);

        for (let i = 0; i < activeSlots.length; i++) {
          const slot = activeSlots[i];
          setProgress({
            current: i + 1,
            total: activeSlots.length,
            slot,
            label: `${i + 1}/${activeSlots.length}`,
          });

          const source = slots[slot];
          if (!source) continue;

          const processed = await preprocessImageForOcr(source);
          const {
            data: { text },
          } = await worker.recognize(processed);
          slotTexts[slot] = text ?? "";
        }

        return mergeSevenSlotOcrResults(slotTexts, classBranch);
      } catch (err) {
        const message =
          err instanceof Error && err.message
            ? err.message
            : "Quét OCR cục bộ thất bại. Vui lòng thử lại hoặc dùng Quét sâu bằng AI.";
        setError(message);
        throw err;
      } finally {
        if (worker) {
          await worker.terminate().catch(() => undefined);
        }
        setIsScanning(false);
        setProgress(null);
      }
    },
    []
  );

  return {
    runLocalOcr,
    isScanning,
    progress,
    error,
  };
}

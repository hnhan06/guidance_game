import { NextRequest, NextResponse } from "next/server";
import {
  extractStatsFromScreenshot,
  type OcrImageInput,
} from "@/backend/ocr-stats-service";

export async function POST(req: NextRequest) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { ok: false, errorVi: "Không thể đọc JSON từ yêu cầu." },
      { status: 400 }
    );
  }

  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return NextResponse.json(
      { ok: false, errorVi: "Payload OCR không hợp lệ." },
      { status: 400 }
    );
  }

  const record = body as Record<string, unknown>;
  const result =
    record.images !== undefined
      ? await extractStatsFromScreenshot({
          images: record.images as OcrImageInput[],
        })
      : await extractStatsFromScreenshot({
          imageBase64: typeof record.imageBase64 === "string" ? record.imageBase64 : "",
          mimeType: typeof record.mimeType === "string" ? record.mimeType : "",
        });

  if (!result.ok) {
    return NextResponse.json(result, { status: result.status });
  }

  return NextResponse.json(result, { status: 200 });
}

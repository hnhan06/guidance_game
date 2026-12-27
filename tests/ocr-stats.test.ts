import { describe, expect, it, vi } from "vitest";
import {
  extractStatsFromScreenshot,
  sanitizeExtractedStatsJson,
  validateOcrImagePayload,
} from "@/backend/ocr-stats-service";
import { POST } from "@/app/api/ocr-stats/route";
import { NextRequest } from "next/server";

const TINY_PNG_BASE64 =
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=";

describe("Hardened Gemini Vision OCR (/api/ocr-stats)", () => {
  it("validates MIME type, base64 format, and 3.5MB payload limit", () => {
    expect(validateOcrImagePayload(TINY_PNG_BASE64, "image/png").ok).toBe(true);
    expect(validateOcrImagePayload(TINY_PNG_BASE64, "image/svg+xml").ok).toBe(false);
    expect(validateOcrImagePayload("not-valid-base64!@#", "image/png").ok).toBe(false);
    expect(validateOcrImagePayload("A".repeat(5_000_000), "image/jpeg").ok).toBe(false);
  });

  it("sanitizes flat vs percentage stats cleanly", () => {
    const { stats, detectedFieldsCount } = sanitizeExtractedStatsJson({
      characterName: "KiemSiSEA",
      classBranch: "Thuật Sĩ",
      level: "98",
      combatPower: "2.4M",
      atkFlat: "65,000",
      elementalMasteryFlat: "3,450",
      critRatePct: "42.5%",
      critDmgPct: 145,
      accuracyPct: "28%",
      playerSpd: "16,200",
    });

    expect(detectedFieldsCount).toBe(10);
    expect(stats.classBranch).toBe("sorcerer");
    expect(stats.combatPower).toBe(2_400_000);
    expect(stats.atkFlat).toBe(65_000);
    expect(stats.elementalMasteryFlat).toBe(3_450);
    expect(stats.critRatePct).toBe(42.5);
    expect(stats.accuracyPct).toBe(28);
  });

  it("returns 503 with needsApiKey when GEMINI_API_KEY is missing", async () => {
    const prev = process.env.GEMINI_API_KEY;
    delete process.env.GEMINI_API_KEY;
    try {
      const res = await extractStatsFromScreenshot({
        imageBase64: TINY_PNG_BASE64,
        mimeType: "image/png",
      });
      expect(res.ok).toBe(false);
      if (!res.ok) {
        expect(res.status).toBe(503);
        expect(res.needsApiKey).toBe(true);
      }
    } finally {
      if (prev !== undefined) process.env.GEMINI_API_KEY = prev;
    }
  });

  it("uses x-goog-api-key header (never query param) and falls back on 404", async () => {
    const calls: Array<{ url: string; headers: Record<string, string> }> = [];
    const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      calls.push({ url, headers: (init?.headers as Record<string, string>) ?? {} });
      if (calls.length === 1) {
        return new Response("Not Found", { status: 404 });
      }
      return new Response(
        JSON.stringify({
          candidates: [
            {
              content: {
                parts: [
                  {
                    text: JSON.stringify({
                      level: 100,
                      combatPower: 2100000,
                      atkFlat: 62000,
                      elementalMasteryFlat: 4200,
                    }),
                  },
                ],
              },
            },
          ],
        }),
        { status: 200 }
      );
    });

    const res = await extractStatsFromScreenshot(
      { imageBase64: TINY_PNG_BASE64, mimeType: "image/png" },
      { apiKey: "test-secret-key", fetchImpl: fetchMock as unknown as typeof fetch }
    );

    expect(calls.length).toBe(2);
    expect(calls[0].url).not.toContain("key=");
    expect(calls[0].headers["x-goog-api-key"]).toBe("test-secret-key");
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.stats.level).toBe(100);
      expect(res.stats.elementalMasteryFlat).toBe(4200);
    }
  });

  it("short-circuits immediately on 401 without trying fallback models", async () => {
    const fetchMock = vi.fn(async () => new Response("Unauthorized", { status: 401 }));
    const res = await extractStatsFromScreenshot(
      { imageBase64: TINY_PNG_BASE64, mimeType: "image/png" },
      { apiKey: "bad-key", fetchImpl: fetchMock as unknown as typeof fetch }
    );

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.status).toBe(401);
    }
  });

  it("returns 400 on malformed JSON in /api/ocr-stats POST handler", async () => {
    const req = new NextRequest("http://localhost:3000/api/ocr-stats", {
      method: "POST",
      body: "{bad-json",
      headers: { "Content-Type": "application/json" },
    });
    const res = await POST(req);
    expect(res.status).toBe(400);
  });
});

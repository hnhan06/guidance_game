import { describe, expect, it, vi } from "vitest";
import {
  extractStatsFromScreenshot,
  sanitizeExtractedStatsJson,
  validateOcrImagePayload,
  validateOcrImagesPayload,
} from "@/backend/ocr-stats-service";
import { POST } from "@/app/api/ocr-stats/route";
import { CATALOG_SKILLS } from "@/database/catalog/index";
import { FANTOMONS } from "@/database/fantomons";
import { NextRequest } from "next/server";

const TINY_PNG_BASE64 =
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=";

describe("OpenRouter Vision OCR (/api/ocr-stats)", () => {
  it("validates MIME type, base64 format, 3.5MB per-image limit, and 1-7 image count", () => {
    expect(validateOcrImagePayload(TINY_PNG_BASE64, "image/png").ok).toBe(true);
    expect(validateOcrImagePayload(TINY_PNG_BASE64, "image/svg+xml").ok).toBe(false);
    expect(validateOcrImagePayload("not-valid-base64!@#", "image/png").ok).toBe(false);
    expect(validateOcrImagePayload("A".repeat(5_000_000), "image/jpeg").ok).toBe(false);

    // 1-7 images accepted
    expect(
      validateOcrImagesPayload({
        images: Array.from({ length: 7 }, () => ({
          imageBase64: TINY_PNG_BASE64,
          mimeType: "image/png",
        })),
      }).ok
    ).toBe(true);

    // Backward-compatible single image accepted
    expect(
      validateOcrImagesPayload({
        imageBase64: TINY_PNG_BASE64,
        mimeType: "image/webp",
      }).ok
    ).toBe(true);

    // 0 images rejected
    expect(validateOcrImagesPayload({ images: [] }).ok).toBe(false);

    // >7 images rejected
    expect(
      validateOcrImagesPayload({
        images: Array.from({ length: 8 }, () => ({
          imageBase64: TINY_PNG_BASE64,
          mimeType: "image/png",
        })),
      }).ok
    ).toBe(false);
  });

  it("sanitizes flat vs percentage stats and resolves equippedLoadout against CATALOG_SKILLS and FANTOMONS", () => {
    const sampleTech = CATALOG_SKILLS.find(
      (s) => s.slotType === "technique" && s.classBranch === "sorcerer"
    )!;
    const sampleArcana = CATALOG_SKILLS.find(
      (s) => s.slotType === "arcana" && s.classBranch === "sorcerer"
    )!;
    const sampleFantomon = FANTOMONS[0];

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
      equippedLoadout: {
        techniques: [sampleTech.nameVi, "NonExistentSkillXYZ"],
        arcana: [sampleArcana.slug],
        mainFantomonId: sampleFantomon.nameVi,
      },
    });

    expect(detectedFieldsCount).toBe(13);
    expect(stats.classBranch).toBe("sorcerer");
    expect(stats.combatPower).toBe(2_400_000);
    expect(stats.atkFlat).toBe(65_000);
    expect(stats.elementalMasteryFlat).toBe(3_450);
    expect(stats.critRatePct).toBe(42.5);
    expect(stats.accuracyPct).toBe(28);
    expect(stats.equippedLoadout).toEqual({
      techniques: [sampleTech.slug],
      arcana: [sampleArcana.slug],
      mainFantomonId: sampleFantomon.id,
    });
  });

  it("returns 503 with needsApiKey when OPENROUTER_API_KEY is missing", async () => {
    const prevOpenRouter = process.env.OPENROUTER_API_KEY;
    const prevGemini = process.env.GEMINI_API_KEY;
    delete process.env.OPENROUTER_API_KEY;
    process.env.GEMINI_API_KEY = "should-not-be-used";
    try {
      const res = await extractStatsFromScreenshot({
        imageBase64: TINY_PNG_BASE64,
        mimeType: "image/png",
      });
      expect(res.ok).toBe(false);
      if (!res.ok) {
        expect(res.status).toBe(503);
        expect(res.needsApiKey).toBe(true);
        expect(res.errorVi).not.toContain("GEMINI");
      }
    } finally {
      if (prevOpenRouter !== undefined) process.env.OPENROUTER_API_KEY = prevOpenRouter;
      if (prevGemini !== undefined) process.env.GEMINI_API_KEY = prevGemini;
      else delete process.env.GEMINI_API_KEY;
    }
  });

  it("calls OpenRouter chat/completions with Bearer header, sends multiple images, and falls back on 404/429/5xx", async () => {
    const prevModel = process.env.OPENROUTER_VISION_MODEL;
    process.env.OPENROUTER_VISION_MODEL = "custom/vision-model";
    const calls: Array<{ url: string; headers: Record<string, string>; model: string; imageCount: number }> = [];

    const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      const body = JSON.parse(String(init?.body ?? "{}")) as {
        model: string;
        messages: Array<{ content: string | Array<{ type: string }> }>;
      };
      const userContent = body.messages[1]?.content;
      const imageCount = Array.isArray(userContent)
        ? userContent.filter((c) => c.type === "image_url").length
        : 0;

      calls.push({
        url,
        headers: (init?.headers as Record<string, string>) ?? {},
        model: body.model,
        imageCount,
      });

      if (calls.length === 1) return new Response("Not Found", { status: 404 });
      if (calls.length === 2) return new Response("Rate Limited", { status: 429 });

      return new Response(
        JSON.stringify({
          choices: [
            {
              message: {
                content: JSON.stringify({
                  level: 100,
                  combatPower: 2100000,
                  atkFlat: 62000,
                  elementalMasteryFlat: 4200,
                }),
              },
            },
          ],
        }),
        { status: 200 }
      );
    });

    try {
      const res = await extractStatsFromScreenshot(
        {
          images: [
            { imageBase64: TINY_PNG_BASE64, mimeType: "image/png" },
            { imageBase64: TINY_PNG_BASE64, mimeType: "image/jpeg" },
          ],
        },
        { apiKey: "or-test-key", fetchImpl: fetchMock as unknown as typeof fetch }
      );

      expect(calls.length).toBe(3);
      expect(calls[0].url).toBe("https://openrouter.ai/api/v1/chat/completions");
      expect(calls[0].headers["Authorization"]).toBe("Bearer or-test-key");
      expect(calls[0].imageCount).toBe(2);
      expect(calls.map((c) => c.model)).toEqual([
        "custom/vision-model",
        "openai/gpt-4o-mini",
        "qwen/qwen2.5-vl-72b-instruct:free",
      ]);

      expect(res.ok).toBe(true);
      if (res.ok) {
        expect(res.stats.level).toBe(100);
        expect(res.stats.elementalMasteryFlat).toBe(4200);
        expect(res.modelUsed).toBe("qwen/qwen2.5-vl-72b-instruct:free");
      }
    } finally {
      if (prevModel !== undefined) process.env.OPENROUTER_VISION_MODEL = prevModel;
      else delete process.env.OPENROUTER_VISION_MODEL;
    }
  });

  it("never exposes internal model names in user-facing errorVi when all fallback models fail", async () => {
    const fetchMock = vi.fn(async () => new Response("Server Error", { status: 502 }));
    const res = await extractStatsFromScreenshot(
      { imageBase64: TINY_PNG_BASE64, mimeType: "image/png" },
      { apiKey: "or-test-key", fetchImpl: fetchMock as unknown as typeof fetch }
    );

    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.status).toBe(502);
      expect(res.errorVi).not.toContain("gpt-4o-mini");
      expect(res.errorVi).not.toContain("qwen");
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

  it("POST /api/ocr-stats handles both { images } and { imageBase64, mimeType }, and returns 400 on malformed JSON", async () => {
    const badReq = new NextRequest("http://localhost:3000/api/ocr-stats", {
      method: "POST",
      body: "{bad-json",
      headers: { "Content-Type": "application/json" },
    });
    expect((await POST(badReq)).status).toBe(400);

    const tooManyReq = new NextRequest("http://localhost:3000/api/ocr-stats", {
      method: "POST",
      body: JSON.stringify({
        images: Array.from({ length: 8 }, () => ({
          imageBase64: TINY_PNG_BASE64,
          mimeType: "image/png",
        })),
      }),
      headers: { "Content-Type": "application/json" },
    });
    expect((await POST(tooManyReq)).status).toBe(400);

    const prevKey = process.env.OPENROUTER_API_KEY;
    delete process.env.OPENROUTER_API_KEY;
    try {
      const multiReq = new NextRequest("http://localhost:3000/api/ocr-stats", {
        method: "POST",
        body: JSON.stringify({
          images: [{ imageBase64: TINY_PNG_BASE64, mimeType: "image/png" }],
        }),
        headers: { "Content-Type": "application/json" },
      });
      expect((await POST(multiReq)).status).toBe(503);

      const legacyReq = new NextRequest("http://localhost:3000/api/ocr-stats", {
        method: "POST",
        body: JSON.stringify({
          imageBase64: TINY_PNG_BASE64,
          mimeType: "image/png",
        }),
        headers: { "Content-Type": "application/json" },
      });
      expect((await POST(legacyReq)).status).toBe(503);
    } finally {
      if (prevKey !== undefined) process.env.OPENROUTER_API_KEY = prevKey;
    }
  });
});

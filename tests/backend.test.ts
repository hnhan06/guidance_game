import { describe, expect, it } from "vitest";
import { normalizeText, searchAll, searchWiki } from "@/backend/search-engine";
import { runPowerAuditWithAI } from "@/backend/audit-service";
import type { PowerAuditInput } from "@/database/types";

const sampleInput: PowerAuditInput = {
  level: 55,
  combatPower: 195000,
  serverDay: 7,
  classBranch: "sorcerer",
  budget: "light",
  currentMap: "Cinder Ridge V",
  totalClassLevel: 48,
  t2ClassLevel: 16,
  elementalMasteryPct: 105,
  blockRatePct: 10,
  critRatePct: 35,
  accuracyPct: 20,
  playerSpd: 7200,
  bossSpd: 5000,
  stellatie: 100,
  skillTickets: 20,
  dawnium: 3200,
  fateFruits: 220,
  petCrystals: 60,
  aurodrasilEnergy: 3240,
  spareGearShards: 12,
  relicRollPct: 55,
};

describe("Backend Layer — Bilingual Search & AI Advisor", () => {
  it("normalizes Vietnamese diacritics & đ/Đ and matches bilingual queries (Review Focus #2)", () => {
    expect(normalizeText("Đá Ước Nguyện (Stellatie)")).toBe("da uoc nguyen stellatie");
    expect(searchAll("thuat si")[0]?.id).toContain("sorcerer");
    expect(searchAll("Nyxarchon")[0]?.id).toContain("nyxarchon");
    expect(searchAll("stellatie").some((d) => d.id.includes("stellatie"))).toBe(true);
    expect(searchAll("bi bao").length).toBeGreaterThan(0);
  });

  it("indexes giftcodes and equipment slots linking to 4-hub routes", () => {
    const codeResults = searchWiki("giftcode");
    expect(codeResults.length).toBeGreaterThan(0);
    expect(codeResults.some((d) => d.href === "/database?tab=codes")).toBe(true);

    const equipResults = searchWiki("vu khi tinh thong");
    expect(equipResults.length).toBeGreaterThan(0);
    expect(equipResults[0]?.href).toBe("/database?tab=equipment");
  });

  it("falls back safely when GEMINI_API_KEY is missing or fetch fails (Review Focus #3)", async () => {
    const noKeyRes = await runPowerAuditWithAI(sampleInput, { apiKey: "" });
    expect(noKeyRes.aiMode).toBe("fallback");
    expect(noKeyRes.ruleReport.detectedTier).toBe("T2");
    expect(noKeyRes.aiAdvice.length).toBeGreaterThan(20);

    const failFetch = (async () => {
      throw new Error("Network down");
    }) as unknown as typeof fetch;

    const netFailRes = await runPowerAuditWithAI(sampleInput, {
      apiKey: "fake-key",
      fetchFn: failFetch,
    });
    expect(netFailRes.aiMode).toBe("fallback");
    expect(netFailRes.ruleReport.inventoryVerdicts.length).toBeGreaterThan(0);
  });

  it("returns Gemini AI advice with maxOutputTokens 4096, thinkingBudget 0, and reports ephemeral imagesProcessed count", async () => {
    let capturedUrl = "";
    let capturedHeaders: Record<string, string> = {};
    let capturedBody: Record<string, unknown> = {};

    const okFetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
      capturedUrl = String(input);
      capturedHeaders = (init?.headers ?? {}) as Record<string, string>;
      capturedBody = JSON.parse(String(init?.body ?? "{}")) as Record<string, unknown>;
      return {
        ok: true,
        status: 200,
        json: async () => ({
          candidates: [
            {
              content: {
                parts: [{ text: "1. Chẩn đoán: Đã chạm 48/16, khóa Stellatie ngay!" }],
              },
            },
          ],
        }),
      };
    }) as unknown as typeof fetch;

    const okRes = await runPowerAuditWithAI(sampleInput, {
      apiKey: "test-key",
      fetchFn: okFetch,
      images: [{ base64: "AAAA", mimeType: "image/png" }],
    });
    expect(okRes.aiMode).toBe("gemini");
    expect(okRes.imagesProcessed).toBe(1);
    expect(okRes.aiAdvice).toContain("48/16");
    expect(capturedUrl).not.toContain("key=");
    expect(capturedHeaders["x-goog-api-key"]).toBe("test-key");
    const genCfg = capturedBody.generationConfig as Record<string, unknown>;
    expect(genCfg.maxOutputTokens).toBe(4096);
    expect(genCfg.thinkingConfig).toEqual({ thinkingBudget: 0 });
  });
});

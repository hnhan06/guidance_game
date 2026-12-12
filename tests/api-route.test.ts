import { describe, expect, it } from "vitest";
import { NextRequest } from "next/server";
import { POST } from "@/app/api/ai-advisor/route";

function makeReq(body: unknown) {
  return new NextRequest("http://localhost:3000/api/ai-advisor", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
}

describe("API Route /api/ai-advisor — Validation & Security", () => {
  it("returns 400 on malformed JSON", async () => {
    const res = await POST(makeReq("{not-valid-json"));
    expect(res.status).toBe(400);
  });

  it("returns 400 when required fields or enum values are invalid", async () => {
    const res1 = await POST(makeReq({ level: 55 }));
    expect(res1.status).toBe(400);

    const res2 = await POST(
      makeReq({
        level: 55,
        combatPower: 195000,
        classBranch: "hacker_class",
        budget: "light",
      })
    );
    expect(res2.status).toBe(400);
  });

  it("strips disallowed image MIME types (e.g., SVG) and returns 200 with ruleReport", async () => {
    const originalKey = process.env.GEMINI_API_KEY;
    process.env.GEMINI_API_KEY = "";
    try {
      const res = await POST(
        makeReq({
          level: 55,
          combatPower: 195000,
          serverDay: 7,
          classBranch: "sorcerer",
          budget: "light",
          currentMap: "Cinder Ridge V",
          totalClassLevel: 44,
          t2ClassLevel: 14,
          elementalMasteryPct: 0,
          blockRatePct: 6.91,
          critRatePct: 1.6,
          accuracyPct: 10,
          playerSpd: 8970,
          bossSpd: 5200,
          stellatie: 100,
          skillTickets: 20,
          dawnium: 2500,
          fateFruits: 150,
          petCrystals: 40,
          aurodrasilEnergy: 1500,
          spareGearShards: 10,
          relicRollPct: 45,
          ephemeralImages: [
            { base64: "PHN2Zz4=", mimeType: "image/svg+xml" },
          ],
        })
      );
      expect(res.status).toBe(200);
      const data = (await res.json()) as { imagesProcessed: number; aiMode: string; ruleReport: { detectedTier: string } };
      expect(data.imagesProcessed).toBe(0);
      expect(data.aiMode).toBe("fallback");
      expect(data.ruleReport.detectedTier).toBe("T2");
    } finally {
      if (originalKey !== undefined) {
        process.env.GEMINI_API_KEY = originalKey;
      }
    }
  });
});

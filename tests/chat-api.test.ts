import { afterEach, describe, expect, it, vi } from "vitest";
import { POST } from "@/app/api/chat/route";
import type { MlQaResponse } from "@/database/types";

function makeChatReq(body: unknown) {
  return new Request("http://localhost:3000/api/chat", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
}

describe("API Route /api/chat — Local ML Q&A Engine (Zero External LLM)", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("returns 400 on malformed JSON, empty question, missing question, or oversized question", async () => {
    const badJson = await POST(makeChatReq("{invalid-json"));
    expect(badJson.status).toBe(400);

    const emptyQuestion = await POST(makeChatReq({ question: "   " }));
    expect(emptyQuestion.status).toBe(400);

    const missingQuestion = await POST(makeChatReq({}));
    expect(missingQuestion.status).toBe(400);

    const tooLong = await POST(makeChatReq({ question: "a".repeat(1501) }));
    expect(tooLong.status).toBe(400);
  });

  it("answers Wiki questions locally as JSON MlQaResponse with 0 external fetch calls", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch");

    const res = await POST(
      makeChatReq({ question: "thứ tự tính sát thương né chặn chí mạng" })
    );
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toContain("application/json");
    expect(fetchSpy).not.toHaveBeenCalled();

    const data = (await res.json()) as MlQaResponse;
    expect(data.mode).toBe("bm25_instant");
    expect(data.answerMarkdown.length).toBeGreaterThan(30);
    expect(data.citations.length).toBeGreaterThan(0);
    expect(data.relatedQuestions.length).toBeGreaterThan(0);
    expect(data.matchedDocIds.length).toBeGreaterThan(0);
    expect(typeof data.latencyMs).toBe("number");
  });

  it("sanitizes malformed profile fields without throwing and injects personal audit advice", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch");

    const res = await POST(
      makeChatReq({
        question: "Acc mình cấp 55 nên tăng gì để vượt ải?",
        profile: {
          level: 55,
          combatPower: null,
          classBranch: "invalid_branch",
          budget: "whale_999",
          currentMap: "X".repeat(500),
        },
      })
    );
    expect(res.status).toBe(200);
    expect(fetchSpy).not.toHaveBeenCalled();

    const data = (await res.json()) as MlQaResponse;
    expect(data.intent).toBe("profile_advice");
    expect(data.answerMarkdown).toContain("Phân tích hồ sơ cá nhân");
    expect(data.answerMarkdown).toContain("T2");
  });

  it("supports onnx_hybrid mode when semanticScores are provided with 0 external fetch calls", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch");

    const res = await POST(
      makeChatReq({
        question: "code mới nhất hôm nay",
        semanticScores: [{ id: "faq:giftcode", score: 0.91 }],
      })
    );
    expect(res.status).toBe(200);
    expect(fetchSpy).not.toHaveBeenCalled();

    const data = (await res.json()) as MlQaResponse;
    expect(data.mode).toBe("onnx_hybrid");
    expect(data.intent).toBe("codes");
    expect(data.answerMarkdown.length).toBeGreaterThan(20);
  });
});

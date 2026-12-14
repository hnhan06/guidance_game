import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { POST } from "@/app/api/chat/route";
import { clearServerCache } from "@/backend/knowledge-rag";
import { streamGameChat, type ChatStreamEvent } from "@/backend/gemini-advisor";

function makeChatReq(body: unknown, headers?: Record<string, string>) {
  return new Request("http://localhost:3000/api/chat", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...headers,
    },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
}

async function readSseEvents(res: Response): Promise<ChatStreamEvent[]> {
  const text = await res.text();
  const events: ChatStreamEvent[] = [];
  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line.startsWith("data:")) continue;
    const jsonStr = line.slice(5).trim();
    if (!jsonStr || jsonStr === "[DONE]") continue;
    events.push(JSON.parse(jsonStr) as ChatStreamEvent);
  }
  return events;
}

function makeChunkedSseResponse(chunks: string[], status = 200): Response {
  const encoder = new TextEncoder();
  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      for (const chunk of chunks) {
        controller.enqueue(encoder.encode(chunk));
      }
      controller.close();
    },
  });
  return new Response(stream, {
    status,
    headers: { "Content-Type": "text/event-stream; charset=utf-8" },
  });
}

describe("API Route /api/chat & Non-Truncating Gemini SSE Streaming", () => {
  const originalApiKey = process.env.GEMINI_API_KEY;
  const originalModel = process.env.GEMINI_MODEL;

  beforeEach(() => {
    clearServerCache();
    delete process.env.GEMINI_MODEL;
  });

  afterEach(() => {
    vi.restoreAllMocks();
    if (originalApiKey !== undefined) {
      process.env.GEMINI_API_KEY = originalApiKey;
    } else {
      delete process.env.GEMINI_API_KEY;
    }
    if (originalModel !== undefined) {
      process.env.GEMINI_MODEL = originalModel;
    } else {
      delete process.env.GEMINI_MODEL;
    }
  });

  it("returns 400 on malformed JSON, empty question without images, and oversized base64 images", async () => {
    const badJson = await POST(makeChatReq("{invalid-json"));
    expect(badJson.status).toBe(400);

    const emptyQuestion = await POST(makeChatReq({ question: "   " }));
    expect(emptyQuestion.status).toBe(400);

    const hugeBase64 = "A".repeat(3_500_001);
    const oversizedImg = await POST(
      makeChatReq({
        question: "So sánh 2 món này",
        images: [{ base64: hugeBase64, mimeType: "image/png" }],
      })
    );
    expect(oversizedImg.status).toBe(400);
  });

  it("answers direct static knowledge match with 200, source knowledge_base, and 0 fetch calls", async () => {
    process.env.GEMINI_API_KEY = "test-key";
    const fetchSpy = vi.spyOn(globalThis, "fetch");

    const res = await POST(
      makeChatReq({ question: "thứ tự tính sát thương né chặn chí mạng" })
    );
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toContain("text/event-stream");

    const events = await readSseEvents(res);
    const meta = events.find((e) => e.type === "meta");
    const done = events.find((e) => e.type === "done");

    expect(meta?.type === "meta" && meta.source).toBe("knowledge_base");
    expect(meta?.type === "meta" && meta.sourceCitations.length).toBeGreaterThan(0);
    expect(done?.type === "done" && done.source).toBe("knowledge_base");
    expect(done?.type === "done" && done.fullText.length).toBeGreaterThan(30);
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("supports self-learning server cache hit on accent-variant query and forceRefresh bypass", async () => {
    process.env.GEMINI_API_KEY = "test-key";

    let callCount = 0;
    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockImplementation(async () => {
        callCount += 1;
        return makeChunkedSseResponse([
          `data: ${JSON.stringify({
            candidates: [
              { content: { parts: [{ text: `Lần gọi #${callCount}: ` }] } },
            ],
          })}\n\n`,
          `data: ${JSON.stringify({
            candidates: [
              {
                content: {
                  parts: [
                    {
                      text: "Ưu tiên đổi Nyxarchon trước nếu chơi Thuật Sĩ hoặc Hiền Giả.",
                    },
                  ],
                },
              },
            ],
          })}\n\n`,
        ]);
      });

    // 1. First general question (not a direct static KB match) -> calls Gemini and caches
    const res1 = await POST(
      makeChatReq({
        question: "Lộ trình build đồ và kỹ năng cho Hiền Triết đi leo tháp Mùa 2 thế nào?",
      })
    );
    expect(res1.status).toBe(200);
    const events1 = await readSseEvents(res1);
    const done1 = events1.find((e) => e.type === "done");
    expect(done1?.type === "done" && done1.source).toBe("gemini");
    expect(done1?.type === "done" && done1.cacheable).toBe(true);
    expect(done1?.type === "done" && done1.fullText).toContain("Nyxarchon");
    expect(fetchSpy).toHaveBeenCalledTimes(1);

    // 2. Second accent-variant question -> cache hit, 0 extra fetch calls
    const res2 = await POST(
      makeChatReq({
        question: "Lo trinh build do va ky nang cho Hien Triet di leo thap Mua 2 the nao?",
      })
    );
    expect(res2.status).toBe(200);
    const events2 = await readSseEvents(res2);
    const meta2 = events2.find((e) => e.type === "meta");
    const done2 = events2.find((e) => e.type === "done");
    expect(meta2?.type === "meta" && meta2.source).toBe("cache");
    expect(done2?.type === "done" && done2.source).toBe("cache");
    expect(done2?.type === "done" && done2.cacheable).toBe(false);
    expect(done2?.type === "done" && done2.fullText).toContain("Lần gọi #1");
    expect(fetchSpy).toHaveBeenCalledTimes(1);

    // 3. Third call with forceRefresh: true -> bypasses cache and calls Gemini again
    const res3 = await POST(
      makeChatReq({
        question: "Lộ trình build đồ và kỹ năng cho Hiền Triết đi leo tháp Mùa 2 thế nào?",
        forceRefresh: true,
      })
    );
    expect(res3.status).toBe(200);
    const events3 = await readSseEvents(res3);
    const done3 = events3.find((e) => e.type === "done");
    expect(done3?.type === "done" && done3.source).toBe("gemini");
    expect(done3?.type === "done" && done3.fullText).toContain("Lần gọi #2");
    expect(fetchSpy).toHaveBeenCalledTimes(2);
  });

  it("retries same model once without thinkingConfig on HTTP 400 and buffers split SSE chunks + malformed JSON safely", async () => {
    const requests: Array<{
      url: string;
      headers: Record<string, string>;
      body: Record<string, unknown>;
    }> = [];

    const mockFetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      const headers = (init?.headers ?? {}) as Record<string, string>;
      const body = JSON.parse(String(init?.body ?? "{}")) as Record<
        string,
        unknown
      >;
      requests.push({ url, headers, body });

      if (requests.length === 1) {
        return new Response(
          JSON.stringify({ error: { message: "Unknown field thinkingConfig" } }),
          { status: 400 }
        );
      }

      // Second request (same model, no thinkingConfig): split JSON across SSE packet boundaries + malformed line
      const fullPayload1 = JSON.stringify({
        candidates: [{ content: { parts: [{ text: "Phần 1: Đầy đủ " }] } }],
      });
      const splitIndex = Math.floor(fullPayload1.length / 2);
      const partA = `data: ${fullPayload1.slice(0, splitIndex)}`;
      const partB = `${fullPayload1.slice(splitIndex)}\n\n`;
      const malformedLine = `data: {broken-json-line\n\n`;
      const fullPayload2 = `data: ${JSON.stringify({
        candidates: [
          { content: { parts: [{ text: "Phần 2: Không bị cắt ngang." }] } },
        ],
      })}\n\n`;

      return makeChunkedSseResponse([partA, partB, malformedLine, fullPayload2]);
    }) as unknown as typeof fetch;

    const events: ChatStreamEvent[] = [];
    for await (const evt of streamGameChat(
      { question: "Cách build trang bị 5 ô tối ưu cho Đấu Sĩ T3?" },
      { apiKey: "secret-test-key", fetchFn: mockFetch }
    )) {
      events.push(evt);
    }

    expect(requests.length).toBe(2);
    // Same model retried!
    expect(requests[0].url).toBe(requests[1].url);
    expect(requests[0].url).not.toContain("key=");
    expect(requests[0].headers["x-goog-api-key"]).toBe("secret-test-key");
    expect(requests[1].headers["x-goog-api-key"]).toBe("secret-test-key");

    const genCfg1 = requests[0].body.generationConfig as Record<string, unknown>;
    const genCfg2 = requests[1].body.generationConfig as Record<string, unknown>;
    expect(genCfg1.maxOutputTokens).toBe(4096);
    expect(genCfg1.thinkingConfig).toEqual({ thinkingBudget: 0 });
    expect(genCfg2.maxOutputTokens).toBe(4096);
    expect(genCfg2.thinkingConfig).toBeUndefined();

    const deltas = events
      .filter((e): e is Extract<ChatStreamEvent, { type: "delta" }> => e.type === "delta")
      .map((e) => e.text)
      .join("");
    const done = events.find((e) => e.type === "done");

    expect(deltas).toBe("Phần 1: Đầy đủ Phần 2: Không bị cắt ngang.");
    expect(done?.type === "done" && done.source).toBe("gemini");
    expect(done?.type === "done" && done.fullText).toBe(
      "Phần 1: Đầy đủ Phần 2: Không bị cắt ngang."
    );
  });

  it("falls back cleanly to Local RAG when GEMINI_API_KEY is missing", async () => {
    process.env.GEMINI_API_KEY = "";

    const res = await POST(
      makeChatReq({
        question: "Kinh nghiệm phối đội hình Kỵ Sĩ và Thuật Sĩ khi đi phó bản cuối mùa?",
      })
    );
    expect(res.status).toBe(200);
    const events = await readSseEvents(res);
    const meta = events.find((e) => e.type === "meta");
    const done = events.find((e) => e.type === "done");

    expect(meta?.type === "meta" && meta.source).toBe("fallback");
    expect(done?.type === "done" && done.source).toBe("fallback");
    expect(done?.type === "done" && done.cacheable).toBe(false);
    expect(done?.type === "done" && done.fallbackReason).toBeTruthy();
    expect(done?.type === "done" && done.fullText.length).toBeGreaterThan(40);
  });

  it("sanitizes malformed profile fields (null/undefined numbers) without throwing TypeError", async () => {
    process.env.GEMINI_API_KEY = "";

    // 1. Direct streamGameChat call with null combatPower
    const directEvents: ChatStreamEvent[] = [];
    for await (const evt of streamGameChat(
      {
        question: "Mình cấp 55 nên tăng gì?",
        profile: {
          level: 55,
          combatPower: null as unknown as number,
          playerSpd: undefined,
        },
      },
      { apiKey: "" }
    )) {
      directEvents.push(evt);
    }
    const directDone = directEvents.find((e) => e.type === "done");
    expect(directDone?.type === "done" && directDone.source).toBe("fallback");
    expect(directDone?.type === "done" && directDone.fullText).toContain("Cấp 55");

    // 2. HTTP /api/chat route call with null combatPower & invalid enum values
    const res = await POST(
      makeChatReq({
        question: "Mình cấp 55 nên tăng gì?",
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
    const events = await readSseEvents(res);
    const done = events.find((e) => e.type === "done");
    expect(done?.type === "done" && done.source).toBe("fallback");
    expect(done?.type === "done" && done.fullText).toContain("Cấp 55");
  });

  it("keeps cacheable general question prompts generic without leaking attached profile or history", async () => {
    const capturedBodies: Array<Record<string, unknown>> = [];
    const mockFetch = (async (_input: RequestInfo | URL, init?: RequestInit) => {
      capturedBodies.push(
        JSON.parse(String(init?.body ?? "{}")) as Record<string, unknown>
      );
      return makeChunkedSseResponse([
        `data: ${JSON.stringify({
          candidates: [
            {
              content: {
                parts: [
                  {
                    text: "Câu trả lời chung cho mọi người chơi về lộ trình Hiền Triết.",
                  },
                ],
              },
            },
          ],
        })}\n\n`,
      ]);
    }) as unknown as typeof fetch;

    const events: ChatStreamEvent[] = [];
    for await (const evt of streamGameChat(
      {
        question: "Lộ trình build đồ và kỹ năng cho Hiền Triết đi leo tháp Mùa 2 thế nào?",
        history: [
          { role: "user", content: "Lịch sử riêng tư của User A: acc 987654 LC" },
          { role: "assistant", content: "Phản hồi riêng cho User A" },
        ],
        profile: {
          level: 77,
          combatPower: 987654,
          classBranch: "sage",
          healBuffPct: 42,
          elementalMasteryFlat: 1350,
          equipmentNote: "Gậy riêng User A",
        },
      },
      { apiKey: "secret-test-key", fetchFn: mockFetch }
    )) {
      events.push(evt);
    }

    expect(capturedBodies).toHaveLength(1);
    const contents = capturedBodies[0].contents as Array<{
      role: string;
      parts: Array<{ text?: string }>;
    }>;
    // Only the single generic user turn should be sent (no history turns)
    expect(contents).toHaveLength(1);
    const promptText = contents[0].parts[0].text ?? "";
    expect(promptText).not.toContain("Cấp 77");
    expect(promptText).not.toContain("987.654");
    expect(promptText).not.toContain("987654");
    expect(promptText).not.toContain("Gậy riêng User A");
    expect(promptText).not.toContain("HỒ SƠ NHÂN VẬT NGƯỜI CHƠI");

    const done = events.find((e) => e.type === "done");
    expect(done?.type === "done" && done.cacheable).toBe(true);
  });

  it("injects rich profile summary with statBenchmarks, healBuffPct, and elementalMasteryFlat for personal questions", async () => {
    const capturedBodies: Array<Record<string, unknown>> = [];
    const mockFetch = (async (_input: RequestInfo | URL, init?: RequestInit) => {
      capturedBodies.push(
        JSON.parse(String(init?.body ?? "{}")) as Record<string, unknown>
      );
      return makeChunkedSseResponse([
        `data: ${JSON.stringify({
          candidates: [
            {
              content: {
                parts: [{ text: "Phân tích chi tiết cho hồ sơ cấp 65 của bạn." }],
              },
            },
          ],
        })}\n\n`,
      ]);
    }) as unknown as typeof fetch;

    const events: ChatStreamEvent[] = [];
    for await (const evt of streamGameChat(
      {
        question: "Phân tích hồ sơ hiện tại của tôi và cách kéo lực chiến ở cấp này?",
        history: [{ role: "user", content: "Trước đó tôi đã hỏi về map 65" }],
        profile: {
          level: 65,
          combatPower: 420000,
          serverDay: 18,
          classBranch: "sage",
          budget: "light",
          currentMap: "Rừng Sương Mù",
          totalClassLevel: 32,
          t2ClassLevel: 12,
          critRatePct: 28,
          accuracyPct: 18,
          blockRatePct: 15,
          playerSpd: 620,
          bossSpd: 650,
          elementalMasteryFlat: 1480,
          physicalMasteryFlat: 210,
          elementalResFlat: 540,
          physicalResFlat: 390,
          buffDmgPct: 24,
          healBuffPct: 37,
          monsterDmgPct: 19,
          harmonyWind: 120,
          harmonyWater: 0,
          harmonyFire: 85,
          harmonyLight: 0,
          harmonyDark: 240,
          stellatie: 1200,
          skillTickets: 45,
          dawnium: 8500,
          petCrystals: 30,
          aurodrasilEnergy: 150,
          equipmentNote: "Vũ khí Cam +15, Mũ Kháng NT",
          relicNote: "Cổ vật Lôi 3 sao",
          equippedSkillsNote: "Combo Độc + Triệu Hồi",
          fantomonTeamNote: "Nyxarchon chính, Pandarial phụ",
        },
      },
      { apiKey: "secret-test-key", fetchFn: mockFetch }
    )) {
      events.push(evt);
    }

    expect(capturedBodies).toHaveLength(1);
    const contents = capturedBodies[0].contents as Array<{
      role: string;
      parts: Array<{ text?: string }>;
    }>;
    // Recent history + current user turn
    expect(contents).toHaveLength(2);
    const promptText = contents[1].parts[0].text ?? "";
    expect(promptText).toContain("HỒ SƠ NHÂN VẬT NGƯỜI CHƠI");
    expect(promptText).toContain("32/48");
    expect(promptText).toContain("12/16");
    expect(promptText).toContain("1480");
    expect(promptText).toContain("37%");
    expect(promptText).toContain("vs");
    expect(promptText).toContain("[");
    expect(promptText).toContain("Gió 120");
    expect(promptText).toContain("Tối 240");
    expect(promptText).not.toContain("Nước 0");
    expect(promptText).toContain("Vũ khí Cam +15");
    expect(promptText).toContain("Nyxarchon chính");

    const done = events.find((e) => e.type === "done");
    expect(done?.type === "done" && done.cacheable).toBe(false);
  });
});

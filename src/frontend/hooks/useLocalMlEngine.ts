"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  composeMlAnswer,
  type SemanticScoreItem,
} from "@/backend/ml-qa-engine";
import type { MlQaResponse, PowerAuditInput } from "@/database/types";
import type {
  MlWorkerInboundMessage,
  MlWorkerOutboundMessage,
} from "@/frontend/workers/ml-embedding.worker";

export type MlEngineStatus = "idle" | "loading" | "ready" | "fallback";

export interface UseLocalMlEngineReturn {
  status: MlEngineStatus;
  progressPct: number;
  statusMessage: string;
  preload: () => void;
  ask: (
    question: string,
    profile?: Partial<PowerAuditInput>
  ) => Promise<MlQaResponse>;
}

interface PendingQuery {
  resolve: (scores: SemanticScoreItem[]) => void;
  reject: (err: Error) => void;
  timer: ReturnType<typeof setTimeout>;
}

const WORKER_QUERY_TIMEOUT_MS = 2500;

function nowMs(): number {
  if (typeof performance !== "undefined" && typeof performance.now === "function") {
    return performance.now();
  }
  return Date.now();
}

export function useLocalMlEngine(): UseLocalMlEngineReturn {
  const [status, setStatus] = useState<MlEngineStatus>("idle");
  const [progressPct, setProgressPct] = useState<number>(0);
  const [statusMessage, setStatusMessage] = useState<string>("");

  const workerRef = useRef<Worker | null>(null);
  const statusRef = useRef<MlEngineStatus>("idle");
  const requestSeqRef = useRef<number>(0);
  const pendingRef = useRef<Map<string, PendingQuery>>(new Map());
  const mountedRef = useRef<boolean>(true);

  const rejectAllPending = useCallback((reason: string) => {
    const err = new Error(reason);
    for (const entry of pendingRef.current.values()) {
      clearTimeout(entry.timer);
      entry.reject(err);
    }
    pendingRef.current.clear();
  }, []);

  const transitionToFallback = useCallback(
    (message: string) => {
      rejectAllPending(message);
      if (workerRef.current) {
        try {
          workerRef.current.terminate();
        } catch {
          // Ignore terminate errors
        }
        workerRef.current = null;
      }
      statusRef.current = "fallback";
      if (mountedRef.current) {
        setStatus("fallback");
        setStatusMessage(message);
      }
    },
    [rejectAllPending]
  );

  const preload = useCallback(() => {
    if (typeof window === "undefined") return;
    if (
      workerRef.current ||
      statusRef.current === "loading" ||
      statusRef.current === "ready"
    ) {
      return;
    }

    if (typeof Worker === "undefined") {
      transitionToFallback("Trình duyệt không hỗ trợ Web Worker — dùng BM25 tức thì");
      return;
    }

    try {
      const worker = new Worker(
        new URL("../workers/ml-embedding.worker.ts", import.meta.url),
        { type: "module" }
      );

      worker.onmessage = (event: MessageEvent<MlWorkerOutboundMessage>) => {
        const msg = event.data;
        if (!msg || typeof msg !== "object") return;

        switch (msg.type) {
          case "progress": {
            const clamped = Math.max(0, Math.min(100, Math.round(msg.percent)));
            if (mountedRef.current) {
              setProgressPct((prev) => (prev === clamped ? prev : clamped));
              setStatusMessage((prev) =>
                prev === msg.status ? prev : msg.status
              );
            }
            break;
          }

          case "ready": {
            statusRef.current = "ready";
            if (mountedRef.current) {
              setStatus("ready");
              setProgressPct(100);
              setStatusMessage(
                `Sẵn sàng tìm kiếm ngữ nghĩa (${msg.docCount} tài liệu)`
              );
            }
            break;
          }

          case "query_result": {
            const pending = pendingRef.current.get(msg.requestId);
            if (pending) {
              clearTimeout(pending.timer);
              pendingRef.current.delete(msg.requestId);
              pending.resolve(msg.scores);
            }
            break;
          }

          case "error": {
            if (msg.requestId) {
              const pending = pendingRef.current.get(msg.requestId);
              if (pending) {
                clearTimeout(pending.timer);
                pendingRef.current.delete(msg.requestId);
                pending.reject(new Error(msg.message));
              }
              if (statusRef.current === "ready") {
                break;
              }
            }
            transitionToFallback(
              msg.message || "Không thể khởi chạy mô hình ONNX — dùng BM25 tức thì"
            );
            break;
          }
        }
      };

      worker.onerror = () => {
        transitionToFallback("Lỗi Web Worker — chuyển sang BM25 tức thì");
      };

      workerRef.current = worker;
      statusRef.current = "loading";
      if (mountedRef.current) {
        setStatus("loading");
        setProgressPct(0);
        setStatusMessage("Đang khởi chạy mô hình ngữ nghĩa cục bộ...");
      }

      const initMessage: MlWorkerInboundMessage = { type: "init" };
      worker.postMessage(initMessage);
    } catch {
      transitionToFallback("Không thể tạo Web Worker — dùng BM25 tức thì");
    }
  }, [transitionToFallback]);

  const ask = useCallback(
    async (
      question: string,
      profile?: Partial<PowerAuditInput>
    ): Promise<MlQaResponse> => {
      const startMs = nowMs();

      if (statusRef.current !== "ready" || !workerRef.current) {
        return composeMlAnswer({
          question,
          profile,
          latencyMs: Math.max(0, Math.round(nowMs() - startMs)),
        });
      }

      const worker = workerRef.current;
      const requestId = `q-${++requestSeqRef.current}`;

      try {
        const semanticScores = await new Promise<SemanticScoreItem[]>(
          (resolve, reject) => {
            const timer = setTimeout(() => {
              pendingRef.current.delete(requestId);
              reject(new Error("Worker query timed out"));
            }, WORKER_QUERY_TIMEOUT_MS);

            pendingRef.current.set(requestId, { resolve, reject, timer });

            const queryMessage: MlWorkerInboundMessage = {
              type: "embed_query",
              requestId,
              text: question,
            };
            worker.postMessage(queryMessage);
          }
        );

        return composeMlAnswer({
          question,
          semanticScores,
          profile,
          latencyMs: Math.max(0, Math.round(nowMs() - startMs)),
        });
      } catch {
        return composeMlAnswer({
          question,
          profile,
          latencyMs: Math.max(0, Math.round(nowMs() - startMs)),
        });
      }
    },
    []
  );

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      rejectAllPending("Component unmounted");
      if (workerRef.current) {
        try {
          workerRef.current.terminate();
        } catch {
          // Ignore terminate errors
        }
        workerRef.current = null;
      }
      statusRef.current = "idle";
    };
  }, [rejectAllPending]);

  return {
    status,
    progressPct,
    statusMessage,
    preload,
    ask,
  };
}

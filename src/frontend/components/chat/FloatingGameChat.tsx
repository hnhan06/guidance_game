"use client";

import {
  Fragment,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import {
  Bot,
  Camera,
  Database,
  MessageCircle,
  RefreshCw,
  Send,
  ShieldCheck,
  Sparkles,
  Square,
  Trash2,
  X,
} from "lucide-react";
import type {
  ChatMessage,
  ChatRequestPayload,
  ChatSourceType,
  ClassBranchSlug,
  LearnedQaEntry,
  PowerAuditInput,
} from "@/database/types";
import { useLocalStorage } from "@/frontend/hooks/useLocalStorage";

type ChatStreamEvent =
  | {
      type: "meta";
      source: ChatSourceType;
      modelUsed?: string;
      sourceCitations: string[];
    }
  | { type: "delta"; text: string }
  | {
      type: "done";
      fullText: string;
      source: ChatSourceType;
      cacheable: boolean;
      modelUsed?: string;
      fallbackReason?: string;
    };

const POWER_AUDIT_STORAGE_KEY = "sxs_power_audit_v3";
const LEARNED_QA_STORAGE_KEY = "sxs_learned_qa_v1";
const MAX_LEARNED_ENTRIES = 60;
const MAX_HISTORY_ITEMS = 12;
const MAX_HISTORY_CONTENT_LEN = 2000;
const MAX_IMAGES = 3;
const MAX_TOTAL_IMAGE_BASE64_LEN = 3_500_000;
const ALLOWED_IMAGE_MIME = new Set(["image/png", "image/jpeg", "image/webp"]);

const STARTER_QUESTIONS = [
  "Thứ tự tính sát thương Né → Chặn → Chí Mạng là gì?",
  "Ảo thú nên xếp ô chính phụ thế nào?",
  "Phân tích hồ sơ hiện tại của tôi & cách tăng LC nhanh",
  "Nên đổi Nyxarchon hay Pandarial trước?",
] as const;

const BRANCH_LABELS: Record<ClassBranchSlug, string> = {
  sorcerer: "Thuật Sĩ",
  sage: "Hiền Giả",
  duelist: "Đấu Sĩ",
  knight: "Kỵ Sĩ",
};

interface QueuedImage {
  id: string;
  name: string;
  mimeType: string;
  base64: string;
  previewUrl: string;
}

interface OpenChatEventDetail {
  prompt?: string;
}

function normalizeQuestionKey(text: string): string {
  return text
    .toLowerCase()
    .replace(/đ/g, "d")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function formatCompactCp(cp: number): string {
  if (!Number.isFinite(cp) || cp <= 0) return "0";
  if (cp >= 1_000_000) return `${(cp / 1_000_000).toFixed(2).replace(/\.?0+$/, "")}M`;
  if (cp >= 1_000) return `${(cp / 1_000).toFixed(1).replace(/\.0$/, "")}K`;
  return Math.round(cp).toLocaleString("vi-VN");
}

function readToolsProfile(): Partial<PowerAuditInput> | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(POWER_AUDIT_STORAGE_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return null;
    }
    return parsed as Partial<PowerAuditInput>;
  } catch {
    return null;
  }
}

function makeId(prefix: string): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `${prefix}_${crypto.randomUUID()}`;
  }
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        resolve(reader.result);
      } else {
        reject(new Error("Không thể đọc dữ liệu ảnh."));
      }
    };
    reader.onerror = () => reject(new Error("Lỗi khi đọc tệp ảnh."));
    reader.readAsDataURL(file);
  });
}

function renderInlineFormatting(line: string, keyPrefix: string): ReactNode[] {
  const nodes: ReactNode[] = [];
  const tokenRegex = /(\*\*[^*]+\*\*|`[^`]+`)/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let idx = 0;

  while ((match = tokenRegex.exec(line)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(
        <Fragment key={`${keyPrefix}_t_${idx++}`}>
          {line.slice(lastIndex, match.index)}
        </Fragment>
      );
    }
    const token = match[0];
    if (token.startsWith("**") && token.endsWith("**")) {
      nodes.push(
        <strong key={`${keyPrefix}_b_${idx++}`} className="font-bold text-slate-100">
          {token.slice(2, -2)}
        </strong>
      );
    } else if (token.startsWith("`") && token.endsWith("`")) {
      nodes.push(
        <code
          key={`${keyPrefix}_c_${idx++}`}
          className="rounded bg-[#0b0f19] px-1.5 py-0.5 font-mono text-[11px] text-amber-300"
        >
          {token.slice(1, -1)}
        </code>
      );
    }
    lastIndex = match.index + token.length;
  }

  if (lastIndex < line.length) {
    nodes.push(
      <Fragment key={`${keyPrefix}_e_${idx++}`}>{line.slice(lastIndex)}</Fragment>
    );
  }

  return nodes;
}

function renderSafeMessageContent(text: string): ReactNode {
  if (!text) return null;
  const lines = text.split(/\r?\n/);
  return (
    <div className="space-y-1.5 break-words">
      {lines.map((line, i) => {
        const trimmed = line.trim();
        if (!trimmed) {
          return <div key={`sp_${i}`} className="h-1.5" />;
        }
        const bulletMatch = trimmed.match(/^([-*•])\s+(.*)$/);
        if (bulletMatch) {
          return (
            <div key={`li_${i}`} className="flex items-start gap-2 pl-0.5">
              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-400" />
              <span className="min-w-0 flex-1">
                {renderInlineFormatting(bulletMatch[2], `li_${i}`)}
              </span>
            </div>
          );
        }
        return (
          <p key={`p_${i}`} className="leading-relaxed">
            {renderInlineFormatting(line, `p_${i}`)}
          </p>
        );
      })}
    </div>
  );
}

function SourcePill({
  source,
  modelUsed,
}: {
  source?: ChatSourceType;
  modelUsed?: string;
}) {
  if (!source) return null;

  if (source === "knowledge_base") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/40 bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold text-emerald-300">
        <Database className="h-3 w-3" />
        Kho Tri Thức • 0 API
      </span>
    );
  }
  if (source === "cache") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-sky-400/40 bg-sky-500/15 px-2 py-0.5 text-[10px] font-bold text-sky-300">
        <Sparkles className="h-3 w-3" />
        Đã Học • 0 API
      </span>
    );
  }
  if (source === "gemini") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-amber-400/40 bg-amber-500/15 px-2 py-0.5 text-[10px] font-bold text-amber-300">
        <Bot className="h-3 w-3" />
        Gemini AI{modelUsed ? ` • ${modelUsed}` : ""}
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-[#2b364d] bg-[#0b0f19] px-2 py-0.5 text-[10px] font-bold text-slate-300">
      Rule Engine
    </span>
  );
}

export function FloatingGameChat() {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputValue, setInputValue] = useState("");
  const [queuedImages, setQueuedImages] = useState<QueuedImage[]>([]);
  const [imageError, setImageError] = useState<string | null>(null);
  const [chatError, setChatError] = useState<string | null>(null);
  const [isStreaming, setIsStreaming] = useState(false);
  const [profile, setProfile] = useState<Partial<PowerAuditInput> | null>(null);
  const [syncProfile, setSyncProfile] = useState(true);

  const [rawLearnedQa, setLearnedQa, clearLearnedQa] = useLocalStorage<LearnedQaEntry[]>(
    LEARNED_QA_STORAGE_KEY,
    []
  );

  const learnedQa = useMemo(
    () =>
      Array.isArray(rawLearnedQa)
        ? rawLearnedQa.filter(
            (e): e is LearnedQaEntry =>
              Boolean(e) &&
              typeof e.key === "string" &&
              typeof e.question === "string" &&
              typeof e.answer === "string"
          )
        : [],
    [rawLearnedQa]
  );

  const abortRef = useRef<AbortController | null>(null);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const messagesRef = useRef<ChatMessage[]>(messages);
  const learnedQaRef = useRef<LearnedQaEntry[]>(learnedQa);
  const queuedImagesRef = useRef<QueuedImage[]>(queuedImages);
  const syncProfileRef = useRef<boolean>(syncProfile);
  const isStreamingRef = useRef<boolean>(isStreaming);

  useEffect(() => {
    messagesRef.current = messages;
  }, [messages]);

  useEffect(() => {
    learnedQaRef.current = learnedQa;
  }, [learnedQa]);

  useEffect(() => {
    queuedImagesRef.current = queuedImages;
  }, [queuedImages]);

  useEffect(() => {
    syncProfileRef.current = syncProfile;
  }, [syncProfile]);

  useEffect(() => {
    isStreamingRef.current = isStreaming;
  }, [isStreaming]);

  const refreshProfile = useCallback(() => {
    const latest = readToolsProfile();
    setProfile(latest);
    return latest;
  }, []);

  // Sync /tools profile when drawer opens and on cross-tab storage updates
  useEffect(() => {
    if (isOpen) {
      refreshProfile();
    }
  }, [isOpen, refreshProfile]);

  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === POWER_AUDIT_STORAGE_KEY) {
        refreshProfile();
      }
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, [refreshProfile]);

  // Escape to close drawer
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: globalThis.KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen]);

  // Auto-scroll to newest message
  useEffect(() => {
    if (!isOpen) return;
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, isOpen]);

  // Cleanup active stream on unmount
  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  const saveLearnedEntry = useCallback(
    (key: string, question: string, answer: string) => {
      if (!key || !answer.trim()) return;
      const entry: LearnedQaEntry = {
        key,
        question,
        answer: answer.trim(),
        createdAt: Date.now(),
      };
      setLearnedQa((prev) => {
        const safePrev = Array.isArray(prev) ? prev : [];
        const deduped = safePrev.filter((item) => item && item.key !== key);
        return [entry, ...deduped].slice(0, MAX_LEARNED_ENTRIES);
      });
    },
    [setLearnedQa]
  );

  const stopStreaming = useCallback(() => {
    abortRef.current?.abort();
    abortRef.current = null;
    isStreamingRef.current = false;
    setIsStreaming(false);
  }, []);

  const sendMessage = useCallback(
    async (
      rawQuestion: string,
      options?: { forceRefresh?: boolean; skipImages?: boolean }
    ) => {
      if (isStreamingRef.current) return;

      const forceRefresh = options?.forceRefresh === true;
      const imagesToSend = options?.skipImages ? [] : queuedImagesRef.current;
      const trimmedQuestion = rawQuestion.trim();

      if (!trimmedQuestion && imagesToSend.length === 0) return;

      isStreamingRef.current = true;
      setChatError(null);
      setImageError(null);

      // Re-read live /tools profile right before sending
      const latestProfile = refreshProfile();
      const normKey = trimmedQuestion ? normalizeQuestionKey(trimmedQuestion) : "";

      const userMsg: ChatMessage = {
        id: makeId("u"),
        role: "user",
        content:
          trimmedQuestion ||
          `[Đính kèm ${imagesToSend.length} ảnh chụp màn hình để phân tích]`,
        createdAt: Date.now(),
      };

      // Tier 1: Client-side self-learning localStorage cache (0 network calls)
      if (!forceRefresh && imagesToSend.length === 0 && normKey) {
        const hit = learnedQaRef.current.find((item) => item.key === normKey);
        if (hit) {
          const cachedMsg: ChatMessage = {
            id: makeId("a"),
            role: "assistant",
            content: hit.answer,
            source: "cache",
            questionForRefresh: trimmedQuestion,
            createdAt: Date.now(),
          };
          setMessages((prev) => [...prev, userMsg, cachedMsg]);
          setInputValue("");
          isStreamingRef.current = false;
          return;
        }
      }

      // Build sanitized recent history before appending current user turn
      const historyPayload = messagesRef.current
        .filter((m) => m.content.trim().length > 0)
        .slice(-MAX_HISTORY_ITEMS)
        .map((m) => ({
          role: m.role,
          content: m.content.slice(0, MAX_HISTORY_CONTENT_LEN),
        }));

      const assistantId = makeId("a");
      const placeholderAssistant: ChatMessage = {
        id: assistantId,
        role: "assistant",
        content: "",
        questionForRefresh: trimmedQuestion || undefined,
        createdAt: Date.now(),
      };

      setMessages((prev) => [...prev, userMsg, placeholderAssistant]);
      if (!forceRefresh) {
        setInputValue("");
      }
      setIsStreaming(true);

      const controller = new AbortController();
      abortRef.current = controller;

      const payload: ChatRequestPayload = {
        question: trimmedQuestion,
        ...(historyPayload.length > 0 ? { history: historyPayload } : {}),
        ...(syncProfileRef.current && latestProfile ? { profile: latestProfile } : {}),
        ...(imagesToSend.length > 0
          ? {
              images: imagesToSend.map((img) => ({
                base64: img.base64,
                mimeType: img.mimeType,
              })),
            }
          : {}),
        ...(forceRefresh ? { forceRefresh: true } : {}),
      };

      let completedSuccessfully = false;

      try {
        const res = await fetch("/api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
          signal: controller.signal,
        });

        if (!res.ok) {
          let errMsg = `Máy chủ trả về lỗi (${res.status}).`;
          try {
            const errJson = (await res.json()) as { error?: string };
            if (errJson?.error) errMsg = errJson.error;
          } catch {
            // Keep default HTTP status error message
          }
          throw new Error(errMsg);
        }

        if (!res.body) {
          throw new Error("Không nhận được luồng phản hồi từ máy chủ.");
        }

        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let buffer = "";

        const handleSseLine = (rawLine: string) => {
          const line = rawLine.trim();
          if (!line.startsWith("data:")) return;
          const jsonStr = line.slice(5).trim();
          if (!jsonStr) return;

          let evt: ChatStreamEvent;
          try {
            evt = JSON.parse(jsonStr) as ChatStreamEvent;
          } catch {
            return;
          }

          if (evt.type === "meta") {
            setMessages((prev) =>
              prev.map((m) =>
                m.id === assistantId
                  ? {
                      ...m,
                      source: evt.source,
                      modelUsed: evt.modelUsed,
                      sourceCitations: evt.sourceCitations,
                    }
                  : m
              )
            );
          } else if (evt.type === "delta") {
            setMessages((prev) =>
              prev.map((m) =>
                m.id === assistantId ? { ...m, content: m.content + evt.text } : m
              )
            );
          } else if (evt.type === "done") {
            completedSuccessfully = true;
            setMessages((prev) =>
              prev.map((m) =>
                m.id === assistantId
                  ? {
                      ...m,
                      content: evt.fullText || m.content,
                      source: evt.source,
                      modelUsed: evt.modelUsed ?? m.modelUsed,
                      questionForRefresh: trimmedQuestion || m.questionForRefresh,
                    }
                  : m
              )
            );
            if (evt.cacheable === true && evt.fullText.trim() && normKey) {
              saveLearnedEntry(normKey, trimmedQuestion, evt.fullText);
            }
          }
        };

        while (true) {
          const { value, done } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split("\n");
          buffer = lines.pop() ?? "";
          for (const line of lines) {
            handleSseLine(line);
          }
        }

        buffer += decoder.decode();
        if (buffer.trim()) {
          for (const line of buffer.split("\n")) {
            handleSseLine(line);
          }
        }

        // Clear queued images ONLY after a successful completed response
        if (completedSuccessfully && !options?.skipImages) {
          setQueuedImages([]);
        }
      } catch (err) {
        const isAbort =
          err instanceof DOMException && err.name === "AbortError";
        if (isAbort) {
          setMessages((prev) =>
            prev.map((m) =>
              m.id === assistantId && !m.content.trim()
                ? {
                    ...m,
                    content: "Đã dừng tạo phản hồi theo yêu cầu.",
                    source: "fallback",
                  }
                : m
            )
          );
        } else {
          const message =
            err instanceof Error
              ? err.message
              : "Không thể kết nối Cố Vấn AI. Vui lòng thử lại.";
          setChatError(message);
          setMessages((prev) =>
            prev.map((m) =>
              m.id === assistantId && !m.content.trim()
                ? {
                    ...m,
                    content: `⚠️ ${message}`,
                    source: "fallback",
                  }
                : m
            )
          );
        }
      } finally {
        if (abortRef.current === controller) {
          abortRef.current = null;
          isStreamingRef.current = false;
          setIsStreaming(false);
        }
      }
    },
    [refreshProfile, saveLearnedEntry]
  );

  // Listen for global `sxs:open-chat` events (e.g. from /tools PowerAuditPanel)
  useEffect(() => {
    const onOpenChat = (event: Event) => {
      const customEvent = event as CustomEvent<OpenChatEventDetail>;
      const prompt = customEvent.detail?.prompt?.trim();
      setIsOpen(true);
      refreshProfile();

      if (!prompt) return;

      const asksForScreenshot = /ảnh chụp|screenshot|hình ảnh/i.test(prompt);
      if (asksForScreenshot || isStreamingRef.current) {
        setInputValue(prompt);
        setTimeout(() => textareaRef.current?.focus(), 80);
      } else {
        void sendMessage(prompt);
      }
    };

    window.addEventListener("sxs:open-chat", onOpenChat);
    return () => window.removeEventListener("sxs:open-chat", onOpenChat);
  }, [refreshProfile, sendMessage]);

  const handleImageSelect = async (e: ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files ? Array.from(e.target.files) : [];
    e.target.value = "";
    if (files.length === 0) return;

    setImageError(null);
    const nextImages = [...queuedImages];
    let totalBase64Len = nextImages.reduce((sum, img) => sum + img.base64.length, 0);

    for (const file of files) {
      if (nextImages.length >= MAX_IMAGES) {
        setImageError(`Chỉ đính kèm tối đa ${MAX_IMAGES} ảnh mỗi lượt hỏi.`);
        break;
      }
      if (!ALLOWED_IMAGE_MIME.has(file.type)) {
        setImageError("Chỉ hỗ trợ ảnh PNG, JPEG hoặc WEBP.");
        continue;
      }

      try {
        const dataUrl = await readFileAsDataUrl(file);
        const commaIdx = dataUrl.indexOf(",");
        const base64 = commaIdx >= 0 ? dataUrl.slice(commaIdx + 1) : "";
        if (!base64) {
          setImageError("Không thể mã hóa ảnh này. Vui lòng thử ảnh khác.");
          continue;
        }
        if (totalBase64Len + base64.length > MAX_TOTAL_IMAGE_BASE64_LEN) {
          setImageError("Tổng dung lượng ảnh vượt quá 3.5MB (base64). Hãy chọn ảnh nhẹ hơn.");
          break;
        }
        totalBase64Len += base64.length;
        nextImages.push({
          id: makeId("img"),
          name: file.name,
          mimeType: file.type,
          base64,
          previewUrl: dataUrl,
        });
      } catch {
        setImageError("Lỗi đọc tệp ảnh từ thiết bị.");
      }
    }

    setQueuedImages(nextImages);
  };

  const removeQueuedImage = (id: string) => {
    setQueuedImages((prev) => prev.filter((img) => img.id !== id));
    setImageError(null);
  };

  const handleComposerKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      if (!isStreaming) {
        void sendMessage(inputValue);
      }
    }
  };

  const profileSummary = useMemo(() => {
    if (!profile) return null;
    const level =
      typeof profile.level === "number" && Number.isFinite(profile.level)
        ? profile.level
        : null;
    const cp =
      typeof profile.combatPower === "number" && Number.isFinite(profile.combatPower)
        ? formatCompactCp(profile.combatPower)
        : null;
    const branch =
      profile.classBranch && profile.classBranch in BRANCH_LABELS
        ? BRANCH_LABELS[profile.classBranch]
        : null;

    if (level === null && !cp && !branch) return null;
    return `Lv ${level ?? "?"} • ${cp ?? "?"} LC • ${branch ?? "Chưa rõ nghề"}`;
  }, [profile]);

  return (
    <>
      {/* Global Floating Trigger Pill */}
      {!isOpen && (
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          aria-label="Mở Cố Vấn SxS"
          className="sxs-btn-primary fixed bottom-20 right-4 z-40 inline-flex items-center gap-2 px-4 py-3 text-xs shadow-lg shadow-black/30 ring-2 ring-amber-400/30 transition hover:scale-[1.03] hover:opacity-95 sm:text-sm lg:bottom-6 lg:right-6"
        >
          <MessageCircle className="h-4 w-4 shrink-0" />
          <span>💬 Cố Vấn SxS</span>
        </button>
      )}

      {/* Slide-Over Drawer */}
      {isOpen && (
        <div
          className="fixed inset-0 z-50 flex justify-end"
          role="dialog"
          aria-modal="true"
          aria-label="Cố Vấn Sword x Staff"
        >
          {/* Backdrop */}
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-[2px]"
            onClick={() => setIsOpen(false)}
          />

          {/* Right Panel */}
          <section className="relative z-10 flex h-full w-full max-w-[440px] flex-col border-l border-[#25314d] bg-[#0e1422] text-slate-100 shadow-2xl">
            {/* Header */}
            <header className="shrink-0 border-b border-[#25314d] bg-[#131a2a] px-4 py-3.5">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-amber-400/40 bg-amber-500/15 text-amber-300">
                      <Bot className="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                      <h2 className="truncate text-sm font-bold text-slate-100">
                        Cố Vấn Sword x Staff
                      </h2>
                      <p className="truncate text-[11px] text-slate-400">
                        RAG Tri Thức Game • Tự Học 0 API
                      </p>
                    </div>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-1.5">
                  {messages.length > 0 && !isStreaming && (
                    <button
                      type="button"
                      onClick={() => {
                        setMessages([]);
                        setChatError(null);
                      }}
                      title="Làm mới khung chat"
                      aria-label="Làm mới khung chat"
                      className="rounded-lg border border-[#2b364d] bg-[#0b0f19] p-1.5 text-slate-400 transition hover:border-amber-400/50 hover:text-amber-300"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setIsOpen(false)}
                    aria-label="Đóng Cố Vấn SxS"
                    className="rounded-lg border border-[#2b364d] bg-[#0b0f19] p-1.5 text-slate-300 transition hover:border-amber-400/50 hover:text-amber-300"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {/* Learned Q&A Badge + Clear Memory */}
              <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-sky-400/35 bg-sky-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-sky-300">
                  <Sparkles className="h-3 w-3" />
                  Đã học: {learnedQa.length}
                </span>

                {learnedQa.length > 0 && (
                  <button
                    type="button"
                    onClick={clearLearnedQa}
                    className="inline-flex items-center gap-1 rounded-full border border-[#2b364d] bg-[#0b0f19] px-2.5 py-0.5 text-[11px] font-medium text-slate-300 transition hover:border-red-400/50 hover:text-red-300"
                  >
                    <Trash2 className="h-3 w-3" />
                    Xóa bộ nhớ
                  </button>
                )}
              </div>

              {/* Live /tools Profile Sync Bar */}
              {profileSummary && (
                <label className="mt-2.5 flex cursor-pointer items-center justify-between gap-2 rounded-xl border border-emerald-400/35 bg-[#0b0f19] px-3 py-2 text-[11px]">
                  <span className="min-w-0 truncate font-medium text-emerald-300">
                    Đã đồng bộ /tools: {profileSummary}
                  </span>
                  <input
                    type="checkbox"
                    checked={syncProfile}
                    onChange={(e) => setSyncProfile(e.target.checked)}
                    aria-label="Đính kèm hồ sơ /tools khi hỏi"
                    className="h-3.5 w-3.5 shrink-0 accent-amber-400"
                  />
                </label>
              )}
            </header>

            {/* Messages Area */}
            <div className="min-h-0 flex-1 space-y-3 overflow-y-auto px-4 py-4">
              {messages.length === 0 ? (
                <div className="space-y-4">
                  <div className="rounded-2xl border border-[#25314d] bg-[#131a2a] p-4 text-xs leading-relaxed text-slate-300">
                    <p className="font-bold text-amber-300">
                      Hỏi nhanh cơ chế game, build T1–T4 hoặc gửi ảnh so sánh đồ!
                    </p>
                    <p className="mt-1.5 text-slate-400">
                      Câu hỏi phổ biến được trả lời tức thì từ Kho Tri Thức Wiki &amp; bộ nhớ tự học (0 API). Các câu hỏi chuyên sâu theo hồ sơ hoặc ảnh chụp sẽ được Gemini AI phân tích trực tiếp.
                    </p>
                  </div>

                  <div className="space-y-2">
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                      Gợi ý câu hỏi nhanh
                    </div>
                    <div className="flex flex-col gap-2">
                      {STARTER_QUESTIONS.map((q) => (
                        <button
                          key={q}
                          type="button"
                          onClick={() => void sendMessage(q)}
                          className="rounded-xl border border-[#25314d] bg-[#131a2a] px-3.5 py-2.5 text-left text-xs font-medium text-slate-200 transition hover:border-amber-400/50 hover:bg-[#192238] hover:text-amber-300"
                        >
                          {q}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              ) : (
                messages.map((msg) => {
                  const isUser = msg.role === "user";
                  const canRefresh =
                    !isUser &&
                    !isStreaming &&
                    Boolean(msg.questionForRefresh) &&
                    (msg.source === "knowledge_base" || msg.source === "cache");

                  return (
                    <div
                      key={msg.id}
                      className={`flex flex-col ${isUser ? "items-end" : "items-start"}`}
                    >
                      <div
                        className={`max-w-[90%] rounded-2xl px-3.5 py-2.5 text-xs ${
                          isUser
                            ? "border border-amber-400/40 bg-amber-500/15 text-slate-100"
                            : "border border-[#25314d] bg-[#131a2a] text-slate-200"
                        }`}
                      >
                        {!isUser && (msg.source || (isStreaming && !msg.content)) && (
                          <div className="mb-2 flex flex-wrap items-center gap-1.5">
                            <SourcePill source={msg.source} modelUsed={msg.modelUsed} />
                          </div>
                        )}

                        {msg.content ? (
                          renderSafeMessageContent(msg.content)
                        ) : (
                          <span className="inline-flex items-center gap-1.5 text-slate-400">
                            <span className="h-2 w-2 animate-pulse rounded-full bg-amber-400" />
                            Đang tra cứu &amp; phân tích...
                          </span>
                        )}

                        {!isUser &&
                          msg.sourceCitations &&
                          msg.sourceCitations.length > 0 && (
                            <div className="mt-2.5 flex flex-wrap gap-1 border-t border-[#25314d] pt-2">
                              {msg.sourceCitations.map((cit) => (
                                <span
                                  key={cit}
                                  className="rounded-md border border-[#2b364d] bg-[#0b0f19] px-1.5 py-0.5 text-[10px] text-slate-400"
                                >
                                  {cit}
                                </span>
                              ))}
                            </div>
                          )}

                        {canRefresh && (
                          <div className="mt-2.5 border-t border-[#25314d] pt-2">
                            <button
                              type="button"
                              onClick={() =>
                                void sendMessage(msg.questionForRefresh!, {
                                  forceRefresh: true,
                                  skipImages: true,
                                })
                              }
                              className="inline-flex items-center gap-1 rounded-full border border-[#2b364d] bg-[#0b0f19] px-2.5 py-1 text-[11px] font-semibold text-sky-300 transition hover:border-amber-400/50 hover:text-amber-300"
                            >
                              <RefreshCw className="h-3 w-3" />
                              ↻ Hỏi lại AI mới nhất
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Composer Footer */}
            <footer className="shrink-0 border-t border-[#25314d] bg-[#131a2a] p-3">
              {/* Queued Image Previews */}
              {queuedImages.length > 0 && (
                <div className="mb-2 flex flex-wrap gap-2">
                  {queuedImages.map((img) => (
                    <div
                      key={img.id}
                      className="relative h-14 w-14 overflow-hidden rounded-xl border border-[#2b364d] bg-[#0b0f19]"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={img.previewUrl}
                        alt={img.name}
                        className="h-full w-full object-cover"
                      />
                      <button
                        type="button"
                        onClick={() => removeQueuedImage(img.id)}
                        aria-label={`Xóa ảnh ${img.name}`}
                        className="absolute right-0.5 top-0.5 flex h-5 w-5 items-center justify-center rounded-full bg-black/75 text-white transition hover:bg-red-600"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              {(imageError || chatError) && (
                <div className="mb-2 rounded-xl border border-red-500/40 bg-red-500/10 px-3 py-1.5 text-[11px] text-red-300">
                  {imageError || chatError}
                </div>
              )}

              <div className="flex items-end gap-2">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  multiple
                  onChange={handleImageSelect}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={isStreaming || queuedImages.length >= MAX_IMAGES}
                  title="Đính kèm ảnh chụp màn hình (tối đa 3 ảnh)"
                  aria-label="Đính kèm ảnh chụp màn hình"
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#2b364d] bg-[#0b0f19] text-slate-300 transition hover:border-amber-400/50 hover:text-amber-300 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <Camera className="h-4 w-4" />
                </button>

                <textarea
                  ref={textareaRef}
                  rows={1}
                  maxLength={1500}
                  value={inputValue}
                  onChange={(e) => setInputValue(e.target.value)}
                  onKeyDown={handleComposerKeyDown}
                  placeholder="Hỏi về chỉ số, build, Ảo Thú hoặc gửi ảnh..."
                  disabled={isStreaming}
                  className="sxs-input max-h-28 min-h-[2.5rem] flex-1 resize-none px-3 py-2 text-xs leading-relaxed placeholder:text-slate-400 disabled:opacity-60"
                />

                {isStreaming ? (
                  <button
                    type="button"
                    onClick={stopStreaming}
                    aria-label="Dừng phản hồi"
                    title="Dừng phản hồi"
                    className="flex h-10 shrink-0 items-center gap-1 rounded-xl border border-red-400/50 bg-red-500/20 px-3 text-xs font-bold text-red-300 transition hover:bg-red-500/30"
                  >
                    <Square className="h-3.5 w-3.5 fill-current" />
                    Dừng
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => void sendMessage(inputValue)}
                    disabled={!inputValue.trim() && queuedImages.length === 0}
                    aria-label="Gửi câu hỏi"
                    className="sxs-btn-primary flex h-10 shrink-0 items-center gap-1.5 px-3.5 text-xs transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-45"
                  >
                    <Send className="h-3.5 w-3.5" />
                    Gửi
                  </button>
                )}
              </div>

              <div className="mt-2 flex items-center justify-between gap-2 text-[10px] text-slate-400">
                <span className="inline-flex items-center gap-1">
                  <ShieldCheck className="h-3 w-3 text-emerald-400" />
                  Ảnh chỉ xử lý tạm trên RAM ({queuedImages.length}/{MAX_IMAGES})
                </span>
                <span>Enter gửi • Shift+Enter xuống dòng</span>
              </div>
            </footer>
          </section>
        </div>
      )}
    </>
  );
}

export default FloatingGameChat;

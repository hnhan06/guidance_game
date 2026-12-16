"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { FAQ_ITEMS, GLOSSARY_TERMS } from "@/database/index";
import type { MlQaResponse, PowerAuditInput } from "@/database/types";
import { normalizeText } from "@/backend/search-engine";
import { useLocalMlEngine } from "@/frontend/hooks/useLocalMlEngine";
import {
  ArrowRight,
  BookOpen,
  Bot,
  Cpu,
  ExternalLink,
  HelpCircle,
  Loader2,
  MessageSquareText,
  Search,
  Send,
  Sparkles,
  Trash2,
  UserCheck,
  Zap,
} from "lucide-react";

type QaTab = "ml" | "faq" | "glossary";

const QA_TABS: Array<{ id: QaTab; label: string; icon: typeof MessageSquareText }> = [
  { id: "ml", label: "Hỏi Đáp ML", icon: MessageSquareText },
  { id: "faq", label: "FAQ Phổ Biến", icon: HelpCircle },
  { id: "glossary", label: "Từ Điển Việt–Anh", icon: BookOpen },
];

const FAQ_CATEGORIES = [
  { key: "all", label: "Tất cả" },
  { key: "newbie", label: "Tân thủ & Chuyển chức" },
  { key: "damage", label: "Sát thương & LC ảo" },
  { key: "gear", label: "Trang bị & Ngọc" },
  { key: "pets", label: "Ảo Thú & Đồng Hành" },
  { key: "events", label: "Sự kiện & Tài nguyên" },
  { key: "spending", label: "Nạp tiền & Skin" },
] as const;

const STARTER_PROMPTS = [
  "Code mới nhất hôm nay",
  "Combo Thuật Sĩ T3",
  "Mũ nên chọn Kháng Nguyên Tố hay Vật Lý?",
  "Đánh giá hồ sơ Agent của mình",
] as const;

const AGENT_PROFILE_KEY = "sxs_v1_power_audit";

interface QaThreadItem {
  id: string;
  role: "user" | "assistant";
  content: string;
  response?: MlQaResponse;
  usedProfile?: boolean;
  createdAt: number;
}

function resolveQaTab(raw: string | null): QaTab {
  if (raw === "faq" || raw === "glossary" || raw === "ml") return raw;
  return "ml";
}

function readSavedAgentProfile(): Partial<PowerAuditInput> | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(AGENT_PROFILE_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return null;
    }
    const obj = parsed as Partial<PowerAuditInput>;
    if (typeof obj.level !== "number" || !Number.isFinite(obj.level)) {
      return null;
    }
    return obj;
  } catch {
    return null;
  }
}

function renderInlineMarkdown(text: string): React.ReactNode[] {
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return parts.map((part, idx) => {
    if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
      return (
        <strong key={idx} className="font-bold text-[var(--text-primary)]">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith("`") && part.endsWith("`") && part.length > 2) {
      return (
        <code
          key={idx}
          className="rounded border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-1.5 py-0.5 font-mono text-[11px] text-[var(--accent-primary)]"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    return <span key={idx}>{part}</span>;
  });
}

function StructuredMarkdown({ content }: { content: string }) {
  const lines = content.split(/\r?\n/);
  const blocks: React.ReactNode[] = [];
  let listBuffer: string[] = [];
  let listType: "ul" | "ol" | null = null;
  let keySeq = 0;

  const flushList = () => {
    if (listBuffer.length === 0 || !listType) return;
    const items = [...listBuffer];
    const currentType = listType;
    listBuffer = [];
    listType = null;
    if (currentType === "ol") {
      blocks.push(
        <ol
          key={`list-${keySeq++}`}
          className="my-2 space-y-1.5 pl-5 text-xs leading-relaxed text-[var(--text-secondary)] sm:text-sm"
        >
          {items.map((item, idx) => (
            <li key={idx} className="list-decimal marker:font-semibold marker:text-[var(--accent-primary)]">
              {renderInlineMarkdown(item)}
            </li>
          ))}
        </ol>
      );
    } else {
      blocks.push(
        <ul
          key={`list-${keySeq++}`}
          className="my-2 space-y-1.5 pl-4 text-xs leading-relaxed text-[var(--text-secondary)] sm:text-sm"
        >
          {items.map((item, idx) => (
            <li key={idx} className="list-disc marker:text-[var(--accent-primary)]">
              {renderInlineMarkdown(item)}
            </li>
          ))}
        </ul>
      );
    }
  };

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) {
      flushList();
      continue;
    }

    if (line.startsWith("### ")) {
      flushList();
      blocks.push(
        <h4
          key={`h4-${keySeq++}`}
          className="mt-3 mb-1 text-xs font-bold uppercase tracking-wide text-[var(--accent-secondary)] sm:text-sm"
        >
          {renderInlineMarkdown(line.slice(4))}
        </h4>
      );
      continue;
    }

    if (line.startsWith("## ") || line.startsWith("# ")) {
      flushList();
      const headingText = line.startsWith("## ") ? line.slice(3) : line.slice(2);
      blocks.push(
        <h3
          key={`h3-${keySeq++}`}
          className="mt-3 mb-1.5 text-sm font-bold text-[var(--text-primary)] sm:text-base"
        >
          {renderInlineMarkdown(headingText)}
        </h3>
      );
      continue;
    }

    if (/^\d+\.\s+/.test(line)) {
      if (listType && listType !== "ol") flushList();
      listType = "ol";
      listBuffer.push(line.replace(/^\d+\.\s+/, ""));
      continue;
    }

    if (/^[-*•]\s+/.test(line)) {
      if (listType && listType !== "ul") flushList();
      listType = "ul";
      listBuffer.push(line.replace(/^[-*•]\s+/, ""));
      continue;
    }

    flushList();
    blocks.push(
      <p
        key={`p-${keySeq++}`}
        className="my-1.5 text-xs leading-relaxed text-[var(--text-secondary)] sm:text-sm"
      >
        {renderInlineMarkdown(line)}
      </p>
    );
  }

  flushList();
  return <div className="space-y-0.5">{blocks}</div>;
}

export function QaWorkspace() {
  const router = useRouter();
  const params = useSearchParams();
  const rawTab = params.get("tab");

  const [activeTab, setActiveTab] = useState<QaTab>(() => resolveQaTab(rawTab));
  const [questionInput, setQuestionInput] = useState("");
  const [attachProfile, setAttachProfile] = useState(true);
  const [savedProfile, setSavedProfile] = useState<Partial<PowerAuditInput> | null>(null);
  const [messages, setMessages] = useState<QaThreadItem[]>([]);
  const [isAsking, setIsAsking] = useState(false);

  // FAQ & Glossary filters
  const [faqQuery, setFaqQuery] = useState("");
  const [faqCategory, setFaqCategory] = useState<string>("all");
  const [glossaryQuery, setGlossaryQuery] = useState("");

  const threadEndRef = useRef<HTMLDivElement | null>(null);
  const { status, progressPct, preload, ask } = useLocalMlEngine();

  useEffect(() => {
    setActiveTab(resolveQaTab(rawTab));
  }, [rawTab]);

  // Lazily warm up ONNX embedding worker on mount without blocking initial render
  useEffect(() => {
    preload();
  }, [preload]);

  // Read saved Agent profile from localStorage on client mount
  useEffect(() => {
    setSavedProfile(readSavedAgentProfile());
  }, []);

  const handleSelectTab = (next: QaTab) => {
    setActiveTab(next);
    router.replace(`/qa?tab=${next}`, { scroll: false });
  };

  const handleAsk = useCallback(
    async (rawQuestion: string) => {
      const trimmed = rawQuestion.trim();
      if (!trimmed || isAsking) return;

      const freshProfile = readSavedAgentProfile();
      setSavedProfile(freshProfile);
      const profileToUse = attachProfile && freshProfile ? freshProfile : undefined;

      const userMsg: QaThreadItem = {
        id: `u-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        role: "user",
        content: trimmed,
        usedProfile: Boolean(profileToUse),
        createdAt: Date.now(),
      };

      setMessages((prev) => [...prev, userMsg]);
      setQuestionInput("");
      setIsAsking(true);

      try {
        const res = await ask(trimmed, profileToUse);
        const assistantMsg: QaThreadItem = {
          id: `a-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          role: "assistant",
          content: res.answerMarkdown,
          response: res,
          usedProfile: Boolean(profileToUse),
          createdAt: Date.now(),
        };
        setMessages((prev) => [...prev, assistantMsg]);
      } catch {
        const fallbackMsg: QaThreadItem = {
          id: `a-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          role: "assistant",
          content:
            "Không thể xử lý câu hỏi lúc này. Vui lòng thử gửi lại hoặc chuyển sang tab **FAQ Phổ Biến** / **Từ Điển Việt–Anh** để tra cứu trực tiếp.",
          usedProfile: Boolean(profileToUse),
          createdAt: Date.now(),
        };
        setMessages((prev) => [...prev, fallbackMsg]);
      } finally {
        setIsAsking(false);
        setTimeout(() => {
          threadEndRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
        }, 40);
      }
    },
    [ask, attachProfile, isAsking]
  );

  const handleSubmitForm = (e: React.FormEvent) => {
    e.preventDefault();
    void handleAsk(questionInput);
  };

  const normFaqQ = normalizeText(faqQuery);
  const filteredFaqs = useMemo(() => {
    return FAQ_ITEMS.filter((item) => {
      if (faqCategory !== "all" && item.category !== faqCategory) return false;
      if (!normFaqQ) return true;
      const hay = normalizeText(
        `${item.question} ${item.answer} ${item.aliases.join(" ")} ${item.categoryLabel}`
      );
      return hay.includes(normFaqQ);
    });
  }, [normFaqQ, faqCategory]);

  const normGlossaryQ = normalizeText(glossaryQuery);
  const filteredGlossary = useMemo(() => {
    if (!normGlossaryQ) return GLOSSARY_TERMS;
    return GLOSSARY_TERMS.filter((t) =>
      normalizeText(`${t.vi} ${t.en} ${t.meaning} ${t.aliases.join(" ")}`).includes(
        normGlossaryQ
      )
    );
  }, [normGlossaryQ]);

  const statusPillLabel =
    status === "ready"
      ? "ONNX Semantic + BM25 (Nội bộ)"
      : status === "loading"
        ? `Đang tải mô hình ML lần đầu (${progressPct}%) — đang trả lời tức thì bằng BM25`
        : "BM25 Tức Thì (Nội bộ)";

  const statusPillClass =
    status === "ready"
      ? "border-emerald-500/35 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
      : status === "loading"
        ? "border-amber-500/35 bg-[var(--accent-primary-soft)] text-[var(--accent-primary)]"
        : "border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)]";

  return (
    <div className="space-y-6">
      {/* Header + Status Pill */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[var(--text-primary)] sm:text-3xl">
            Trung Tâm <span className="text-[var(--accent-primary)]">Hỏi–Đáp ML</span> &amp; Tra Cứu
          </h1>
          <p className="mt-1.5 text-sm text-[var(--text-secondary)]">
            Trả lời tức thì từ kho tri thức Sword x Staff nội bộ (ONNX Semantic + BM25 Hybrid) — không cần API bên ngoài.
          </p>
        </div>

        <div
          className={`inline-flex items-center gap-2 self-start rounded-full border px-3.5 py-1.5 text-xs font-semibold sm:self-auto ${statusPillClass}`}
        >
          {status === "loading" ? (
            <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin" />
          ) : status === "ready" ? (
            <Cpu className="h-3.5 w-3.5 shrink-0" />
          ) : (
            <Zap className="h-3.5 w-3.5 shrink-0" />
          )}
          <span>{statusPillLabel}</span>
        </div>
      </div>

      {/* Sub-tabs */}
      <div
        role="tablist"
        aria-label="Chế độ Hỏi Đáp"
        className="flex flex-wrap gap-2 border-b border-[var(--border-subtle)] pb-4"
      >
        {QA_TABS.map((t) => {
          const Icon = t.icon;
          const active = activeTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => handleSelectTab(t.id)}
              className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 text-xs font-semibold transition sm:text-sm ${
                active
                  ? "border-[var(--accent-primary)] bg-[var(--accent-primary-soft)] text-[var(--accent-primary)]"
                  : "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--accent-primary)]/40 hover:text-[var(--text-primary)]"
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: ML CHAT */}
      {activeTab === "ml" && (
        <div className="space-y-4">
          {/* Control Strip: Profile Toggle & Clear */}
          <div className="sxs-card flex flex-wrap items-center justify-between gap-3 p-4">
            <label className="inline-flex cursor-pointer items-center gap-2.5 text-xs font-semibold text-[var(--text-primary)] sm:text-sm">
              <input
                type="checkbox"
                checked={attachProfile}
                onChange={(e) => setAttachProfile(e.target.checked)}
                className="h-4 w-4 accent-[var(--accent-secondary)]"
              />
              <UserCheck className="h-4 w-4 text-[var(--accent-secondary)]" />
              <span>Gắn hồ sơ Agent của tôi</span>
            </label>

            <div className="flex flex-wrap items-center gap-2 text-xs">
              {savedProfile ? (
                <span className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-1 font-medium text-[var(--text-secondary)]">
                  Hồ sơ lưu: Cấp {savedProfile.level} •{" "}
                  {(savedProfile.combatPower ?? 0).toLocaleString("vi-VN")} LC
                </span>
              ) : (
                <Link
                  href="/agent"
                  className="inline-flex items-center gap-1 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-1 font-semibold text-[var(--accent-secondary)] hover:border-[var(--accent-secondary)]"
                >
                  Chưa có hồ sơ — mở Agent <ArrowRight className="h-3 w-3" />
                </Link>
              )}

              {messages.length > 0 && (
                <button
                  type="button"
                  onClick={() => setMessages([])}
                  className="inline-flex items-center gap-1 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1 font-semibold text-[var(--text-muted)] transition hover:border-red-500/40 hover:text-red-600 dark:hover:text-red-400"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Xóa hội thoại
                </button>
              )}
            </div>
          </div>

          {/* Starter Prompt Chips */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--text-muted)]">
              <Sparkles className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
              Gợi ý nhanh:
            </span>
            {STARTER_PROMPTS.map((prompt) => (
              <button
                key={prompt}
                type="button"
                disabled={isAsking}
                onClick={() => void handleAsk(prompt)}
                className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] transition hover:border-[var(--accent-primary)] hover:bg-[var(--accent-primary-soft)] hover:text-[var(--accent-primary)] disabled:opacity-50"
              >
                {prompt}
              </button>
            ))}
          </div>

          {/* Chat Thread */}
          <div className="sxs-card min-h-[320px] space-y-4 p-4 sm:p-6">
            {messages.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-10 text-center">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-[var(--border-subtle)] bg-[var(--accent-primary-soft)] text-[var(--accent-primary)]">
                  <Bot className="h-6 w-6" />
                </div>
                <h2 className="mt-3 text-base font-bold text-[var(--text-primary)]">
                  Hỏi bất kỳ điều gì về Sword x Staff
                </h2>
                <p className="mt-1 max-w-lg text-xs text-[var(--text-secondary)] sm:text-sm">
                  Hỗ trợ tiếng Việt có dấu / không dấu và thuật ngữ quốc tế (Stellatie, Nyxarchon, Micaela, T1–T4). Bật &ldquo;Gắn hồ sơ Agent của tôi&rdquo; để nhận tư vấn theo đúng chỉ số nhân vật.
                </p>
              </div>
            ) : (
              messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}
                >
                  {msg.role === "user" ? (
                    <div className="max-w-[85%] rounded-2xl border border-[var(--accent-secondary)]/30 bg-[var(--accent-secondary-soft)] px-4 py-3 text-xs font-medium text-[var(--text-primary)] sm:text-sm">
                      <div>{msg.content}</div>
                      {msg.usedProfile && (
                        <div className="mt-1 text-[10px] font-semibold text-[var(--accent-secondary)]">
                          Đã đính kèm hồ sơ Agent
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="w-full max-w-[95%] space-y-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-4 sm:p-5">
                      {/* Meta header */}
                      {msg.response && (
                        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-2 text-[11px]">
                          <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--accent-primary)]">
                            <Bot className="h-3.5 w-3.5" />
                            {msg.response.mode === "onnx_hybrid"
                              ? "ONNX Semantic + BM25"
                              : "BM25 Tức Thì"}
                          </span>
                          <span className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-0.5 font-mono text-[10px] text-[var(--text-muted)]">
                            {msg.response.latencyMs}ms
                          </span>
                        </div>
                      )}

                      {/* Structured Markdown Body */}
                      <StructuredMarkdown content={msg.content} />

                      {/* Clickable Wiki Citations */}
                      {msg.response && msg.response.citations.length > 0 && (
                        <div className="border-t border-[var(--border-subtle)] pt-3">
                          <div className="mb-1.5 text-[11px] font-semibold uppercase tracking-wide text-[var(--text-muted)]">
                            Nguồn Wiki liên quan
                          </div>
                          <div className="flex flex-wrap gap-2">
                            {msg.response.citations.map((c, idx) => (
                              <Link
                                key={`${c.href}-${idx}`}
                                href={c.href}
                                className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1 text-xs font-medium text-[var(--accent-secondary)] transition hover:border-[var(--accent-secondary)]"
                              >
                                <span>{c.title}</span>
                                <ExternalLink className="h-3 w-3 shrink-0" />
                              </Link>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Follow-up Question Chips */}
                      {msg.response && msg.response.relatedQuestions.length > 0 && (
                        <div className="border-t border-[var(--border-subtle)] pt-3">
                          <div className="mb-1.5 text-[11px] font-semibold uppercase tracking-wide text-[var(--text-muted)]">
                            Câu hỏi tiếp theo
                          </div>
                          <div className="flex flex-wrap gap-1.5">
                            {msg.response.relatedQuestions.map((rq) => (
                              <button
                                key={rq}
                                type="button"
                                disabled={isAsking}
                                onClick={() => void handleAsk(rq)}
                                className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1 text-xs font-medium text-[var(--text-secondary)] transition hover:border-[var(--accent-primary)] hover:text-[var(--accent-primary)] disabled:opacity-50"
                              >
                                {rq}
                              </button>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              ))
            )}
            <div ref={threadEndRef} />
          </div>

          {/* Input Bar (ZERO image uploads) */}
          <form onSubmit={handleSubmitForm} className="flex gap-2">
            <input
              value={questionInput}
              onChange={(e) => setQuestionInput(e.target.value)}
              placeholder="Nhập câu hỏi của bạn (VD: khi nào dừng quay Stellatie, combo Hiền Triết T2...)"
              className="sxs-input flex-1 px-4 py-3 text-sm placeholder:text-[var(--text-muted)]"
            />
            <button
              type="submit"
              disabled={isAsking || !questionInput.trim()}
              className="sxs-btn-primary inline-flex shrink-0 items-center gap-2 px-5 py-3 text-sm transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isAsking ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Send className="h-4 w-4" />
              )}
              <span className="hidden sm:inline">Gửi câu hỏi</span>
            </button>
          </form>
        </div>
      )}

      {/* TAB 2: FAQ */}
      {activeTab === "faq" && (
        <div className="space-y-4">
          <div className="space-y-3">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-[var(--accent-primary)]" />
              <input
                value={faqQuery}
                onChange={(e) => setFaqQuery(e.target.value)}
                placeholder="Lọc câu hỏi thường gặp (tiếng Việt không dấu hoặc tiếng Anh)..."
                className="sxs-input w-full py-2.5 pl-10 pr-4 text-sm placeholder:text-[var(--text-muted)]"
              />
            </div>

            <div className="flex flex-wrap gap-2">
              {FAQ_CATEGORIES.map((c) => (
                <button
                  key={c.key}
                  type="button"
                  onClick={() => setFaqCategory(c.key)}
                  className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
                    faqCategory === c.key
                      ? "border-[var(--accent-primary)] bg-[var(--accent-primary-soft)] text-[var(--accent-primary)]"
                      : "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                  }`}
                >
                  {c.label}
                </button>
              ))}
            </div>
          </div>

          {filteredFaqs.length === 0 ? (
            <div className="sxs-card p-8 text-center text-sm text-[var(--text-secondary)]">
              Không có câu hỏi khớp với &ldquo;{faqQuery}&rdquo;.{" "}
              <button
                type="button"
                onClick={() => {
                  const q = faqQuery.trim();
                  handleSelectTab("ml");
                  if (q) void handleAsk(q);
                }}
                className="font-semibold text-[var(--accent-primary)] underline"
              >
                Hỏi ngay bằng Trợ Lý ML
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredFaqs.map((faq) => (
                <article key={faq.id} id={faq.id} className="sxs-card scroll-mt-20 p-5">
                  <span className="inline-block rounded-full border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--accent-secondary)]">
                    {faq.categoryLabel}
                  </span>
                  <h2 className="mt-2 text-base font-bold text-[var(--text-primary)]">
                    {faq.question}
                  </h2>
                  <p className="mt-2 text-xs leading-relaxed text-[var(--text-secondary)] sm:text-sm">
                    {faq.answer}
                  </p>
                  <div className="mt-3">
                    <Link
                      href={faq.relatedHref}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--accent-primary)] hover:underline"
                    >
                      {faq.relatedLabel} <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: GLOSSARY */}
      {activeTab === "glossary" && (
        <div className="space-y-4">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-[var(--accent-primary)]" />
            <input
              value={glossaryQuery}
              onChange={(e) => setGlossaryQuery(e.target.value)}
              placeholder="Tra thuật ngữ Việt (Funtap) ↔ Anh (Global)..."
              className="sxs-input w-full py-2.5 pl-10 pr-4 text-sm placeholder:text-[var(--text-muted)]"
            />
          </div>

          <section className="sxs-card p-5 sm:p-6">
            <h2 className="text-base font-bold text-[var(--text-primary)] sm:text-lg">
              Từ Điển Thuật Ngữ Việt (Funtap) ↔ Anh (Quốc Tế)
            </h2>
            <div className="mt-4 overflow-x-auto">
              <table className="w-full min-w-[540px] text-left text-xs sm:text-sm">
                <thead>
                  <tr className="border-b border-[var(--border-subtle)] text-[var(--text-muted)]">
                    <th className="py-2 pr-4">Tiếng Việt (Funtap)</th>
                    <th className="py-2 pr-4">Tiếng Anh (Global)</th>
                    <th className="py-2">Ý Nghĩa &amp; Mẹo Nhanh</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)]">
                  {filteredGlossary.map((t) => (
                    <tr key={t.id}>
                      <td className="py-2.5 pr-4 font-semibold text-[var(--accent-primary)]">
                        {t.vi}
                      </td>
                      <td className="py-2.5 pr-4 font-mono text-[var(--accent-secondary)]">
                        {t.en}
                      </td>
                      <td className="py-2.5 text-[var(--text-secondary)]">{t.meaning}</td>
                    </tr>
                  ))}
                  {filteredGlossary.length === 0 && (
                    <tr>
                      <td
                        colSpan={3}
                        className="py-6 text-center text-sm text-[var(--text-muted)]"
                      >
                        Không tìm thấy thuật ngữ phù hợp.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}

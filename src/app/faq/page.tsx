"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { FAQ_ITEMS, GLOSSARY_TERMS } from "@/database/faq";
import { normalizeText } from "@/backend/search-engine";
import { ArrowRight, Search } from "lucide-react";

const CATEGORIES = [
  { key: "all", label: "Tất cả" },
  { key: "newbie", label: "Tân thủ & Chuyển chức" },
  { key: "damage", label: "Sát thương & LC ảo" },
  { key: "gear", label: "Trang bị & Ngọc" },
  { key: "pets", label: "Ảo Thú & Đồng Hành" },
  { key: "events", label: "Sự kiện & Tài nguyên" },
  { key: "spending", label: "Nạp tiền & Skin" },
] as const;

export default function FaqPage() {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<string>("all");

  const normQ = normalizeText(query);

  const filteredFaqs = useMemo(() => {
    return FAQ_ITEMS.filter((item) => {
      if (category !== "all" && item.category !== category) return false;
      if (!normQ) return true;
      const hay = normalizeText(`${item.question} ${item.answer} ${item.aliases.join(" ")} ${item.categoryLabel}`);
      return hay.includes(normQ);
    });
  }, [normQ, category]);

  const filteredGlossary = useMemo(() => {
    if (!normQ) return GLOSSARY_TERMS;
    return GLOSSARY_TERMS.filter((t) =>
      normalizeText(`${t.vi} ${t.en} ${t.meaning} ${t.aliases.join(" ")}`).includes(normQ)
    );
  }, [normQ]);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-slate-50 sm:text-3xl">
          Trung Tâm <span className="text-amber-400">Hỏi–Đáp</span> &amp; Từ Điển Việt–Anh
        </h1>
        <p className="mt-1.5 text-sm text-slate-400">
          Gõ câu hỏi tự nhiên (hỗ trợ tiếng Việt không dấu hoặc thuật ngữ tiếng Anh như &ldquo;stellatie&rdquo;, &ldquo;nyxarchon&rdquo;, &ldquo;luc chien ao&rdquo;) để tra lời giải đáp ngay lập tức.
        </p>
      </div>

      {/* Search + Category filter */}
      <div className="space-y-3">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3.5 top-3 h-5 w-5 text-amber-400" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Ví dụ: khi nào dừng quay stellatie? tại sao lực chiến cao vẫn yếu? cách xếp 4 ô ảo thú..."
            className="w-full rounded-2xl border border-[#25314d] bg-[#131a2a] py-3 pl-11 pr-4 text-sm text-slate-100 placeholder-slate-500 outline-none focus:border-amber-400/60"
          />
        </div>
        <div className="flex flex-wrap gap-2">
          {CATEGORIES.map((c) => (
            <button
              key={c.key}
              onClick={() => setCategory(c.key)}
              className={`rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                category === c.key
                  ? "border-amber-400 bg-amber-500/20 text-amber-300"
                  : "border-[#25314d] bg-[#131a2a] text-slate-300 hover:border-slate-500"
              }`}
            >
              {c.label}
            </button>
          ))}
        </div>
      </div>

      {/* FAQ List */}
      <section className="space-y-3">
        {filteredFaqs.length === 0 ? (
          <div className="rounded-2xl border border-[#25314d] bg-[#131a2a] p-8 text-center text-sm text-slate-400">
            Không có câu hỏi khớp với &ldquo;{query}&rdquo;. Bạn có thể vào{" "}
            <Link href="/tools?tab=power-audit" className="font-semibold text-amber-300 underline">
              Cố Vấn Sức Mạnh AI
            </Link>{" "}
            để hỏi trực tiếp theo hồ sơ tài khoản của mình!
          </div>
        ) : (
          filteredFaqs.map((faq) => (
            <article
              key={faq.id}
              id={faq.id}
              className="scroll-mt-20 rounded-2xl border border-[#25314d] bg-[#131a2a] p-5"
            >
              <span className="rounded bg-slate-800 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-sky-300">
                {faq.categoryLabel}
              </span>
              <h2 className="mt-2 text-base font-bold text-slate-100">{faq.question}</h2>
              <p className="mt-2 text-xs leading-relaxed text-slate-300 sm:text-sm">{faq.answer}</p>
              <div className="mt-3">
                <Link
                  href={faq.relatedHref}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-amber-300 hover:underline"
                >
                  {faq.relatedLabel} <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </article>
          ))
        )}
      </section>

      {/* Bilingual Glossary */}
      <section id="glossary" className="scroll-mt-20 rounded-2xl border border-[#25314d] bg-[#131a2a] p-5 sm:p-6">
        <h2 className="text-lg font-bold text-slate-100">Từ Điển Thuật Ngữ Việt (Funtap) ↔ Anh (Quốc Tế)</h2>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[540px] text-left text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-[#25314d] text-slate-400">
                <th className="py-2 pr-4">Tiếng Việt (Funtap)</th>
                <th className="py-2 pr-4">Tiếng Anh (Global)</th>
                <th className="py-2">Ý Nghĩa &amp; Mẹo Nhanh</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1f2940]">
              {filteredGlossary.map((t) => (
                <tr key={t.id}>
                  <td className="py-2.5 pr-4 font-semibold text-amber-300">{t.vi}</td>
                  <td className="py-2.5 pr-4 font-mono text-sky-300">{t.en}</td>
                  <td className="py-2.5 text-slate-300">{t.meaning}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

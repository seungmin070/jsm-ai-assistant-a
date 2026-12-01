"use client";

import React, { useState } from "react";
import {
  CheckCircle2,
  ClipboardCopy,
  RefreshCw,
  Sparkles,
} from "lucide-react";
import { MascotM } from "@/components/ClayMascots";
import type { IndustryMode, StoreProfile } from "@/lib/storeStorage";

interface MatePromoTabProps {
  industryMode: IndustryMode;
  storeProfile: StoreProfile;
  onOneTapCopySaved: () => void;
}

const PT_KEYWORDS = [
  "신규 회원 체험 이벤트",
  "직장인 거북목 체형교정",
  "여름 대비 바디체인지 10회반",
];

const RESTAURANT_KEYWORDS = [
  "비 오는 날 막걸리·전",
  "시험기간 뒷풀이 단체석",
  "새벽 4시까지 야시장 안주",
];

export default function MatePromoTab({
  industryMode,
  storeProfile,
  onOneTapCopySaved,
}: MatePromoTabProps) {
  const [promoChannel, setPromoChannel] = useState<
    "인스타그램" | "네이버 플레이스"
  >("인스타그램");
  const [keyword, setKeyword] = useState<string>("");
  const [loading, setLoading] = useState<boolean>(false);
  const [postText, setPostText] = useState<string>("");
  const [hashtags, setHashtags] = useState<string[]>([]);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [copied, setCopied] = useState<boolean>(false);

  const keywordChips =
    industryMode === "restaurant" ? RESTAURANT_KEYWORDS : PT_KEYWORDS;

  const handleGenerate = async () => {
    if (!keyword.trim()) {
      setErrorMsg("오늘의 홍보 키워드를 입력하거나 추천 키워드를 눌러주세요.");
      return;
    }
    setLoading(true);
    setErrorMsg(null);
    setCopied(false);
    try {
      const res = await fetch("/api/generate-reply", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "generate_promo",
          keyword,
          promoChannel,
          industryMode,
          storeProfile,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "홍보 문구 생성 실패");
      setPostText(data.post || "");
      setHashtags(Array.isArray(data.hashtags) ? data.hashtags : []);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "홍보 글 작성 중 오류가 발생했습니다."
      );
    } finally {
      setLoading(false);
    }
  };

  const fullCopyPayload =
    hashtags.length > 0 ? `${postText}\n\n${hashtags.join(" ")}` : postText;

  const handleCopy = async () => {
    if (!fullCopyPayload.trim()) return;
    try {
      await navigator.clipboard.writeText(fullCopyPayload);
    } catch {
      const ta = document.createElement("textarea");
      ta.value = fullCopyPayload;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
    }
    setCopied(true);
    onOneTapCopySaved();
    setTimeout(() => setCopied(false), 2400);
  };

  return (
    <div className="space-y-4">
      <section className="rounded-2xl border border-white/80 bg-white/85 p-4 shadow-sm ring-1 ring-slate-200/50 backdrop-blur-md dark:border-slate-700/70 dark:bg-slate-800/80 dark:ring-slate-700/60">
        <div className="flex items-center gap-2.5">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-sky-200 bg-sky-50 dark:border-sky-700/70 dark:bg-sky-950/60">
            <MascotM size={30} trackEyes={false} />
          </span>
          <div>
            <h2 className="text-base font-extrabold text-[#0F172A] dark:text-[#F8FAFC]">
              💙 Mate · SNS 홍보 작성
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-300">
              오늘의 키워드만 입력하면 3초 만에 인스타·네이버 플레이스 공지 글을 완성합니다.
            </p>
          </div>
        </div>

        {/* 채널 선택 */}
        <div className="mt-4 grid grid-cols-2 gap-2">
          {(["인스타그램", "네이버 플레이스"] as const).map((ch) => (
            <button
              key={ch}
              type="button"
              onClick={() => setPromoChannel(ch)}
              className={`min-h-[42px] rounded-xl text-xs font-extrabold transition ${
                promoChannel === ch
                  ? "bg-[#38BDF8] text-[#0F172A] shadow-xs"
                  : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-600 dark:bg-slate-700 dark:text-slate-200 dark:hover:bg-slate-600"
              }`}
            >
              {ch}
            </button>
          ))}
        </div>

        {/* 추천 키워드 칩 */}
        <div className="mt-3 flex flex-wrap gap-1.5">
          {keywordChips.map((chip) => (
            <button
              key={chip}
              type="button"
              onClick={() => {
                setKeyword(chip);
                setCopied(false);
              }}
              className="rounded-xl border border-sky-200 bg-sky-50/70 px-3 py-1.5 text-xs font-bold text-sky-900 hover:bg-sky-100 dark:border-sky-700/70 dark:bg-sky-950/60 dark:text-sky-200 dark:hover:bg-sky-900/60"
            >
              # {chip}
            </button>
          ))}
        </div>

        <input
          type="text"
          value={keyword}
          onChange={(e) => setKeyword(e.target.value)}
          placeholder="오늘의 키워드 (예: 비 오는 날 막걸리·전 / 신규 회원 체험 이벤트)"
          className="mt-3 min-h-[50px] w-full rounded-2xl border border-slate-300 bg-[#FAF9F6] px-4 py-2.5 text-base text-slate-900 placeholder:text-slate-400 focus:border-[#38BDF8] focus:bg-white focus:outline-none dark:border-slate-600 dark:bg-slate-900/75 dark:text-slate-100 dark:placeholder:text-slate-500"
        />

        {errorMsg && (
          <div className="mt-2.5 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700 dark:border-rose-800 dark:bg-rose-950/60 dark:text-rose-200">
            {errorMsg}
          </div>
        )}

        <button
          type="button"
          disabled={loading || !keyword.trim()}
          onClick={handleGenerate}
          className="mt-3 inline-flex min-h-[54px] w-full items-center justify-center gap-2 rounded-2xl bg-[#38BDF8] px-5 py-3 text-base font-extrabold text-[#0F172A] shadow-sm transition hover:bg-sky-400 disabled:opacity-50"
        >
          {loading ? (
            <>
              <RefreshCw className="h-5 w-5 animate-spin" />
              Mate가 홍보 문구 작성 중...
            </>
          ) : (
            <>
              <Sparkles className="h-5 w-5" />
              3초 홍보 문구 생성
            </>
          )}
        </button>
      </section>

      {postText && (
        <section className="rounded-2xl border border-white/80 bg-white/85 p-4 shadow-sm ring-1 ring-sky-200/60 backdrop-blur-md dark:border-slate-700/70 dark:bg-slate-800/80 dark:ring-sky-700/50">
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm font-extrabold text-[#0F172A] dark:text-[#F8FAFC]">
              {promoChannel} 홍보 초안
            </span>
          </div>

          <textarea
            value={postText}
            onChange={(e) => setPostText(e.target.value)}
            rows={8}
            className="mt-3 w-full rounded-2xl border border-slate-300 bg-white p-3.5 text-base leading-relaxed text-slate-900 focus:border-[#10B981] focus:outline-none dark:border-slate-600 dark:bg-slate-900/80 dark:text-slate-100"
          />

          {hashtags.length > 0 && (
            <div className="mt-2.5 flex flex-wrap gap-1.5">
              {hashtags.map((tag) => (
                <span
                  key={tag}
                  className="rounded-lg bg-sky-50 px-2.5 py-1 text-xs font-bold text-sky-800 dark:bg-sky-950/70 dark:text-sky-200"
                >
                  {tag}
                </span>
              ))}
            </div>
          )}

          <button
            type="button"
            onClick={handleCopy}
            className="mt-3 flex min-h-[54px] w-full items-center justify-center gap-2 rounded-2xl bg-[#10B981] px-5 py-3 text-base font-extrabold text-white shadow-md transition hover:bg-emerald-600"
          >
            {copied ? (
              <>
                <CheckCircle2 className="h-5 w-5" />
                해시태그까지 원탭 복사 완료! (누적 절감 +3분)
              </>
            ) : (
              <>
                <ClipboardCopy className="h-5 w-5" />
                원탭 복사하기 (+3분 절감)
              </>
            )}
          </button>
        </section>
      )}
    </div>
  );
}

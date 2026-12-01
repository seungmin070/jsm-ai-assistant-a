"use client";

import React, { useState } from "react";
import {
  CheckCircle2,
  ClipboardCopy,
  RefreshCw,
  Sparkles,
  Star,
} from "lucide-react";
import { MascotJ } from "@/components/ClayMascots";
import type { IndustryMode, StoreProfile } from "@/lib/storeStorage";

interface JoyReviewTabProps {
  industryMode: IndustryMode;
  storeProfile: StoreProfile;
  onOneTapCopySaved: () => void;
}

const PT_REVIEW_SAMPLES = [
  {
    label: "5점 · 체형교정 만족",
    rating: 5,
    text: "거북목이랑 라운드숄더 때문에 1:1 체험 받고 10회 등록했는데 자세 설명을 너무 친절하게 해주세요! 주차도 편해서 퇴근 후 꾸준히 오기 좋네요.",
  },
  {
    label: "3점 · 시간대 아쉬움",
    rating: 3,
    text: "트레이너님 수업은 정말 꼼꼼하고 좋은데 저녁 피크 시간대 예약 잡기가 조금 빠듯해서 아쉬웠어요.",
  },
];

const RESTAURANT_REVIEW_SAMPLES = [
  {
    label: "5점 · 안주·분위기 극찬",
    rating: 5,
    text: "시험 끝나고 친구들이랑 8명 단체로 갔는데 모듬꼬치랑 얼큰 어묵전골 진짜 맛있어요! 가성비도 좋고 새벽까지 해서 너무 잘 놀다 갑니다~",
  },
  {
    label: "3점 · 피크타임 대기 아쉬움",
    rating: 3,
    text: "음식이랑 하이볼은 맛있는데 금요일 밤 10시쯤 가니 안주가 나오는데 시간이 조금 걸렸어요.",
  },
];

export default function JoyReviewTab({
  industryMode,
  storeProfile,
  onOneTapCopySaved,
}: JoyReviewTabProps) {
  const [rating, setRating] = useState<number>(5);
  const [reviewText, setReviewText] = useState<string>("");
  const [loading, setLoading] = useState<boolean>(false);
  const [reply, setReply] = useState<string>("");
  const [toneSummary, setToneSummary] = useState<string>("");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [copied, setCopied] = useState<boolean>(false);

  const samples =
    industryMode === "restaurant" ? RESTAURANT_REVIEW_SAMPLES : PT_REVIEW_SAMPLES;

  const handleGenerate = async () => {
    if (!reviewText.trim()) {
      setErrorMsg("고객 리뷰 내용을 먼저 입력하거나 샘플을 선택해 주세요.");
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
          mode: "generate_review_reply",
          reviewText,
          rating,
          industryMode,
          storeProfile,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "리뷰 답글 생성 실패");
      setReply(data.reply || "");
      setToneSummary(data.toneSummary || "");
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "답글 생성 중 오류가 발생했습니다."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = async () => {
    if (!reply.trim()) return;
    try {
      await navigator.clipboard.writeText(reply);
    } catch {
      const ta = document.createElement("textarea");
      ta.value = reply;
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
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-amber-200 bg-amber-50 dark:border-amber-700/70 dark:bg-amber-950/60">
              <MascotJ size={30} trackEyes={false} />
            </span>
            <div>
              <h2 className="text-base font-extrabold text-[#0F172A] dark:text-[#F8FAFC]">
                💛 Joy · 리뷰 자동 답글
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-300">
                별점과 고객 리뷰를 넣으면 [{storeProfile.shopName}] 말투로 답글을 써줍니다.
              </p>
            </div>
          </div>
        </div>

        {/* 별점 선택 + 샘플 버튼 */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1">
            {[1, 2, 3, 4, 5].map((star) => (
              <button
                key={star}
                type="button"
                onClick={() => setRating(star)}
                aria-label={`${star}점`}
                className="p-1 transition hover:scale-110"
              >
                <Star
                  className={`h-6 w-6 ${
                    star <= rating
                      ? "fill-[#FBBF24] text-[#FBBF24]"
                      : "text-slate-300 dark:text-slate-600"
                  }`}
                />
              </button>
            ))}
            <span className="ml-1 text-sm font-extrabold text-[#0F172A] dark:text-[#F8FAFC]">
              {rating}점
            </span>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {samples.map((s) => (
              <button
                key={s.label}
                type="button"
                onClick={() => {
                  setRating(s.rating);
                  setReviewText(s.text);
                  setCopied(false);
                }}
                className="rounded-xl border border-amber-200 bg-amber-50/70 px-2.5 py-1.5 text-xs font-bold text-amber-900 hover:bg-amber-100 dark:border-amber-700/70 dark:bg-amber-950/60 dark:text-amber-200 dark:hover:bg-amber-900/60"
              >
                {s.label}
              </button>
            ))}
          </div>
        </div>

        <textarea
          value={reviewText}
          onChange={(e) => setReviewText(e.target.value)}
          rows={4}
          placeholder="네이버 플레이스·카카오맵·배달앱 고객 리뷰 내용을 그대로 붙여넣으세요..."
          className="mt-3 w-full rounded-2xl border border-slate-300 bg-[#FAF9F6] p-3.5 text-base leading-relaxed text-slate-900 placeholder:text-slate-400 focus:border-[#FBBF24] focus:bg-white focus:outline-none dark:border-slate-600 dark:bg-slate-900/75 dark:text-slate-100 dark:placeholder:text-slate-500"
        />

        {errorMsg && (
          <div className="mt-2.5 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700 dark:border-rose-800 dark:bg-rose-950/60 dark:text-rose-200">
            {errorMsg}
          </div>
        )}

        <button
          type="button"
          disabled={loading || !reviewText.trim()}
          onClick={handleGenerate}
          className="mt-3 inline-flex min-h-[54px] w-full items-center justify-center gap-2 rounded-2xl bg-[#FBBF24] px-5 py-3 text-base font-extrabold text-[#0F172A] shadow-sm transition hover:bg-amber-400 disabled:opacity-50"
        >
          {loading ? (
            <>
              <RefreshCw className="h-5 w-5 animate-spin" />
              Joy가 정성스러운 답글 작성 중...
            </>
          ) : (
            <>
              <Sparkles className="h-5 w-5" />
              사장님 리뷰 답글 생성
            </>
          )}
        </button>
      </section>

      {reply && (
        <section className="rounded-2xl border border-white/80 bg-white/85 p-4 shadow-sm ring-1 ring-amber-200/60 backdrop-blur-md dark:border-slate-700/70 dark:bg-slate-800/80 dark:ring-amber-700/50">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-sm font-extrabold text-[#0F172A] dark:text-[#F8FAFC]">
              생성된 리뷰 답글 초안
            </span>
            {toneSummary && (
              <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-bold text-amber-900 ring-1 ring-amber-200 dark:bg-amber-950/70 dark:text-amber-200 dark:ring-amber-700/70">
                {toneSummary}
              </span>
            )}
          </div>

          <textarea
            value={reply}
            onChange={(e) => setReply(e.target.value)}
            rows={6}
            className="mt-3 w-full rounded-2xl border border-slate-300 bg-white p-3.5 text-base leading-relaxed text-slate-900 focus:border-[#10B981] focus:outline-none dark:border-slate-600 dark:bg-slate-900/80 dark:text-slate-100"
          />

          <button
            type="button"
            onClick={handleCopy}
            className="mt-3 flex min-h-[54px] w-full items-center justify-center gap-2 rounded-2xl bg-[#10B981] px-5 py-3 text-base font-extrabold text-white shadow-md transition hover:bg-emerald-600"
          >
            {copied ? (
              <>
                <CheckCircle2 className="h-5 w-5" />
                복사 완료! (누적 절감 시간 +3분)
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

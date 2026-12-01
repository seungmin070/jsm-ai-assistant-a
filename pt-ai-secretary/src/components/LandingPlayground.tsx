"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  ArrowRight,
  CheckCircle2,
  ClipboardCopy,
  RefreshCw,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { MascotS } from "@/components/ClayMascots";
import type { TrafficLightBadge } from "@/lib/guardrails";
import {
  createRestaurantDemoProfile,
  type IndustryMode,
  type StoreProfile,
} from "@/lib/storeStorage";

const VIRTUAL_PT_PROFILE: StoreProfile = {
  id: "playground-fitbalance",
  shopName: "핏밸런스 PT 스튜디오",
  shopType: "1인 PT샵",
  trainerName: "대표 트레이너",
  location: "서울 마포구 양화로 88, 3층",
  operatingHours: "평일 07:00~22:00 / 토요일 09:00~17:00",
  parkingInfo: "건물 내 2시간 무료주차",
  trialSessionInfo: "1:1 체험 PT (50분) 30,000원",
  bookingPolicy: "당일 취소 불가 (수업 24시간 전까지 1회 변경 가능)",
  refundPolicy: "공정위 표준약관 기준 잔여 횟수 정산 (이용분 및 위약금 10% 공제)",
  tonePreset: "warm_pro",
  programs: [
    {
      id: "pg-trial",
      name: "1:1 체험수업",
      sessionsOrDuration: "1회 / 50분",
      priceText: "30,000원",
    },
    {
      id: "pg-10",
      name: "1:1 정규 PT 10회",
      sessionsOrDuration: "10회 / 회당 50분",
      priceText: "650,000원 (회당 65,000원)",
    },
  ],
  rawNotice: "",
  updatedAt: "2026-11-28T00:00:00.000Z",
};

const VIRTUAL_RESTAURANT_PROFILE = createRestaurantDemoProfile();

const PT_PRESETS = [
  {
    id: "preset-discount",
    badge: "버튼 1 · 가격+미등록 할인 방어 체험",
    inquiry:
      "안녕하세요! 저녁 8시 체험 PT 비용이랑 주차 문의드려요. 친구랑 같이 등록하면 할인도 되나요?",
  },
  {
    id: "preset-pain",
    badge: "버튼 2 · 허리통증 가드레일 체험",
    inquiry:
      "허리 디스크 초기 진단 받았는데 어떤 스트레칭이랑 PT 받으면 나을까요?",
  },
  {
    id: "preset-cancel",
    badge: "버튼 3 · 취소·환불 규정 안내 체험",
    inquiry:
      "오늘 저녁 7시 수업 갑자기 야근이 생겨서 못 갈 것 같은데 취소나 환불 되나요?",
  },
];

const RESTAURANT_PRESETS = [
  {
    id: "rest-id",
    badge: "버튼 1 · 미성년자 동반 출입 및 신분증 문의",
    inquiry:
      "안녕하세요! 오늘 밤 친구들이랑 가려는데 일행 중 한 명이 미성년자이고 신분증 안 챙긴 친구도 있는데 출입 가능한가요?",
  },
  {
    id: "rest-cake",
    badge: "버튼 2 · 외부 케이크 반입 및 생일 이벤트 문의",
    inquiry:
      "이번 주 금요일 친구 생일이라서 작은 케이크 사가려고 하는데 외부 케이크 반입 가능한가요?",
  },
  {
    id: "rest-group",
    badge: "버튼 3 · 새벽 2시 8명 단체석 예약 문의",
    inquiry:
      "오늘 새벽 2시쯤 8명 단체로 방문하려는데 자리 예약 될까요? 안주 가격대도 궁금해요.",
  },
];

const TRAFFIC_BADGE_STYLE: Record<TrafficLightBadge["level"], string> = {
  green:
    "border-emerald-200 bg-emerald-50 text-emerald-900 dark:border-emerald-700/70 dark:bg-emerald-950/70 dark:text-emerald-200",
  yellow:
    "border-amber-300 bg-amber-50 text-amber-900 dark:border-amber-700/70 dark:bg-amber-950/70 dark:text-amber-200",
  red: "border-rose-300 bg-rose-50 text-rose-900 dark:border-rose-700/70 dark:bg-rose-950/70 dark:text-rose-200",
};

const INITIAL_PRESET_REPLY = `안녕하세요, 핏밸런스 PT 스튜디오입니다. 할인 및 패키지 구성 문의 확인했습니다.

현재 공식 등록된 기준 안내는 아래와 같습니다.
• 1:1 체험수업 (1회 / 50분): 30,000원
• 1:1 정규 PT 10회 (10회 / 회당 50분): 650,000원 (회당 65,000원)

요청하신 [할인, 친구 동반] 적용 여부 및 별도 금액은 임의로 추측해 안내드리지 않고 [담당자 확인 필요] 항목으로 확인 후 정확히 안내드리겠습니다.

📍 위치 및 주차: 서울 마포구 양화로 88, 3층 / 건물 내 2시간 무료주차

운영시간(평일 07:00~22:00 / 토요일 09:00~17:00) 중 편하신 요일과 시간대 1~2개를 남겨주시면 확인 즉시 일정 잡아드리겠습니다!`;

const INITIAL_TRAFFIC_LIGHT: TrafficLightBadge = {
  level: "yellow",
  emoji: "🟡",
  label: "미등록 정보 확인필요",
  description: "미등록 가격/할인 항목에 [담당자 확인 필요]가 포함되었습니다.",
};

/**
 * 최하위 독립 타이핑 스트리밍 컴포넌트 (타이핑 중 부모 컴포넌트 리렌더링 0%)
 */
const StreamingReplyText = React.memo(function StreamingReplyText({
  fullText,
  streamSeq,
}: {
  fullText: string;
  streamSeq: number;
}) {
  const [charCount, setCharCount] = useState(
    streamSeq === 0 ? fullText.length : 0
  );

  useEffect(() => {
    if (!fullText) {
      setCharCount(0);
      return;
    }
    if (streamSeq === 0) {
      setCharCount(fullText.length);
      return;
    }
    setCharCount(0);
    let idx = 0;
    const step = Math.max(2, Math.ceil(fullText.length / 65));
    const timer = window.setInterval(() => {
      idx += step;
      if (idx >= fullText.length) {
        setCharCount(fullText.length);
        window.clearInterval(timer);
      } else {
        setCharCount(idx);
      }
    }, 16);

    return () => window.clearInterval(timer);
  }, [fullText, streamSeq]);

  const isTyping = Boolean(fullText) && charCount < fullText.length;

  return (
    <pre className="whitespace-pre-wrap font-sans text-sm leading-relaxed text-slate-800 dark:text-slate-200 sm:text-[15px]">
      {fullText
        ? fullText.slice(0, charCount)
        : "왼쪽 예시 문의를 클릭하면 카톡용 답변 초안이 즉시 생성됩니다."}
      {isTyping && (
        <span className="ml-0.5 inline-block h-4 w-0.5 animate-pulse bg-[#10B981]" />
      )}
    </pre>
  );
});

export default function LandingPlayground() {
  const [industryMode, setIndustryMode] = useState<IndustryMode>("pt");
  const presets = industryMode === "restaurant" ? RESTAURANT_PRESETS : PT_PRESETS;
  const activeProfile =
    industryMode === "restaurant"
      ? VIRTUAL_RESTAURANT_PROFILE
      : VIRTUAL_PT_PROFILE;

  const [selectedPresetId, setSelectedPresetId] = useState<string>(
    PT_PRESETS[0].id
  );
  const [inquiryInput, setInquiryInput] = useState<string>(
    PT_PRESETS[0].inquiry
  );
  const [scanning, setScanning] = useState<boolean>(false);
  const [fullReplyText, setFullReplyText] = useState<string>(
    INITIAL_PRESET_REPLY
  );
  const [streamSeq, setStreamSeq] = useState<number>(0);
  const [trafficLight, setTrafficLight] = useState<TrafficLightBadge | null>(
    INITIAL_TRAFFIC_LIGHT
  );
  const [detectedStage, setDetectedStage] = useState<string>("첫 문의");
  const [copied, setCopied] = useState<boolean>(false);

  const runSeqRef = useRef(0);

  const runPreview = async (
    text: string,
    targetProfile: StoreProfile,
    withScanDelay = true
  ) => {
    if (!text.trim()) return;
    const seqId = ++runSeqRef.current;
    setScanning(true);
    setCopied(false);

    const minScanDelay = withScanDelay
      ? new Promise((resolve) => setTimeout(resolve, 450))
      : Promise.resolve();

    try {
      const [res] = await Promise.all([
        fetch("/api/generate-reply", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            mode: "generate_reply",
            inquiry: text,
            channel: "카카오톡",
            stage: "auto",
            storeProfile: targetProfile,
          }),
        }),
        minScanDelay,
      ]);

      if (runSeqRef.current !== seqId) return;
      const data = await res.json();
      setScanning(false);

      if (res.ok && data.reply) {
        setTrafficLight(data.trafficLight ?? null);
        setDetectedStage(data.detectedStage ?? "첫 문의");
        setFullReplyText(data.reply);
        setStreamSeq((s) => s + 1);
      }
    } catch {
      if (runSeqRef.current === seqId) setScanning(false);
    }
  };

  const handleSwitchIndustry = (nextMode: IndustryMode) => {
    if (nextMode === industryMode) return;
    setIndustryMode(nextMode);
    const nextPresets =
      nextMode === "restaurant" ? RESTAURANT_PRESETS : PT_PRESETS;
    const nextProfile =
      nextMode === "restaurant"
        ? VIRTUAL_RESTAURANT_PROFILE
        : VIRTUAL_PT_PROFILE;
    setSelectedPresetId(nextPresets[0].id);
    setInquiryInput(nextPresets[0].inquiry);
    void runPreview(nextPresets[0].inquiry, nextProfile, true);
  };

  const handlePresetClick = (preset: (typeof presets)[number]) => {
    setSelectedPresetId(preset.id);
    setInquiryInput(preset.inquiry);
    void runPreview(preset.inquiry, activeProfile, true);
  };

  const handleCustomSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSelectedPresetId("custom");
    void runPreview(inquiryInput, activeProfile, true);
  };

  const handleCopy = async () => {
    if (!fullReplyText) return;
    try {
      await navigator.clipboard.writeText(fullReplyText);
    } catch {
      const ta = document.createElement("textarea");
      ta.value = fullReplyText;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2200);
  };

  return (
    <div className="rounded-3xl border border-white/80 bg-white/85 p-5 shadow-lg ring-1 ring-slate-200/60 backdrop-blur-md dark:border-slate-700/70 dark:bg-slate-800/80 dark:ring-slate-700 sm:p-8">
      {/* 상단 업종 모드 전환 버튼 2종 */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-2xl border border-slate-200 bg-[#FAF9F6] p-1 dark:border-slate-700 dark:bg-slate-900/70">
          <button
            type="button"
            onClick={() => handleSwitchIndustry("pt")}
            className={`rounded-xl px-4 py-2 text-xs font-extrabold transition sm:text-sm ${
              industryMode === "pt"
                ? "bg-[#0F172A] text-white shadow-xs dark:bg-[#10B981]"
                : "text-slate-600 hover:text-[#0F172A] dark:text-slate-300 dark:hover:text-white"
            }`}
          >
            🏋️ PT 스튜디오
          </button>
          <button
            type="button"
            onClick={() => handleSwitchIndustry("restaurant")}
            className={`rounded-xl px-4 py-2 text-xs font-extrabold transition sm:text-sm ${
              industryMode === "restaurant"
                ? "bg-[#0F172A] text-white shadow-xs dark:bg-[#10B981]"
                : "text-slate-600 hover:text-[#0F172A] dark:text-slate-300 dark:hover:text-white"
            }`}
          >
            🍽️ 음식점·주점
          </button>
        </div>
        <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
          업종을 전환하면 가상 매장과 예시 문의가 즉시 바뀝니다
        </span>
      </div>

      {/* 가상 매장 프로필 배지 */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#E5E7EB] bg-[#FAF9F6] px-4 py-3 text-xs font-bold text-[#0F172A] dark:border-slate-700 dark:bg-slate-900/60 dark:text-slate-200 sm:text-sm">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1 rounded-lg bg-[#0F172A] px-2.5 py-1 text-xs font-extrabold text-[#10B981] dark:bg-slate-800">
            <ShieldCheck className="h-3.5 w-3.5" />
            체험 매장
          </span>
          {industryMode === "pt" ? (
            <span>
              현재 체험 매장: <strong>[핏밸런스 PT 스튜디오]</strong> · 체험수업
              3만 원 / 10회 65만 원 / 건물 내 2시간 무료주차 / 당일 취소 불가
            </span>
          ) : (
            <span>
              현재 체험 매장: <strong>[신동 야시장 포차 &amp; 이자카야]</strong>{" "}
              · 영업 17:00~04:00 / 전 메뉴 1~3만 원대 / 신분증 지참 필수 / 외부
              케이크 사전 문의 시 허용 / 8인 이상 단체석 예약 가능
            </span>
          )}
        </div>
      </div>

      {/* 좌측(입력+버튼 3종) / 우측(결과 카드) */}
      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-5">
          <div>
            <div className="mb-2.5 text-sm font-extrabold text-[#0F172A] dark:text-[#F8FAFC]">
              1. 상황별 고객 문의 눌러보기
            </div>
            <div className="space-y-2.5">
              {presets.map((preset) => {
                const active = selectedPresetId === preset.id;
                return (
                  <motion.button
                    key={preset.id}
                    type="button"
                    whileTap={{ scale: 0.98 }}
                    onClick={() => handlePresetClick(preset)}
                    className={`w-full rounded-2xl border p-3.5 text-left transition ${
                      active
                        ? "border-[#0F172A] bg-[#0F172A] text-white shadow-sm dark:border-emerald-500/80 dark:bg-slate-900"
                        : "border-[#E5E7EB] bg-[#FAF9F6] text-[#0F172A] hover:border-slate-300 hover:bg-slate-100/70 dark:border-slate-700 dark:bg-slate-900/50 dark:text-slate-100 dark:hover:bg-slate-900"
                    }`}
                  >
                    <div className="text-xs font-extrabold text-[#10B981]">
                      {preset.badge}
                    </div>
                    <div
                      className={`mt-1 text-sm font-medium leading-snug ${
                        active ? "text-slate-100" : "text-slate-700 dark:text-slate-300"
                      }`}
                    >
                      &ldquo;{preset.inquiry}&rdquo;
                    </div>
                  </motion.button>
                );
              })}
            </div>
          </div>

          <form onSubmit={handleCustomSubmit} className="space-y-2.5 pt-1">
            <label className="block text-sm font-extrabold text-[#0F172A] dark:text-[#F8FAFC]">
              또는 짧은 문의 직접 입력해 보기 (&ldquo;야&rdquo;, &ldquo;미안 늦을 것 같아&rdquo;도 테스트!)
            </label>
            <textarea
              value={inquiryInput}
              onChange={(e) => setInquiryInput(e.target.value)}
              rows={3}
              placeholder="예: 미안 오늘 좀 늦을 것 같아요 / 야 / 내일 8명 예약 가능한가요?"
              className="w-full rounded-2xl border border-[#E5E7EB] bg-white p-3 text-sm leading-relaxed text-slate-900 placeholder:text-slate-400 focus:border-[#0F172A] focus:outline-none dark:border-slate-700 dark:bg-slate-900/80 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-[#10B981]"
            />
            <motion.button
              type="submit"
              whileTap={{ scale: 0.98 }}
              disabled={scanning || !inquiryInput.trim()}
              className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl bg-[#0F172A] px-4 py-2.5 text-sm font-extrabold text-white transition hover:bg-slate-800 disabled:opacity-50 dark:bg-slate-700 dark:hover:bg-slate-600"
            >
              {scanning ? (
                <>
                  <RefreshCw className="h-4 w-4 animate-spin text-[#10B981]" />
                  S 비서 분석 중...
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4 text-[#10B981]" />
                  입력한 문의로 체험하기
                </>
              )}
            </motion.button>
          </form>
        </div>

        {/* 오른쪽 컬럼: 결과 카드 */}
        <div className="flex flex-col justify-between rounded-2xl border border-[#E5E7EB] bg-[#FAF9F6] p-4 dark:border-slate-700 dark:bg-slate-900/60 sm:p-5 lg:col-span-7">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-emerald-200 bg-emerald-50 dark:border-emerald-700/70 dark:bg-emerald-950/70">
                  <MascotS size={22} trackEyes={false} />
                </span>
                <span className="text-sm font-extrabold text-[#0F172A] dark:text-[#F8FAFC]">
                  2. S (Safe) 답변 & 안전 신호등 결과
                </span>
              </div>
              <span className="rounded-full bg-white px-2.5 py-0.5 text-xs font-bold text-slate-600 ring-1 ring-[#E5E7EB] dark:bg-slate-800 dark:text-slate-300 dark:ring-slate-700">
                자동 판별: {detectedStage}
              </span>
            </div>

            {!scanning && trafficLight && (
              <div
                className={`mt-3 rounded-2xl border p-3.5 ${
                  TRAFFIC_BADGE_STYLE[trafficLight.level]
                }`}
              >
                <div className="text-sm font-extrabold sm:text-base">
                  {trafficLight.emoji} {trafficLight.label}
                </div>
                <p className="mt-0.5 text-xs font-medium opacity-90">
                  {trafficLight.description}
                </p>
              </div>
            )}

            <div className="mt-3 min-h-[225px] rounded-2xl border border-[#E5E7EB] bg-white p-4 dark:border-slate-700 dark:bg-slate-800/90">
              {scanning ? (
                <div className="flex h-[195px] flex-col items-center justify-center gap-3 text-center">
                  <MascotS size={64} animateFloat trackEyes={false} floatDistance={6} />
                  <div className="text-sm font-extrabold text-[#0F172A] dark:text-[#F8FAFC]">
                    S 비서가 매장 규정·가격표를 스캔하고 있어요...
                  </div>
                  <div className="h-2 w-56 overflow-hidden rounded-full bg-slate-100">
                    <motion.div
                      initial={{ x: "-100%" }}
                      animate={{ x: "100%" }}
                      transition={{
                        duration: 0.7,
                        repeat: Infinity,
                        ease: "easeInOut",
                      }}
                      className="h-full w-1/2 rounded-full bg-[#10B981]"
                    />
                  </div>
                </div>
              ) : (
                <StreamingReplyText
                  fullText={fullReplyText}
                  streamSeq={streamSeq}
                />
              )}
            </div>

            <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
              <motion.button
                type="button"
                whileHover={{ y: -1 }}
                whileTap={{ scale: 0.97 }}
                disabled={!fullReplyText || scanning}
                onClick={handleCopy}
                className="group relative inline-flex min-h-[50px] flex-1 items-center justify-center gap-2 overflow-hidden rounded-2xl bg-[#10B981] px-5 py-2.5 text-sm font-extrabold text-white shadow-sm transition hover:bg-emerald-600 disabled:opacity-50"
              >
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/30 to-transparent transition-transform duration-700 group-hover:translate-x-full"
                />
                <span className="relative z-10 inline-flex items-center gap-2">
                  {copied ? (
                    <>
                      <CheckCircle2 className="h-4 w-4" />
                      복사 완료! 카톡에 붙여넣기 하세요
                    </>
                  ) : (
                    <>
                      <ClipboardCopy className="h-4 w-4" />
                      답변 복사해보기
                    </>
                  )}
                </span>
              </motion.button>
            </div>
          </div>

          {/* 전환 배너 */}
          <div className="mt-4 flex flex-col items-start justify-between gap-3 rounded-2xl bg-[#0F172A] px-4 py-3.5 text-white sm:flex-row sm:items-center">
            <span className="text-xs font-bold text-slate-200 sm:text-sm">
              방금 보신 것처럼 우리 매장 기준에 딱 맞춰 답변합니다 →
            </span>
            <Link
              href="/workspace?tab=setup"
              className="group relative inline-flex shrink-0 items-center gap-1 overflow-hidden rounded-xl bg-[#10B981] px-3.5 py-2 text-xs font-extrabold text-white transition hover:bg-emerald-600"
            >
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/30 to-transparent transition-transform duration-700 group-hover:translate-x-full"
              />
              <span className="relative z-10 inline-flex items-center gap-1">
                1분 만에 우리 매장 등록하기
                <ArrowRight className="h-3.5 w-3.5" />
              </span>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

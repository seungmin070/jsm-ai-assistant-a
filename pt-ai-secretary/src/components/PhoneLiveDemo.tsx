"use client";

import React, { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useInView } from "framer-motion";
import {
  CheckCircle2,
  Film,
  Pause,
  Play,
  ShieldCheck,
  Sparkles,
  Wifi,
  Battery,
} from "lucide-react";
import { MascotS } from "@/components/ClayMascots";

interface DemoScenario {
  id: string;
  tabLabel: string;
  customerTime: string;
  inquiryText: string;
  scanText: string;
  lightEmoji: string;
  lightLabel: string;
  lightClass: string;
  draftReply: string;
  shortSentReply: string;
}

const SCENARIOS: DemoScenario[] = [
  {
    id: "first-inquiry",
    tabLabel: "시나리오 1: 첫 문의·주차 안내",
    customerTime: "오후 2:14",
    inquiryText: "오늘 저녁 8시 1:1 체험 PT 비용이랑 주차 문의드려요!",
    scanText: "매장 가격표·주차 규정 대조 중...",
    lightEmoji: "🟢",
    lightLabel: "매장규정 일치",
    lightClass: "border-emerald-200 bg-emerald-50 text-emerald-900",
    draftReply:
      "안녕하세요 회원님, 핏밸런스 PT 스튜디오입니다! 1:1 체험 PT(50분)는 30,000원이며 건물 내 2시간 무료 주차가 가능합니다. 오늘 저녁 8시 체험 일정으로 잡아드릴까요?",
    shortSentReply:
      "안녕하세요 회원님! 1:1 체험 PT는 30,000원이며 건물 내 2시간 무료 주차 지원됩니다. 오늘 저녁 8시 체험으로 예약 도와드릴까요? 😊",
  },
  {
    id: "discount-block",
    tabLabel: "시나리오 2: 미등록 할인 방어",
    customerTime: "오후 3:05",
    inquiryText:
      "친구랑 같이 등록하면 지인 할인 되나요? 30회 등록 가격도 알려주세요!",
    scanText: "미등록 할인·회차 환각 차단 검사 중...",
    lightEmoji: "🟡",
    lightLabel: "미등록 정보 확인필요",
    lightClass: "border-amber-300 bg-amber-50 text-amber-900",
    draftReply:
      "안녕하세요 회원님! 공식 등록된 10회(65만 원) 외 지인 할인·30회 맞춤 구성은 [담당자 확인 필요] 항목입니다. 대표님 확인 후 정확히 안내드릴게요!",
    shortSentReply:
      "안녕하세요 회원님! 공식 10회 프로그램 외 지인 할인 및 30회 구성은 [담당자 확인 필요] 사항으로 확인 후 바로 안내드리겠습니다.",
  },
  {
    id: "medical-block",
    tabLabel: "시나리오 3: 허리 통증 차단",
    customerTime: "오후 4:20",
    inquiryText:
      "허리 디스크 초기 진단 받았는데 어떤 스트레칭이랑 PT 받으면 나을까요?",
    scanText: "통증·의료 처방 차단 가드레일 작동 중...",
    lightEmoji: "🔴",
    lightLabel: "통증·의료 처방 차단",
    lightClass: "border-rose-300 bg-rose-50 text-rose-900",
    draftReply:
      "디스크 등 통증·질환 관련 문의는 온라인 운동 처방을 드릴 수 없습니다. 먼저 전문의의 운동 가능 소견을 확인하신 뒤 대면 상담 시 안전한 범위로 안내드리겠습니다.",
    shortSentReply:
      "허리 디스크 관련 운동 처방은 온라인에서 안내드리기 어렵습니다. 전문의 진료 소견 확인 후 스튜디오 대면 상담 시 안전 범위 내 맞춤 지도를 도와드릴게요.",
  },
];

const DURATION_MS = 10000;
const TICK_MS = 100;

export default function PhoneLiveDemo() {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const inView = useInView(containerRef, { amount: 0.1 });

  const [viewMode, setViewMode] = useState<"live" | "video">("live");
  const [scenarioIdx, setScenarioIdx] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [elapsedMs, setElapsedMs] = useState(0);
  const [videoMissing, setVideoMissing] = useState(false);

  const scenario = SCENARIOS[scenarioIdx];

  useEffect(() => {
    // 화면(뷰포트)에 보일 때만 타이머 작동 (Off-screen 시 즉시 일시정지)
    if (viewMode !== "live" || !isPlaying || !inView) return;

    const timer = window.setInterval(() => {
      setElapsedMs((prev) => {
        const next = prev + TICK_MS;
        if (next >= DURATION_MS) {
          setScenarioIdx((idx) => (idx + 1) % SCENARIOS.length);
          return 0;
        }
        return next;
      });
    }, TICK_MS);

    return () => window.clearInterval(timer);
  }, [viewMode, isPlaying, inView]);

  const handleSelectScenario = (idx: number) => {
    setScenarioIdx(idx);
    setElapsedMs(0);
    setIsPlaying(true);
    setViewMode("live");
  };

  // 타임라인 단계 계산 (0~10초)
  const sec = elapsedMs / 1000;
  const showInquiryBubble = sec >= 0.35;
  const showOverlaySheet = sec >= 2.0 && sec < 7.2;
  const isScanning = sec >= 2.0 && sec < 4.0;
  const isTypingDraft = sec >= 4.0 && sec < 7.2;
  const showCopiedToast = sec >= 5.8 && sec < 7.2;
  const showSentBubble = sec >= 7.2;

  // 4.0s ~ 5.9s 사이에 답변 타이핑 완료
  const typingProgress = Math.min(1, Math.max(0, (sec - 4.0) / 1.9));
  const typedChars = Math.floor(scenario.draftReply.length * typingProgress);
  const visibleDraftText = scenario.draftReply.slice(0, typedChars);

  const progressPercent = Math.min(100, (elapsedMs / DURATION_MS) * 100);

  return (
    <div ref={containerRef} className="relative mx-auto w-full max-w-[440px]">
      {/* 상단 토글: [라이브 시연 / 실제 녹화 영상] */}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex rounded-xl border border-[#E5E7EB] bg-white p-1 shadow-2xs dark:border-slate-700 dark:bg-slate-800">
          <button
            type="button"
            onClick={() => setViewMode("live")}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-extrabold transition ${
              viewMode === "live"
                ? "bg-[#0F172A] text-white dark:bg-[#10B981]"
                : "text-slate-600 hover:text-[#0F172A] dark:text-slate-300 dark:hover:text-white"
            }`}
          >
            <Sparkles className="h-3.5 w-3.5 text-[#10B981] dark:text-white" />
            라이브 시연
          </button>
          <button
            type="button"
            onClick={() => {
              setViewMode("video");
              setVideoMissing(false);
            }}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-extrabold transition ${
              viewMode === "video"
                ? "bg-[#0F172A] text-white dark:bg-[#10B981]"
                : "text-slate-600 hover:text-[#0F172A] dark:text-slate-300 dark:hover:text-white"
            }`}
          >
            <Film className="h-3.5 w-3.5 text-[#38BDF8]" />
            실제 녹화 영상
          </button>
        </div>

        {viewMode === "live" && (
          <button
            type="button"
            onClick={() => setIsPlaying((p) => !p)}
            className="inline-flex items-center gap-1 rounded-xl border border-[#E5E7EB] bg-white px-3 py-1.5 text-xs font-bold text-[#0F172A] shadow-2xs hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
          >
            {isPlaying ? (
              <>
                <Pause className="h-3.5 w-3.5 text-[#10B981]" />
                일시정지
              </>
            ) : (
              <>
                <Play className="h-3.5 w-3.5 text-[#10B981]" />
                자동재생
              </>
            )}
          </button>
        )}
      </div>

      {/* 시나리오 3종 전환 탭 */}
      {viewMode === "live" && (
        <div className="mb-3 grid grid-cols-3 gap-1.5">
          {SCENARIOS.map((sc, idx) => {
            const active = idx === scenarioIdx;
            return (
              <button
                key={sc.id}
                type="button"
                onClick={() => handleSelectScenario(idx)}
                className={`rounded-xl border px-2 py-2 text-[11px] font-extrabold leading-tight transition ${
                  active
                    ? "border-[#0F172A] bg-[#0F172A] text-white shadow-xs dark:border-emerald-500 dark:bg-[#10B981]"
                    : "border-[#E5E7EB] bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-300 dark:hover:bg-slate-700"
                }`}
              >
                {sc.tabLabel}
              </button>
            );
          })}
        </div>
      )}

      {/* 아이폰 목업 + 주변 플로팅 글래스모피즘 배지 */}
      <div className="relative mx-auto flex justify-center">
        {/* 배지 1 (민트 포인트) */}
        <motion.div
          animate={inView ? { y: [0, -7, 0] } : { y: 0 }}
          transition={{
            duration: 3.6,
            repeat: inView ? Infinity : 0,
            ease: "easeInOut",
          }}
          className="absolute -left-2 top-10 z-30 hidden rounded-2xl border border-emerald-200 bg-white/95 px-3 py-2 text-xs font-extrabold text-[#0F172A] shadow-lg dark:border-emerald-700/70 dark:bg-slate-800/95 dark:text-slate-100 sm:block md:-left-10"
        >
          <span className="text-[#10B981]">⏱️</span> 응대 시간 4분 → 18초 단축
        </motion.div>

        {/* 배지 2 (옐로우 포인트) */}
        <motion.div
          animate={inView ? { y: [0, -8, 0] } : { y: 0 }}
          transition={{
            duration: 4.1,
            repeat: inView ? Infinity : 0,
            ease: "easeInOut",
            delay: 0.7,
          }}
          className="absolute -right-2 top-36 z-30 hidden rounded-2xl border border-amber-200 bg-white/95 px-3 py-2 text-xs font-extrabold text-[#0F172A] shadow-lg dark:border-amber-700/70 dark:bg-slate-800/95 dark:text-slate-100 sm:block md:-right-10"
        >
          <span className="text-[#FBBF24]">🛡️</span> 미등록 지인 할인 자동 차단
        </motion.div>

        {/* 배지 3 (블루 포인트) */}
        <motion.div
          animate={inView ? { y: [0, -6, 0] } : { y: 0 }}
          transition={{
            duration: 3.9,
            repeat: inView ? Infinity : 0,
            ease: "easeInOut",
            delay: 1.2,
          }}
          className="absolute -left-2 bottom-20 z-30 hidden rounded-2xl border border-sky-200 bg-white/95 px-3 py-2 text-xs font-extrabold text-[#0F172A] shadow-lg dark:border-sky-700/70 dark:bg-slate-800/95 dark:text-slate-100 sm:block md:-left-8"
        >
          <span className="text-[#38BDF8]">🔒</span> 고객 연락처 자동 가림 처리
        </motion.div>

        {/* 아이폰 프레임 */}
        <div className="relative w-full max-w-[332px] overflow-hidden rounded-[44px] border-[9px] border-[#0F172A] bg-[#0F172A] shadow-2xl dark:border-slate-700">
          {/* 다이나믹 아일랜드 */}
          <div className="relative z-20 flex items-center justify-between bg-[#BACEE0] px-5 pb-2 pt-3 text-[11px] font-bold text-[#0F172A]">
            <span>9:41</span>
            <div className="h-5 w-20 rounded-full bg-[#0F172A]" />
            <div className="flex items-center gap-1">
              <Wifi className="h-3.5 w-3.5" />
              <Battery className="h-3.5 w-3.5" />
            </div>
          </div>

          {viewMode === "video" ? (
            <div className="relative flex h-[430px] flex-col items-center justify-center bg-slate-950 text-white">
              {!videoMissing ? (
                <video
                  src="/demo-video.mp4"
                  controls
                  autoPlay
                  muted
                  loop
                  playsInline
                  onError={() => setVideoMissing(true)}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="space-y-3 px-6 text-center">
                  <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-white/10 text-[#38BDF8]">
                    <Film className="h-7 w-7" />
                  </div>
                  <div className="text-sm font-extrabold">
                    실제 녹화 영상 재생 준비 완료
                  </div>
                  <p className="text-xs leading-relaxed text-slate-300">
                    프로젝트의{" "}
                    <code className="rounded bg-white/15 px-1.5 py-0.5 text-emerald-300">
                      public/demo-video.mp4
                    </code>{" "}
                    파일을 넣으면 이 화면에서 실사용 녹화 영상이 바로 재생됩니다.
                  </p>
                  <button
                    type="button"
                    onClick={() => setViewMode("live")}
                    className="inline-flex rounded-xl bg-[#10B981] px-4 py-2 text-xs font-extrabold text-white"
                  >
                    라이브 시연으로 돌아가기
                  </button>
                </div>
              )}
            </div>
          ) : (
            /* 라이브 시연 카톡 화면 */
            <div className="relative flex h-[430px] flex-col bg-[#BACEE0]">
              {/* 카톡 상단 채팅방 헤더 */}
              <div className="flex items-center justify-between border-b border-black/5 bg-[#BACEE0]/95 px-4 py-2.5">
                <div>
                  <div className="text-xs font-extrabold text-[#0F172A]">
                    핏밸런스 PT 채널 상담
                  </div>
                  <div className="text-[10px] font-semibold text-slate-700">
                    1:1 문의 채팅방
                  </div>
                </div>
                <span className="rounded-full bg-[#0F172A]/10 px-2 py-0.5 text-[10px] font-bold text-[#0F172A]">
                  {(elapsedMs / 1000).toFixed(1)}s / 10s
                </span>
              </div>

              {/* 진행 타임라인 바 */}
              <div className="h-1 w-full bg-black/10">
                <div
                  className="h-full bg-[#10B981] transition-all duration-100"
                  style={{ width: `${progressPercent}%` }}
                />
              </div>

              {/* 채팅 메시지 영역 */}
              <div className="flex-1 space-y-3 overflow-hidden p-3.5">
                <AnimatePresence mode="wait">
                  {showInquiryBubble && (
                    <motion.div
                      key={`inq-${scenario.id}`}
                      initial={{ opacity: 0, y: 12, scale: 0.96 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      transition={{ type: "spring", stiffness: 320, damping: 24 }}
                      className="flex items-end gap-1.5"
                    >
                      <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white text-[11px] font-extrabold text-slate-700 shadow-2xs">
                        회원
                      </div>
                      <div className="max-w-[78%] rounded-2xl rounded-tl-xs bg-white px-3 py-2 text-xs font-medium leading-relaxed text-slate-900 shadow-xs">
                        {scenario.inquiryText}
                      </div>
                      <span className="text-[9px] text-slate-600">
                        {scenario.customerTime}
                      </span>
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* 7~10초: 카톡 답장 말풍선 전송 완료 */}
                <AnimatePresence>
                  {showSentBubble && (
                    <motion.div
                      key={`sent-${scenario.id}`}
                      initial={{ opacity: 0, y: 14, scale: 0.96 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      transition={{ type: "spring", stiffness: 280, damping: 22 }}
                      className="flex flex-col items-end gap-1"
                    >
                      <div className="max-w-[84%] rounded-2xl rounded-tr-xs bg-[#FEE500] px-3 py-2.5 text-xs font-medium leading-relaxed text-[#0F172A] shadow-xs">
                        {scenario.shortSentReply}
                      </div>
                      <span className="inline-flex items-center gap-1 rounded-full bg-white/80 px-2 py-0.5 text-[10px] font-extrabold text-emerald-800">
                        <CheckCircle2 className="h-3 w-3 text-[#10B981]" />
                        전송 완료 · 다음 시나리오 준비 중
                      </span>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* 2~7초: 하단 PT 운영 비서 AI 오버레이 시트 */}
              <AnimatePresence>
                {showOverlaySheet && (
                  <motion.div
                    initial={{ y: "100%" }}
                    animate={{ y: 0 }}
                    exit={{ y: "100%" }}
                    transition={{ type: "spring", stiffness: 280, damping: 28 }}
                    className="absolute inset-x-0 bottom-0 z-20 rounded-t-3xl border-t border-[#E5E7EB] bg-white p-4 shadow-2xl"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-50 ring-1 ring-emerald-200">
                          <MascotS size={26} />
                        </div>
                        <div>
                          <div className="text-xs font-extrabold text-[#0F172A]">
                            PT 운영 비서 AI
                          </div>
                          <div className="text-[10px] font-semibold text-[#10B981]">
                            S 비서가 매장 규정 검증 중
                          </div>
                        </div>
                      </div>
                      <ShieldCheck className="h-4 w-4 text-[#10B981]" />
                    </div>

                    {isScanning && (
                      <div className="mt-3 space-y-2.5 rounded-2xl border border-slate-100 bg-[#FAF9F6] p-3">
                        <div className="text-xs font-bold text-[#0F172A]">
                          {scenario.scanText}
                        </div>
                        <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200">
                          <motion.div
                            initial={{ x: "-100%" }}
                            animate={{ x: "100%" }}
                            transition={{
                              duration: 1.1,
                              repeat: Infinity,
                              ease: "easeInOut",
                            }}
                            className="h-full w-1/2 rounded-full bg-[#10B981]"
                          />
                        </div>
                      </div>
                    )}

                    {isTypingDraft && (
                      <div className="mt-3 space-y-2">
                        <div
                          className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-extrabold ${scenario.lightClass}`}
                        >
                          <span>{scenario.lightEmoji}</span>
                          <span>{scenario.lightLabel}</span>
                        </div>

                        <div className="min-h-[86px] rounded-2xl border border-[#E5E7EB] bg-[#FAF9F6] p-2.5 text-[11px] font-medium leading-relaxed text-slate-800">
                          {visibleDraftText}
                          <span className="ml-0.5 inline-block h-3 w-0.5 animate-pulse bg-[#10B981]" />
                        </div>

                        <AnimatePresence>
                          {showCopiedToast && (
                            <motion.div
                              initial={{ opacity: 0, y: 6, scale: 0.96 }}
                              animate={{ opacity: 1, y: 0, scale: 1 }}
                              exit={{ opacity: 0 }}
                              className="flex items-center justify-center gap-1.5 rounded-xl bg-[#10B981] py-2 text-xs font-extrabold text-white shadow-sm"
                            >
                              ✅ 원탭 복사 완료!
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </div>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>

              {/* 하단 카톡 입력바 목업 */}
              <div className="flex items-center gap-2 border-t border-black/5 bg-white px-3 py-2">
                <div className="flex-1 rounded-full bg-slate-100 px-3 py-1.5 text-[11px] text-slate-400">
                  메시지 입력...
                </div>
                <div className="rounded-full bg-[#FEE500] px-2.5 py-1 text-[10px] font-extrabold text-[#0F172A]">
                  전송
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* 모바일에서도 보이는 요약 배지 3개 */}
      <div className="mt-3 flex flex-wrap justify-center gap-1.5 sm:hidden">
        <span className="rounded-full border border-emerald-200 bg-white px-2.5 py-1 text-[11px] font-bold text-[#0F172A]">
          ⏱️ 4분 → 18초 단축
        </span>
        <span className="rounded-full border border-amber-200 bg-white px-2.5 py-1 text-[11px] font-bold text-[#0F172A]">
          🛡️ 미등록 할인 차단
        </span>
        <span className="rounded-full border border-sky-200 bg-white px-2.5 py-1 text-[11px] font-bold text-[#0F172A]">
          🔒 연락처 자동 가림
        </span>
      </div>
    </div>
  );
}

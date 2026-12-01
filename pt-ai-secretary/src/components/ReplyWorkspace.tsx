"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ClipboardPaste,
  Lock,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Timer,
  Zap,
} from "lucide-react";
import { maskPII } from "@/lib/piiMasker";
import {
  inferConsultationStage,
  inspectInquiryGuardrails,
  type GuardrailInspection,
  type TrafficLightBadge,
} from "@/lib/guardrails";
import {
  calculateEditRatePercent,
  CONSULTATION_STAGES,
  DEFAULT_BASELINE_MANUAL_SECONDS,
  TONE_LABELS,
  type ConsultationStage,
  type IndustryMode,
  type InquiryChannel,
  type QaLogEntry,
  type QueueItem,
  type StoreProfile,
  type TonePreset,
} from "@/lib/storeStorage";

interface ReplyWorkspaceProps {
  industryMode: IndustryMode;
  storeProfile: StoreProfile;
  activeQueueItem: QueueItem | null;
  onClearActiveQueueItem: () => void;
  onCompleteQueueItem: (queueId: string) => void;
  onRecordQaLog: (entry: QaLogEntry) => void;
  onOneTapCopySaved: () => void;
  onOpenQueue: () => void;
  pendingQueueCount: number;
}

const CHANNELS: InquiryChannel[] = [
  "카카오톡",
  "네이버 톡톡",
  "인스타 DM",
  "문자/전화",
];

const TONE_PRESETS: TonePreset[] = [
  "warm_pro",
  "concise_polite",
  "energetic",
];

const PT_SAMPLE_INQUIRIES: Array<{
  id: string;
  label: string;
  channel: InquiryChannel;
  text: string;
  memo: string;
}> = [
  {
    id: "price_trial",
    label: "가격/체험문의 (개인정보 포함)",
    channel: "카카오톡",
    text: "안녕하세요 저는 박민수입니다. 연락처 010-9876-5432에요. 직장인인데 평일 저녁 8시에 1:1 체험 PT 받아보고 싶습니다. 비용이랑 주차 지원 되나요?",
    memo: "목요일 20시, 금요일 19시 체험 가능",
  },
  {
    id: "wegovy",
    label: "위고비 근손실 문의",
    channel: "네이버 톡톡",
    text: "요즘 위고비 맞고 있는데 근손실이 걱정돼서 PT 받으려 합니다. 주 몇 회가 좋고 단백질 식단은 어떻게 처방해 주시나요? 10회 가격도 궁금합니다.",
    memo: "",
  },
  {
    id: "discount",
    label: "미등록 지인할인 문의",
    channel: "카카오톡",
    text: "어제 체험 잘 받았습니다! 친구 소개로 왔는데 지인할인이나 2인 동반 할인 적용되나요? 30회 등록 시 얼마인지 알려주세요.",
    memo: "",
  },
  {
    id: "back_pain",
    label: "허리통증 운동처방 문의",
    channel: "인스타 DM",
    text: "허리 디스크랑 좌골신경통이 있는데 어떤 스트레칭이랑 운동을 해야 낫나요? 재활 운동 처방 부탁드립니다.",
    memo: "",
  },
];

const RESTAURANT_SAMPLE_INQUIRIES: Array<{
  id: string;
  label: string;
  channel: InquiryChannel;
  text: string;
  memo: string;
}> = [
  {
    id: "rest_id",
    label: "미성년자 동반 출입 및 신분증 문의",
    channel: "네이버 톡톡",
    text: "안녕하세요! 오늘 밤 친구들이랑 가려는데 일행 중 한 명이 미성년자(고3)이고 신분증 안 챙긴 친구도 있는데 출입 가능한가요?",
    memo: "",
  },
  {
    id: "rest_cake",
    label: "외부 케이크 반입 및 생일 이벤트 문의",
    channel: "인스타 DM",
    text: "이번 주 금요일 친구 생일이라서 작은 케이크 사가려고 하는데 외부 케이크 반입 가능한가요? 다른 음료도 가져가도 되나요?",
    memo: "",
  },
  {
    id: "rest_group",
    label: "새벽 2시 8명 단체석 예약 문의",
    channel: "카카오톡",
    text: "오늘 새벽 2시쯤 8명 단체로 방문하려는데 자리 예약 될까요? 안주 가격대도 1~3만 원대 맞나요?",
    memo: "새벽 2시 8인 단체석 홀 중앙 좌석 가능",
  },
];

const TRAFFIC_LIGHT_STYLES: Record<TrafficLightBadge["level"], string> = {
  green:
    "border-emerald-200 bg-emerald-50 text-emerald-900 dark:border-emerald-700/70 dark:bg-emerald-950/70 dark:text-emerald-200",
  yellow:
    "border-amber-300 bg-amber-50 text-amber-900 dark:border-amber-700/70 dark:bg-amber-950/70 dark:text-amber-200",
  red: "border-rose-300 bg-rose-50 text-rose-900 dark:border-rose-700/70 dark:bg-rose-950/70 dark:text-rose-200",
};

export default function ReplyWorkspace({
  industryMode,
  storeProfile,
  activeQueueItem,
  onClearActiveQueueItem,
  onCompleteQueueItem,
  onRecordQaLog,
  onOneTapCopySaved,
  onOpenQueue,
  pendingQueueCount,
}: ReplyWorkspaceProps) {
  const [stageOverride, setStageOverride] = useState<
    ConsultationStage | "auto"
  >("auto");
  const [channel, setChannel] = useState<InquiryChannel>("카카오톡");
  const [tonePreset, setTonePreset] = useState<TonePreset>(
    storeProfile.tonePreset
  );
  const [rawInquiry, setRawInquiry] = useState("");
  const [trainerMemo, setTrainerMemo] = useState("");
  const [showAdvancedOptions, setShowAdvancedOptions] = useState(false);

  const [sampleMenuOpen, setSampleMenuOpen] = useState(false);
  const [pasteFeedback, setPasteFeedback] = useState<string | null>(null);
  const [generating, setGenerating] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [replyMode, setReplyMode] = useState<"full" | "short">("full");
  const [originalFullDraft, setOriginalFullDraft] = useState("");
  const [originalShortDraft, setOriginalShortDraft] = useState("");
  const [editedReply, setEditedReply] = useState("");
  const [detectedStage, setDetectedStage] =
    useState<ConsultationStage>("첫 문의");
  const [checkPoints, setCheckPoints] = useState<string[]>([]);
  const [auditWarnings, setAuditWarnings] = useState<string[]>([]);
  const [trafficLight, setTrafficLight] = useState<TrafficLightBadge | null>(
    null
  );
  const [secondarySignals, setSecondarySignals] = useState<TrafficLightBadge[]>(
    []
  );
  const [usedLiveApi, setUsedLiveApi] = useState(false);

  const [copiedBanner, setCopiedBanner] = useState<{
    editRate: number;
    savedSeconds: number;
  } | null>(null);

  const startTimeRef = useRef<number | null>(null);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const replySectionRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    setTonePreset(storeProfile.tonePreset);
  }, [storeProfile.tonePreset]);

  useEffect(() => {
    if (!activeQueueItem) return;
    setChannel(activeQueueItem.channel);
    setStageOverride(activeQueueItem.stage ?? "auto");
    setRawInquiry(activeQueueItem.rawInquiry);
    setTrainerMemo("");
    setOriginalFullDraft("");
    setOriginalShortDraft("");
    setEditedReply("");
    setTrafficLight(null);
    setSecondarySignals([]);
    setCheckPoints([]);
    setAuditWarnings([]);
    setCopiedBanner(null);
    startTimeRef.current = Date.now();
    setElapsedSeconds(1);
  }, [activeQueueItem]);

  useEffect(() => {
    if (!rawInquiry.trim()) {
      startTimeRef.current = null;
      setElapsedSeconds(0);
      return;
    }
    if (!startTimeRef.current) {
      startTimeRef.current = Date.now();
    }
    const timer = window.setInterval(() => {
      if (startTimeRef.current) {
        setElapsedSeconds(
          Math.max(1, Math.round((Date.now() - startTimeRef.current) / 1000))
        );
      }
    }, 1000);
    return () => window.clearInterval(timer);
  }, [rawInquiry]);

  const piiResult = useMemo(() => maskPII(rawInquiry), [rawInquiry]);
  const liveInspection: GuardrailInspection = useMemo(
    () => inspectInquiryGuardrails(piiResult.maskedText, storeProfile),
    [piiResult.maskedText, storeProfile]
  );

  const baselineDraft =
    replyMode === "full" ? originalFullDraft : originalShortDraft;

  const liveEditRate = useMemo(() => {
    if (!baselineDraft) return 0;
    return calculateEditRatePercent(baselineDraft, editedReply);
  }, [baselineDraft, editedReply]);

  const handleClipboardPaste = async () => {
    setPasteFeedback(null);
    try {
      const clipText = await navigator.clipboard.readText();
      if (!clipText.trim()) {
        setPasteFeedback(
          "클립보드가 비어 있습니다. 카톡 문의를 복사한 뒤 눌러주세요."
        );
        return;
      }
      setRawInquiry(clipText);
      setCopiedBanner(null);
      startTimeRef.current = Date.now();
      setElapsedSeconds(1);
      setPasteFeedback("클립보드에서 문의를 붙여넣었습니다.");
    } catch {
      setPasteFeedback(
        "브라우저 클립보드 권한이 제한되어 아래 입력창을 길게 눌러 붙여넣어 주세요."
      );
    }
  };

  const handleMaskInPlace = () => {
    if (piiResult.totalCount === 0) return;
    setRawInquiry(piiResult.maskedText);
  };

  const sampleInquiries =
    industryMode === "restaurant"
      ? RESTAURANT_SAMPLE_INQUIRIES
      : PT_SAMPLE_INQUIRIES;

  const handleSelectSample = (sample: (typeof sampleInquiries)[number]) => {
    onClearActiveQueueItem();
    setStageOverride("auto");
    setChannel(sample.channel);
    setRawInquiry(sample.text);
    setTrainerMemo(sample.memo);
    setOriginalFullDraft("");
    setOriginalShortDraft("");
    setEditedReply("");
    setTrafficLight(null);
    setSecondarySignals([]);
    setCopiedBanner(null);
    setPasteFeedback(null);
    setSampleMenuOpen(false);
    startTimeRef.current = Date.now();
    setElapsedSeconds(1);
  };

  const handleGenerate = async () => {
    if (!rawInquiry.trim()) {
      setErrorMsg("고객 문의 내용을 먼저 붙여넣거나 예시 문의를 선택해 주세요.");
      return;
    }
    setGenerating(true);
    setErrorMsg(null);
    setCopiedBanner(null);

    const resolvedStage =
      stageOverride === "auto"
        ? inferConsultationStage(piiResult.maskedText, industryMode)
        : stageOverride;

    try {
      const res = await fetch("/api/generate-reply", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "generate_reply",
          inquiry: piiResult.maskedText,
          channel,
          stage: stageOverride,
          tonePreset,
          trainerMemo,
          storeProfile,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "답변 생성에 실패했습니다.");
      }

      setOriginalFullDraft(data.reply || "");
      setOriginalShortDraft(data.shortReply || data.reply || "");
      setReplyMode("full");
      setEditedReply(data.reply || "");
      setDetectedStage(data.detectedStage ?? resolvedStage);
      setTrafficLight(data.trafficLight ?? null);
      setSecondarySignals(
        Array.isArray(data.secondarySignals) ? data.secondarySignals : []
      );
      setCheckPoints(Array.isArray(data.checkPoints) ? data.checkPoints : []);
      setAuditWarnings(
        Array.isArray(data.auditWarnings) ? data.auditWarnings : []
      );
      setUsedLiveApi(Boolean(data.usedLiveApi));

      setTimeout(() => {
        replySectionRef.current?.scrollIntoView({
          behavior: "smooth",
          block: "start",
        });
      }, 100);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "답변 생성 중 오류가 발생했습니다."
      );
    } finally {
      setGenerating(false);
    }
  };

  const handleSwitchMode = (nextMode: "full" | "short") => {
    setReplyMode(nextMode);
    setEditedReply(nextMode === "full" ? originalFullDraft : originalShortDraft);
  };

  const handleCopyAndComplete = async () => {
    if (!editedReply.trim()) return;

    try {
      await navigator.clipboard.writeText(editedReply);
    } catch {
      const textarea = document.createElement("textarea");
      textarea.value = editedReply;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand("copy");
      document.body.removeChild(textarea);
    }

    const actualSeconds = Math.max(
      8,
      startTimeRef.current
        ? Math.round((Date.now() - startTimeRef.current) / 1000)
        : elapsedSeconds || 20
    );
    const savedSeconds = Math.max(
      0,
      DEFAULT_BASELINE_MANUAL_SECONDS - actualSeconds
    );
    const editRate = calculateEditRatePercent(baselineDraft, editedReply);

    const logEntry: QaLogEntry = {
      id: `qa-${Date.now()}`,
      createdAt: new Date().toISOString(),
      channel,
      stage: detectedStage,
      inquiryPreview: piiResult.maskedText.slice(0, 120),
      aiDraft: baselineDraft,
      finalReply: editedReply,
      editRatePercent: editRate,
      baselineSeconds: DEFAULT_BASELINE_MANUAL_SECONDS,
      actualSeconds,
      timeSavedSeconds: savedSeconds,
      guardrailFlags: liveInspection.flags,
      trafficLight: trafficLight?.level,
      piiMaskedCount: piiResult.totalCount,
      usedLiveApi,
    };

    onRecordQaLog(logEntry);
    onOneTapCopySaved();
    if (activeQueueItem) {
      onCompleteQueueItem(activeQueueItem.id);
      onClearActiveQueueItem();
    }

    setCopiedBanner({ editRate, savedSeconds });
  };

  const hasGeneratedReply = Boolean(originalFullDraft || editedReply);

  return (
    <div className={`space-y-4 ${hasGeneratedReply ? "pb-24" : ""}`}>
      {/* 부재중 대기열 연결/알림 */}
      {activeQueueItem ? (
        <div className="flex items-center justify-between gap-2 rounded-2xl border border-amber-200/80 bg-amber-50/85 px-4 py-3 text-sm font-semibold text-amber-950 shadow-sm backdrop-blur-md dark:border-amber-700/70 dark:bg-amber-950/60 dark:text-amber-200">
          <div className="flex items-center gap-2">
            <Zap className="h-4 w-4 shrink-0 text-[#F59E0B]" />
            <span>대기열 [{activeQueueItem.customerLabel}] 응대 중</span>
          </div>
          <button
            type="button"
            onClick={onClearActiveQueueItem}
            className="text-sm font-bold text-amber-700 underline underline-offset-2 dark:text-amber-300"
          >
            해제
          </button>
        </div>
      ) : (
        pendingQueueCount > 0 && (
          <button
            type="button"
            onClick={onOpenQueue}
            className="flex min-h-[48px] w-full items-center justify-between rounded-2xl border border-white/80 bg-white/85 px-4 py-2.5 text-left text-sm shadow-sm ring-1 ring-amber-200/70 backdrop-blur-md transition hover:bg-white dark:border-slate-700/70 dark:bg-slate-800/80 dark:ring-amber-700/50 dark:hover:bg-slate-800"
          >
            <span className="font-semibold text-slate-800 dark:text-slate-200">
              수업 중 쌓인 부재중 문의{" "}
              <strong className="text-amber-600 dark:text-amber-400">
                {pendingQueueCount}건
              </strong>
            </span>
            <span className="font-bold text-[#0F172A] dark:text-slate-100">
              대기열 열기 →
            </span>
          </button>
        )
      )}

      {/* 핵심 2단계 동선: ① 고객 문의 붙여넣기 -> ② 답변 초안 생성 */}
      <section className="rounded-2xl border border-white/80 bg-white/85 p-4 shadow-sm ring-1 ring-slate-200/50 backdrop-blur-md dark:border-slate-700/70 dark:bg-slate-800/80 dark:ring-slate-700/60">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-[#10B981] text-xs font-extrabold text-white shadow-2xs">
              1
            </span>
            <h2 className="text-base font-extrabold text-[#0F172A] dark:text-[#F8FAFC]">
              고객 문의 붙여넣기
            </h2>
          </div>

          <div className="relative flex items-center gap-1.5">
            <button
              type="button"
              onClick={handleClipboardPaste}
              className="inline-flex min-h-[38px] items-center gap-1 rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-1.5 text-xs font-bold text-[#0F172A] transition hover:bg-slate-100 dark:border-slate-600 dark:bg-slate-700 dark:text-slate-100 dark:hover:bg-slate-600"
            >
              <ClipboardPaste className="h-3.5 w-3.5 text-[#10B981]" />
              📋 붙여넣기
            </button>

            <div className="relative">
              <button
                type="button"
                onClick={() => setSampleMenuOpen((v) => !v)}
                className="inline-flex min-h-[38px] items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 transition hover:bg-slate-50 dark:border-slate-600 dark:bg-slate-700 dark:text-slate-100 dark:hover:bg-slate-600"
              >
                예시 문의 넣기
                <ChevronDown className="h-3.5 w-3.5" />
              </button>

              {sampleMenuOpen && (
                <div className="absolute right-0 z-20 mt-1.5 w-60 overflow-hidden rounded-2xl border border-slate-200 bg-white py-1 shadow-xl dark:border-slate-700 dark:bg-slate-800">
                  {sampleInquiries.map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => handleSelectSample(s)}
                      className="block w-full px-3.5 py-2.5 text-left text-xs font-bold text-slate-700 transition hover:bg-emerald-50 hover:text-[#0F172A] dark:text-slate-200 dark:hover:bg-slate-700 dark:hover:text-white"
                    >
                      {s.label}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        {pasteFeedback && (
          <p className="mt-2 text-xs font-medium text-slate-600 dark:text-slate-300">
            {pasteFeedback}
          </p>
        )}

        <textarea
          value={rawInquiry}
          onChange={(e) => setRawInquiry(e.target.value)}
          rows={5}
          placeholder="카카오톡·네이버 톡톡에서 받은 고객 문의를 그대로 붙여넣으세요. 상담 단계는 AI가 자동으로 파악합니다."
          className="mt-3 w-full rounded-2xl border border-slate-300 bg-[#F8FAFC] p-4 text-base leading-relaxed text-slate-900 placeholder:text-slate-400 focus:border-[#0F172A] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0F172A]/10 dark:border-slate-600 dark:bg-slate-900/75 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-[#10B981] dark:focus:bg-slate-900"
        />

        {rawInquiry.trim() && (
          <div className="mt-2 flex items-center justify-end text-xs font-semibold text-slate-500 dark:text-slate-400">
            <Timer className="mr-1 h-3.5 w-3.5 text-[#10B981]" />
            응대 시간 측정 중 ({elapsedSeconds}초)
          </div>
        )}

        {/* 실시간 개인정보 감지 경고 배너 & 원클릭 가리기 */}
        {piiResult.totalCount > 0 && (
          <div className="mt-3 rounded-2xl border border-amber-300 bg-amber-50 p-3.5 dark:border-amber-700/70 dark:bg-amber-950/60">
            <div className="flex items-start gap-2 text-sm font-bold text-amber-950 dark:text-amber-200">
              <Lock className="mt-0.5 h-4 w-4 shrink-0 text-[#F59E0B]" />
              <span>
                개인정보 {piiResult.totalCount}건 감지됨 (
                {piiResult.matches.map((m) => m.label).join(", ")})
              </span>
            </div>
            <p className="mt-1 text-xs leading-relaxed text-amber-900 dark:text-amber-300">
              AI 전송 전 자동 비식별화되며, 아래 버튼을 누르면 입력창에서도 바로 가릴 수 있습니다.
            </p>
            <button
              type="button"
              onClick={handleMaskInPlace}
              className="mt-2.5 inline-flex min-h-[46px] w-full items-center justify-center gap-1.5 rounded-xl bg-[#F59E0B] px-4 py-2 text-sm font-extrabold text-white shadow-xs transition hover:bg-amber-600"
            >
              <Lock className="h-4 w-4" />
              개인정보 자동 가리기([연락처 제외])
            </button>
          </div>
        )}

        {/* 접이식 세부 말투·단계 변경 토글 (기본 숨김) */}
        <div className="mt-3 border-t border-slate-100 pt-3 dark:border-slate-700">
          <button
            type="button"
            onClick={() => setShowAdvancedOptions((v) => !v)}
            className="flex w-full items-center justify-between text-xs font-bold text-slate-500 hover:text-[#0F172A] dark:text-slate-300 dark:hover:text-white"
          >
            <span>
              세부 말투·단계 변경{" "}
              {stageOverride !== "auto" || trainerMemo.trim()
                ? `(맞춤 설정 적용 중)`
                : `(기본: 자동 판별 · ${TONE_LABELS[tonePreset]})`}
            </span>
            {showAdvancedOptions ? (
              <ChevronUp className="h-4 w-4" />
            ) : (
              <ChevronDown className="h-4 w-4" />
            )}
          </button>

          {showAdvancedOptions && (
            <div className="mt-3 space-y-3 rounded-2xl border border-slate-200 bg-[#F8FAFC] p-3.5 dark:border-slate-700 dark:bg-slate-900/70">
              <div>
                <div className="mb-1.5 text-xs font-bold text-slate-700 dark:text-slate-200">
                  상담 단계 직접 지정
                </div>
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => setStageOverride("auto")}
                    className={`rounded-lg px-2.5 py-1.5 text-xs font-bold ${
                      stageOverride === "auto"
                        ? "bg-[#0F172A] text-white dark:bg-[#10B981]"
                        : "border border-slate-200 bg-white text-slate-600 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-300"
                    }`}
                  >
                    자동 판별
                  </button>
                  {CONSULTATION_STAGES.map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setStageOverride(st)}
                      className={`rounded-lg px-2.5 py-1.5 text-xs font-bold ${
                        stageOverride === st
                          ? "bg-[#0F172A] text-white dark:bg-[#10B981]"
                          : "border border-slate-200 bg-white text-slate-600 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-300"
                      }`}
                    >
                      {st}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="mb-1.5 text-xs font-bold text-slate-700 dark:text-slate-200">
                  답변 말투
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  {TONE_PRESETS.map((tp) => (
                    <button
                      key={tp}
                      type="button"
                      onClick={() => setTonePreset(tp)}
                      className={`rounded-lg px-2 py-2 text-xs font-bold ${
                        tonePreset === tp
                          ? "bg-[#0F172A] text-white dark:bg-[#10B981]"
                          : "border border-slate-200 bg-white text-slate-600 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-300"
                      }`}
                    >
                      {TONE_LABELS[tp]}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="mb-1.5 text-xs font-bold text-slate-700 dark:text-slate-200">
                  유입 채널
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {CHANNELS.map((ch) => (
                    <button
                      key={ch}
                      type="button"
                      onClick={() => setChannel(ch)}
                      className={`rounded-lg px-2.5 py-1.5 text-xs font-bold ${
                        channel === ch
                          ? "bg-slate-800 text-white dark:bg-[#10B981]"
                          : "border border-slate-200 bg-white text-slate-600 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-300"
                      }`}
                    >
                      {ch}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-200">
                  트레이너 가능 시간 · 메모
                </label>
                <input
                  type="text"
                  value={trainerMemo}
                  onChange={(e) => setTrainerMemo(e.target.value)}
                  placeholder="예: 목요일 저녁 8시, 토요일 오전 11시 체험 가능"
                  className="min-h-[42px] w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0F172A] focus:outline-none dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500"
                />
              </div>
            </div>
          )}
        </div>

        {errorMsg && (
          <div className="mt-3 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm font-semibold text-rose-700">
            {errorMsg}
          </div>
        )}

        {/* 핵심 ② 답변 초안 생성 버튼 */}
        <button
          type="button"
          disabled={generating || !rawInquiry.trim()}
          onClick={handleGenerate}
          className="mt-4 inline-flex min-h-[56px] w-full items-center justify-center gap-2 rounded-2xl bg-[#10B981] px-5 py-3 text-base font-extrabold text-white shadow-md shadow-emerald-500/20 transition hover:bg-emerald-600 disabled:cursor-not-allowed disabled:opacity-45"
        >
          {generating ? (
            <>
              <RefreshCw className="h-5 w-5 animate-spin text-white" />
              안전 가드레일 검수 및 초안 작성 중...
            </>
          ) : (
            <>
              <Sparkles className="h-5 w-5 text-white" />
              답변 초안 생성
            </>
          )}
        </button>
      </section>

      {/* 생성된 답변 & 안전 신호등 배지 */}
      {hasGeneratedReply && (
        <section
          ref={replySectionRef}
          className="rounded-2xl border border-white/80 bg-white/85 p-4 shadow-sm ring-1 ring-slate-200/50 backdrop-blur-md dark:border-slate-700/70 dark:bg-slate-800/80 dark:ring-slate-700/60"
        >
          {/* 상단 안전 신호등 배지 + 자동 판별된 상담 단계 태그 */}
          {trafficLight && (
            <div
              className={`rounded-2xl border p-3.5 ${
                TRAFFIC_LIGHT_STYLES[trafficLight.level]
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-base font-extrabold">
                  {trafficLight.emoji} {trafficLight.label}
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-white/90 px-2.5 py-0.5 text-xs font-extrabold text-[#0F172A] ring-1 ring-slate-200 dark:bg-slate-900/80 dark:text-slate-100 dark:ring-slate-700">
                  <ShieldCheck className="h-3.5 w-3.5 text-[#10B981]" />
                  {detectedStage}
                </span>
              </div>
              <p className="mt-1 text-xs font-medium opacity-90">
                {trafficLight.description}
              </p>
              {secondarySignals.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {secondarySignals.map((sig) => (
                    <span
                      key={sig.label}
                      className="rounded-lg bg-white/90 px-2.5 py-1 text-xs font-bold text-amber-900 ring-1 ring-amber-300 dark:bg-slate-900/80 dark:text-amber-200 dark:ring-amber-700"
                    >
                      {sig.emoji} {sig.label}
                    </span>
                  ))}
                </div>
              )}
            </div>
          )}

          {auditWarnings.length > 0 && (
            <div className="mt-2.5 space-y-1 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs font-medium text-amber-900 dark:border-amber-700/70 dark:bg-amber-950/60 dark:text-amber-200">
              {auditWarnings.map((w) => (
                <div key={w} className="flex items-start gap-1.5">
                  <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#F59E0B]" />
                  <span>{w}</span>
                </div>
              ))}
            </div>
          )}

          {/* 상세 / 10초 요약 전환 & 수정률 */}
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex rounded-xl bg-slate-100 p-1 text-sm dark:bg-slate-900/70">
              <button
                type="button"
                onClick={() => handleSwitchMode("full")}
                className={`rounded-lg px-3 py-1.5 font-bold transition ${
                  replyMode === "full"
                    ? "bg-white text-[#0F172A] shadow-2xs dark:bg-slate-700 dark:text-white"
                    : "text-slate-500 dark:text-slate-400"
                }`}
              >
                상세 답변
              </button>
              <button
                type="button"
                onClick={() => handleSwitchMode("short")}
                className={`rounded-lg px-3 py-1.5 font-bold transition ${
                  replyMode === "short"
                    ? "bg-white text-[#0F172A] shadow-2xs dark:bg-slate-700 dark:text-white"
                    : "text-slate-500 dark:text-slate-400"
                }`}
              >
                10초 요약
              </button>
            </div>
            <span className="text-sm font-semibold text-slate-600 dark:text-slate-300">
              AI 원본 대비 수정률{" "}
              <strong
                className={
                  liveEditRate <= 15 ? "text-[#10B981]" : "text-[#F59E0B]"
                }
              >
                {liveEditRate}%
              </strong>
            </span>
          </div>

          {checkPoints.length > 0 && (
            <div className="mt-2.5 flex flex-wrap gap-1.5">
              {checkPoints.map((cp) => (
                <span
                  key={cp}
                  className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-200"
                >
                  <Check className="h-3.5 w-3.5 text-[#10B981]" />
                  {cp}
                </span>
              ))}
            </div>
          )}

          <textarea
            value={editedReply}
            onChange={(e) => setEditedReply(e.target.value)}
            rows={9}
            className="mt-3 w-full rounded-2xl border border-slate-300 bg-white p-3.5 text-base leading-relaxed text-slate-900 focus:border-[#10B981] focus:outline-none focus:ring-2 focus:ring-[#10B981]/20 dark:border-slate-600 dark:bg-slate-900/80 dark:text-slate-100"
          />

          {copiedBanner && (
            <div className="mt-3 flex items-center gap-2 rounded-2xl border border-emerald-300 bg-emerald-50 px-4 py-3 text-sm font-bold text-emerald-900 dark:border-emerald-700/70 dark:bg-emerald-950/70 dark:text-emerald-200">
              <CheckCircle2 className="h-5 w-5 shrink-0 text-[#10B981]" />
              <span>
                카톡용 복사 완료! (AI 원본 대비 수정률 {copiedBanner.editRate}% · 기존 수기 4분 대비{" "}
                {copiedBanner.savedSeconds}초 절감)
              </span>
            </div>
          )}
        </section>
      )}

      {/* 하단 고정 엄지 영역 (Bottom Thumb Zone) */}
      {hasGeneratedReply && (
        <div className="fixed inset-x-0 bottom-[68px] z-30 border-t border-slate-200/60 bg-white/85 px-4 py-2.5 backdrop-blur-md dark:border-slate-700/70 dark:bg-slate-900/85">
          <div className="mx-auto max-w-lg">
            <button
              type="button"
              onClick={handleCopyAndComplete}
              className="flex min-h-[54px] w-full items-center justify-center gap-2 rounded-2xl bg-[#10B981] px-5 py-3 text-base font-extrabold text-white shadow-md transition active:scale-[0.99] hover:bg-emerald-600"
            >
              ✅ 검수 완료 & 카톡용 복사
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

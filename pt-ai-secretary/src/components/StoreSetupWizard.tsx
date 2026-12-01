"use client";

import React, { useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  FileText,
  Plus,
  ShieldCheck,
  Sparkles,
  Trash2,
  Zap,
} from "lucide-react";
import {
  SAMPLE_NOTICE_TEXT,
  TONE_LABELS,
  type ProgramPrice,
  type ShopType,
  type StoreProfile,
  type TonePreset,
} from "@/lib/storeStorage";

interface StoreSetupWizardProps {
  profile: StoreProfile;
  onSaveProfile: (next: StoreProfile) => void;
  onGoToReply: () => void;
}

const SHOP_TYPES: ShopType[] = ["1인 PT샵", "1:1 필라테스", "PT·필라테스 복합"];

const TONE_OPTIONS: Array<{
  value: TonePreset;
  label: string;
  desc: string;
}> = [
  {
    value: "warm_pro",
    label: TONE_LABELS.warm_pro,
    desc: "부드럽고 신뢰감 있는 1:1 전담 케어 ~해요체",
  },
  {
    value: "concise_polite",
    label: TONE_LABELS.concise_polite,
    desc: "핵심 일정·가격·규정만 군더더기 없이 전달",
  },
  {
    value: "energetic",
    label: TONE_LABELS.energetic,
    desc: "밝고 활기차며 동기부여를 주는 코치 어조",
  },
];

const WIZARD_STEPS = [
  { step: 1, title: "1/3 스튜디오 이름" },
  { step: 2, title: "2/3 PT 수강료·체험 안내" },
  { step: 3, title: "3/3 운영시간·환불 규정" },
] as const;

export default function StoreSetupWizard({
  profile,
  onSaveProfile,
  onGoToReply,
}: StoreSetupWizardProps) {
  const [draft, setDraft] = useState<StoreProfile>(profile);
  const [noticeInput, setNoticeInput] = useState<string>(
    profile.rawNotice || ""
  );
  const [setupMode, setSetupMode] = useState<"quick" | "wizard">("quick");
  const [currentStep, setCurrentStep] = useState<1 | 2 | 3>(1);
  const [parsing, setParsing] = useState(false);
  const [parseMessage, setParseMessage] = useState<string | null>(null);
  const [savedToast, setSavedToast] = useState(false);

  const handleField = <K extends keyof StoreProfile>(
    key: K,
    value: StoreProfile[K]
  ) => {
    setDraft((prev) => ({ ...prev, [key]: value }));
  };

  const handleParseNotice = async () => {
    if (!noticeInput.trim()) {
      setParseMessage(
        "기존 카카오톡 채널 공지글·네이버 플레이스 안내문을 먼저 붙여넣어 주세요."
      );
      return;
    }
    setParsing(true);
    setParseMessage(null);
    try {
      const res = await fetch("/api/generate-reply", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "parse_notice",
          rawNotice: noticeInput,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "안내문 자동 분류에 실패했습니다.");
      }

      const p = data.parsed ?? {};
      const nextProfile: StoreProfile = {
        ...draft,
        shopName: p.shopName || draft.shopName,
        trainerName: p.trainerName || draft.trainerName,
        location: p.location || draft.location,
        operatingHours: p.operatingHours || draft.operatingHours,
        parkingInfo: p.parkingInfo || draft.parkingInfo,
        trialSessionInfo: p.trialSessionInfo || draft.trialSessionInfo,
        bookingPolicy: p.bookingPolicy || draft.bookingPolicy,
        refundPolicy: p.refundPolicy || draft.refundPolicy,
        programs:
          Array.isArray(p.programs) && p.programs.length > 0
            ? p.programs
            : draft.programs,
        rawNotice: noticeInput,
      };
      setDraft(nextProfile);
      onSaveProfile(nextProfile);
      setParseMessage(
        `자동 세팅 완료! [${nextProfile.shopName}] 정보와 프로그램 ${nextProfile.programs.length}건이 아래 3단계 카드에 반영되었습니다.`
      );
    } catch (err) {
      setParseMessage(
        err instanceof Error ? err.message : "안내문 분류 중 오류가 발생했습니다."
      );
    } finally {
      setParsing(false);
    }
  };

  const handleAddProgram = () => {
    const newItem: ProgramPrice = {
      id: `prog-${Date.now()}`,
      name: "",
      sessionsOrDuration: "10회 / 50분",
      priceText: "",
      notes: "",
    };
    handleField("programs", [...draft.programs, newItem]);
  };

  const handleUpdateProgram = (
    id: string,
    key: keyof ProgramPrice,
    value: string
  ) => {
    handleField(
      "programs",
      draft.programs.map((item) =>
        item.id === id ? { ...item, [key]: value } : item
      )
    );
  };

  const handleRemoveProgram = (id: string) => {
    handleField(
      "programs",
      draft.programs.filter((item) => item.id !== id)
    );
  };

  const persistCurrentDraft = () => {
    const cleaned: StoreProfile = {
      ...draft,
      rawNotice: noticeInput,
      programs: draft.programs.filter(
        (p) => p.name.trim() || p.priceText.trim()
      ),
    };
    setDraft(cleaned);
    onSaveProfile(cleaned);
    setSavedToast(true);
    setTimeout(() => setSavedToast(false), 2600);
    return cleaned;
  };

  const handleSaveStepAndNext = () => {
    persistCurrentDraft();
    if (currentStep < 3) {
      setCurrentStep((prev) => (prev + 1) as 1 | 2 | 3);
    }
  };

  const handleFinishAndGoToReply = () => {
    persistCurrentDraft();
    onGoToReply();
  };

  const progressPercent = Math.round((currentStep / 3) * 100);

  return (
    <div className="space-y-4">
      {/* 등록 방식 선택 2종 */}
      <div className="grid grid-cols-2 gap-2 rounded-2xl border border-white/80 bg-white/85 p-2 shadow-sm ring-1 ring-slate-200/50 backdrop-blur-md dark:border-slate-700/70 dark:bg-slate-800/80 dark:ring-slate-700/60">
        <button
          type="button"
          onClick={() => setSetupMode("quick")}
          className={`min-h-[48px] rounded-xl px-3 py-2 text-xs font-extrabold transition ${
            setupMode === "quick"
              ? "bg-[#10B981] text-white shadow-xs"
              : "bg-transparent text-slate-600 hover:bg-white/70 dark:text-slate-300 dark:hover:bg-slate-700/60"
          }`}
        >
          ⚡ 추천 · 공지문 복붙 세팅
        </button>
        <button
          type="button"
          onClick={() => setSetupMode("wizard")}
          className={`min-h-[48px] rounded-xl px-3 py-2 text-xs font-extrabold transition ${
            setupMode === "wizard"
              ? "bg-[#10B981] text-white shadow-xs"
              : "bg-transparent text-slate-600 hover:bg-white/70 dark:text-slate-300 dark:hover:bg-slate-700/60"
          }`}
        >
          ✏️ 직접 입력 · 3단계 마법사
        </button>
      </div>

      {/* 추천 방식: ⚡ 가장 빠른 등록: 기존 카톡 공지문 통째로 붙여넣기 */}
      {setupMode === "quick" && (
        <section className="rounded-2xl border border-white/80 bg-white/85 p-4 shadow-sm ring-1 ring-emerald-200/70 backdrop-blur-md dark:border-slate-700/70 dark:bg-slate-800/80 dark:ring-emerald-700/50">
          <div className="flex items-start gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#0F172A] text-[#10B981] dark:bg-slate-900">
              <Zap className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-extrabold text-[#0F172A] dark:text-[#F8FAFC]">
                ⚡ 가장 빠른 등록: 기존 카톡 공지문 통째로 붙여넣기
              </h2>
              <p className="mt-0.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                텍스트를 붙여넣고 버튼 하나 누르면 AI가{" "}
                <strong>가격·체험수업·운영시간·환불규정</strong>을 자동 분류해 세팅을 완료합니다.
              </p>
            </div>
          </div>

          <div className="mt-3">
            <button
              type="button"
              onClick={() => {
                setNoticeInput(SAMPLE_NOTICE_TEXT);
                setParseMessage(
                  "‘핏밸런스 PT 스튜디오’ 샘플 안내문을 불러왔습니다. 아래 [자동 분류하기]를 눌러 바로 세팅해 보세요."
                );
              }}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-emerald-300 bg-emerald-50/70 px-3.5 py-1.5 text-xs font-extrabold text-emerald-900 transition hover:bg-emerald-100 dark:border-emerald-700/70 dark:bg-emerald-950/60 dark:text-emerald-200 dark:hover:bg-emerald-900/60"
            >
              <FileText className="h-3.5 w-3.5 text-[#10B981]" />
              ‘핏밸런스 PT 스튜디오’ 샘플 불러오기
            </button>
          </div>

          <textarea
            value={noticeInput}
            onChange={(e) => setNoticeInput(e.target.value)}
            rows={5}
            placeholder="기존 카카오톡 공지글 또는 네이버 플레이스 안내 텍스트를 그대로 붙여넣으세요..."
            className="mt-3 w-full rounded-2xl border border-slate-300 bg-[#F8FAFC] p-3.5 text-base leading-relaxed text-slate-900 placeholder:text-slate-400 focus:border-[#0F172A] focus:bg-white focus:outline-none dark:border-slate-600 dark:bg-slate-900/75 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-[#10B981]"
          />

          <button
            type="button"
            disabled={parsing}
            onClick={handleParseNotice}
            className="mt-3 inline-flex min-h-[52px] w-full items-center justify-center gap-2 rounded-2xl bg-[#10B981] px-4 py-2.5 text-base font-extrabold text-white shadow-sm transition hover:bg-emerald-600 disabled:opacity-60"
          >
            <Sparkles className="h-5 w-5" />
            {parsing ? "안내문 자동 분류 중..." : "자동 분류해 세팅 완료하기"}
          </button>

          {parseMessage && (
            <div className="mt-3 space-y-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm font-semibold text-emerald-900 dark:border-emerald-700/70 dark:bg-emerald-950/60 dark:text-emerald-200">
              <div>{parseMessage}</div>
              <div className="flex flex-wrap gap-3 pt-1">
                <button
                  type="button"
                  onClick={onGoToReply}
                  className="inline-flex items-center gap-1 text-xs font-extrabold text-[#0F172A] underline underline-offset-2 dark:text-white"
                >
                  바로 상담 응대하기 →
                </button>
                <button
                  type="button"
                  onClick={() => setSetupMode("wizard")}
                  className="inline-flex items-center gap-1 text-xs font-bold text-emerald-800 underline underline-offset-2 dark:text-emerald-300"
                >
                  3단계 카드에서 세부 내용 확인/수정하기
                </button>
              </div>
            </div>
          )}
        </section>
      )}

      {/* 직접 입력 방식: 3스텝 카드형 간편 등록 위자드 */}
      {setupMode === "wizard" && (
      <section className="rounded-2xl border border-white/80 bg-white/85 p-4 shadow-sm ring-1 ring-slate-200/50 backdrop-blur-md dark:border-slate-700/70 dark:bg-slate-800/80 dark:ring-slate-700/60">
        <div className="flex items-center justify-between gap-2">
          <div>
            <span className="text-xs font-extrabold text-[#10B981]">
              직접 입력 / 세부 수정
            </span>
            <h3 className="text-base font-extrabold text-[#0F172A] dark:text-[#F8FAFC]">
              3단계 간편 스튜디오 등록
            </h3>
          </div>
          <span className="rounded-full bg-[#0F172A] px-3 py-1 text-xs font-extrabold text-white dark:bg-[#10B981]">
            {currentStep} / 3 단계
          </span>
        </div>

        {/* 3단계 진행바 & 탭 */}
        <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-700">
          <div
            className="h-full rounded-full bg-[#10B981] transition-all duration-300"
            style={{ width: `${progressPercent}%` }}
          />
        </div>

        <div className="mt-3 grid grid-cols-3 gap-1.5">
          {WIZARD_STEPS.map((s) => {
            const active = currentStep === s.step;
            const done = currentStep > s.step;
            return (
              <button
                key={s.step}
                type="button"
                onClick={() => setCurrentStep(s.step)}
                className={`rounded-xl px-2 py-2 text-center text-[11px] font-extrabold transition ${
                  active
                    ? "bg-[#0F172A] text-white dark:bg-[#10B981]"
                    : done
                      ? "bg-emerald-50 text-emerald-800 ring-1 ring-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-200 dark:ring-emerald-700"
                      : "bg-[#F8FAFC] text-slate-500 ring-1 ring-slate-200 dark:bg-slate-900/60 dark:text-slate-400 dark:ring-slate-700"
                }`}
              >
                {s.title}
              </button>
            );
          })}
        </div>

        {/* STEP 1/3: 스튜디오 이름 */}
        {currentStep === 1 && (
          <div className="mt-5 space-y-4">
            <div>
              <label className="mb-1.5 block text-sm font-extrabold text-[#0F172A] dark:text-[#F8FAFC]">
                Q1. 스튜디오(매장) 이름이 무엇인가요?
              </label>
              <input
                type="text"
                value={draft.shopName}
                onChange={(e) => handleField("shopName", e.target.value)}
                placeholder="예: 핏밸런스 PT 스튜디오"
                className="min-h-[50px] w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-base font-semibold text-slate-900 focus:border-[#0F172A] focus:outline-none dark:border-slate-600 dark:bg-slate-900/75 dark:text-slate-100"
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-sm font-bold text-slate-700 dark:text-slate-300">
                  Q2. 운영 형태
                </label>
                <select
                  value={draft.shopType}
                  onChange={(e) =>
                    handleField("shopType", e.target.value as ShopType)
                  }
                  className="min-h-[48px] w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-base focus:border-[#0F172A] focus:outline-none dark:border-slate-600 dark:bg-slate-900/75 dark:text-slate-100"
                >
                  {SHOP_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-bold text-slate-700 dark:text-slate-300">
                  대표 트레이너 호칭
                </label>
                <input
                  type="text"
                  value={draft.trainerName}
                  onChange={(e) => handleField("trainerName", e.target.value)}
                  placeholder="예: 김지훈 대표 트레이너"
                  className="min-h-[48px] w-full rounded-xl border border-slate-300 px-3.5 py-2 text-base focus:border-[#0F172A] focus:outline-none dark:border-slate-600 dark:bg-slate-900/75 dark:text-slate-100"
                />
              </div>
            </div>

            <button
              type="button"
              onClick={handleSaveStepAndNext}
              className="flex min-h-[52px] w-full items-center justify-center gap-2 rounded-2xl bg-[#0F172A] px-5 py-3 text-base font-extrabold text-white transition hover:bg-slate-800 dark:bg-[#10B981] dark:hover:bg-emerald-600"
            >
              다음: PT 수강료·체험 안내 (2/3)
              <ArrowRight className="h-5 w-5 text-[#10B981] dark:text-white" />
            </button>
          </div>
        )}

        {/* STEP 2/3: PT 수강료·체험 안내 */}
        {currentStep === 2 && (
          <div className="mt-5 space-y-4">
            <div>
              <label className="mb-1.5 block text-sm font-extrabold text-[#0F172A] dark:text-[#F8FAFC]">
                Q1. 1:1 체험 수업은 어떻게 구성되어 있나요?
              </label>
              <input
                type="text"
                value={draft.trialSessionInfo}
                onChange={(e) =>
                  handleField("trialSessionInfo", e.target.value)
                }
                placeholder="예: 1:1 체험 PT 50분 30,000원 (당일 등록 시 체험비 면제)"
                className="min-h-[50px] w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-base text-slate-900 focus:border-[#0F172A] focus:outline-none dark:border-slate-600 dark:bg-slate-900/75 dark:text-slate-100"
              />
            </div>

            <div>
              <div className="mb-2 flex items-center justify-between">
                <div>
                  <div className="text-sm font-extrabold text-[#0F172A] dark:text-[#F8FAFC]">
                    Q2. 공식 PT 수강료·가격표
                  </div>
                  <p className="flex items-center gap-1 text-xs font-semibold text-amber-700 dark:text-amber-300">
                    <ShieldCheck className="h-3.5 w-3.5 text-[#F59E0B]" />
                    여기에 없는 가격·할인은 AI가 절대 추측하지 않습니다.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleAddProgram}
                  className="inline-flex min-h-[38px] items-center gap-1 rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-1.5 text-xs font-bold text-[#0F172A] hover:bg-slate-100 dark:border-slate-600 dark:bg-slate-700 dark:text-slate-100"
                >
                  <Plus className="h-3.5 w-3.5" />
                  추가
                </button>
              </div>

              <div className="space-y-2.5">
                {draft.programs.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-slate-200 bg-[#F8FAFC] p-4 text-center text-sm text-slate-500 dark:border-slate-700 dark:bg-slate-900/50 dark:text-slate-400">
                    등록된 프로그램이 없습니다.
                  </div>
                ) : (
                  draft.programs.map((prog) => (
                    <div
                      key={prog.id}
                      className="space-y-2 rounded-xl border border-slate-200 bg-[#F8FAFC] p-3 dark:border-slate-700 dark:bg-slate-900/60"
                    >
                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          value={prog.name}
                          onChange={(e) =>
                            handleUpdateProgram(prog.id, "name", e.target.value)
                          }
                          placeholder="프로그램명 (예: 1:1 집중 PT 10회)"
                          className="min-h-[42px] w-full rounded-lg border border-slate-300 bg-white px-3 text-sm font-semibold dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100"
                        />
                        <button
                          type="button"
                          onClick={() => handleRemoveProgram(prog.id)}
                          aria-label="프로그램 삭제"
                          className="inline-flex h-[42px] w-[42px] shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-400 hover:text-rose-600 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-300"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <input
                          type="text"
                          value={prog.sessionsOrDuration}
                          onChange={(e) =>
                            handleUpdateProgram(
                              prog.id,
                              "sessionsOrDuration",
                              e.target.value
                            )
                          }
                          placeholder="횟수/시간"
                          className="min-h-[40px] rounded-lg border border-slate-300 bg-white px-3 text-sm dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100"
                        />
                        <input
                          type="text"
                          value={prog.priceText}
                          onChange={(e) =>
                            handleUpdateProgram(
                              prog.id,
                              "priceText",
                              e.target.value
                            )
                          }
                          placeholder="금액 (예: 660,000원)"
                          className="min-h-[40px] rounded-lg border border-slate-300 bg-white px-3 text-sm font-bold dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100"
                        />
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setCurrentStep(1)}
                className="inline-flex min-h-[52px] items-center justify-center gap-1 rounded-2xl border border-slate-300 bg-white px-4 text-sm font-bold text-slate-700 hover:bg-slate-50 dark:border-slate-600 dark:bg-slate-700 dark:text-slate-200"
              >
                <ArrowLeft className="h-4 w-4" />
                이전
              </button>
              <button
                type="button"
                onClick={handleSaveStepAndNext}
                className="flex min-h-[52px] flex-1 items-center justify-center gap-2 rounded-2xl bg-[#0F172A] px-4 py-3 text-base font-extrabold text-white transition hover:bg-slate-800 dark:bg-[#10B981] dark:hover:bg-emerald-600"
              >
                다음: 운영시간·환불 규정 (3/3)
                <ArrowRight className="h-5 w-5 text-[#10B981] dark:text-white" />
              </button>
            </div>
          </div>
        )}

        {/* STEP 3/3: 운영시간·환불 규정 */}
        {currentStep === 3 && (
          <div className="mt-5 space-y-4">
            <div>
              <label className="mb-1.5 block text-sm font-extrabold text-[#0F172A] dark:text-[#F8FAFC]">
                Q1. 운영시간 및 위치·주차 안내
              </label>
              <input
                type="text"
                value={draft.operatingHours}
                onChange={(e) => handleField("operatingHours", e.target.value)}
                placeholder="운영시간 (예: 평일 06:30~22:30 / 토 09:00~18:00)"
                className="min-h-[48px] w-full rounded-xl border border-slate-300 px-3.5 py-2 text-base focus:border-[#0F172A] focus:outline-none dark:border-slate-600 dark:bg-slate-900/75 dark:text-slate-100"
              />
              <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
                <input
                  type="text"
                  value={draft.location}
                  onChange={(e) => handleField("location", e.target.value)}
                  placeholder="위치/오시는 길"
                  className="min-h-[46px] rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-[#0F172A] focus:outline-none dark:border-slate-600 dark:bg-slate-900/75 dark:text-slate-100"
                />
                <input
                  type="text"
                  value={draft.parkingInfo}
                  onChange={(e) => handleField("parkingInfo", e.target.value)}
                  placeholder="주차 지원 여부"
                  className="min-h-[46px] rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-[#0F172A] focus:outline-none dark:border-slate-600 dark:bg-slate-900/75 dark:text-slate-100"
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-extrabold text-[#0F172A] dark:text-[#F8FAFC]">
                Q2. 예약 변경·취소 및 환불 규정
              </label>
              <input
                type="text"
                value={draft.bookingPolicy}
                onChange={(e) => handleField("bookingPolicy", e.target.value)}
                placeholder="예약 변경·취소 규정 (예: 24시간 전 변경 가능)"
                className="min-h-[48px] w-full rounded-xl border border-slate-300 px-3.5 py-2 text-base focus:border-[#0F172A] focus:outline-none dark:border-slate-600 dark:bg-slate-900/75 dark:text-slate-100"
              />
              <input
                type="text"
                value={draft.refundPolicy}
                onChange={(e) => handleField("refundPolicy", e.target.value)}
                placeholder="환불 규정 (예: 공정위 표준약관 기준 정산)"
                className="mt-2 min-h-[48px] w-full rounded-xl border border-slate-300 px-3.5 py-2 text-base focus:border-[#0F172A] focus:outline-none dark:border-slate-600 dark:bg-slate-900/75 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-bold text-slate-700 dark:text-slate-300">
                기본 AI 답변 말투
              </label>
              <div className="grid grid-cols-3 gap-2">
                {TONE_OPTIONS.map((opt) => {
                  const selected = draft.tonePreset === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => handleField("tonePreset", opt.value)}
                      className={`rounded-xl border px-2 py-2.5 text-center text-xs font-bold transition ${
                        selected
                          ? "border-[#0F172A] bg-[#0F172A] text-white dark:border-[#10B981] dark:bg-[#10B981]"
                          : "border-slate-200 bg-[#F8FAFC] text-slate-700 dark:border-slate-600 dark:bg-slate-700 dark:text-slate-200"
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {savedToast && (
              <div className="flex items-center gap-1.5 rounded-xl bg-emerald-50 px-3 py-2.5 text-sm font-bold text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-200">
                <CheckCircle2 className="h-4 w-4 text-[#10B981]" />
                매장 정보가 저장되었습니다!
              </div>
            )}

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setCurrentStep(2)}
                className="inline-flex min-h-[52px] items-center justify-center gap-1 rounded-2xl border border-slate-300 bg-white px-4 text-sm font-bold text-slate-700 hover:bg-slate-50 dark:border-slate-600 dark:bg-slate-700 dark:text-slate-200"
              >
                <ArrowLeft className="h-4 w-4" />
                이전
              </button>
              <button
                type="button"
                onClick={handleFinishAndGoToReply}
                className="flex min-h-[52px] flex-1 items-center justify-center gap-2 rounded-2xl bg-[#10B981] px-4 py-3 text-base font-extrabold text-white shadow-sm transition hover:bg-emerald-600"
              >
                저장하고 상담 응대 시작하기
                <ArrowRight className="h-5 w-5" />
              </button>
            </div>
          </div>
        )}
      </section>
      )}
    </div>
  );
}

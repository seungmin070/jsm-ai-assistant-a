"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  BarChart3,
  Building2,
  Inbox,
  MessageSquareText,
} from "lucide-react";
import { MascotS } from "@/components/ClayMascots";
import { ThemeToggleButton } from "@/components/ThemeProvider";
import ReplyWorkspace from "@/components/ReplyWorkspace";
import JoyReviewTab from "@/components/JoyReviewTab";
import MatePromoTab from "@/components/MatePromoTab";
import StoreSetupWizard from "@/components/StoreSetupWizard";
import QuickQueueDrawer from "@/components/QuickQueueDrawer";
import QaAnalyticsView from "@/components/QaAnalyticsView";
import {
  createDefaultStoreProfile,
  createRestaurantDemoProfile,
  storeRepository,
  type IndustryMode,
  type QaLogEntry,
  type QueueItem,
  type StoreProfile,
} from "@/lib/storeStorage";

type BottomSection = "assistant" | "setup" | "analytics";
type JsmRoleTab = "safe" | "joy" | "mate";

const RESTAURANT_DEMO_PROFILE = createRestaurantDemoProfile();

function WorkspaceContent() {
  const searchParams = useSearchParams();
  const initialTabParam = searchParams.get("tab");

  const [bottomSection, setBottomSection] =
    useState<BottomSection>("assistant");
  const [roleTab, setRoleTab] = useState<JsmRoleTab>("safe");
  const [industryMode, setIndustryMode] = useState<IndustryMode>("pt");
  const [hydrated, setHydrated] = useState(false);

  const [ptProfile, setPtProfile] = useState<StoreProfile>(() =>
    createDefaultStoreProfile()
  );
  const [queueItems, setQueueItems] = useState<QueueItem[]>([]);
  const [qaLogs, setQaLogs] = useState<QaLogEntry[]>([]);
  const [savedMinutes, setSavedMinutes] = useState<number>(0);
  const [activeQueueItem, setActiveQueueItem] = useState<QueueItem | null>(null);
  const [queueOpen, setQueueOpen] = useState(false);

  useEffect(() => {
    if (initialTabParam === "setup") setBottomSection("setup");
    else if (initialTabParam === "analytics") setBottomSection("analytics");
  }, [initialTabParam]);

  useEffect(() => {
    setPtProfile(storeRepository.getStoreProfile());
    setQueueItems(storeRepository.getQueue());
    setQaLogs(storeRepository.getQaLogs());
    setSavedMinutes(storeRepository.getSavedMinutes());
    setHydrated(true);
  }, []);

  const activeProfile =
    industryMode === "restaurant" ? RESTAURANT_DEMO_PROFILE : ptProfile;

  const handleSaveProfile = (next: StoreProfile) => {
    setPtProfile(next);
    storeRepository.saveStoreProfile(next);
  };

  const handleUpdateQueue = (items: QueueItem[]) => {
    setQueueItems(items);
    storeRepository.saveQueue(items);
  };

  const handleCompleteQueueItem = (queueId: string) => {
    const updated = queueItems.map((item) =>
      item.id === queueId ? { ...item, status: "completed" as const } : item
    );
    handleUpdateQueue(updated);
  };

  const handleRecordQaLog = (entry: QaLogEntry) => {
    const updated = storeRepository.addQaLog(entry);
    setQaLogs(updated);
  };

  const handleOneTapCopySaved = () => {
    const updatedMinutes = storeRepository.addSavedMinutes(3);
    setSavedMinutes(updatedMinutes);
  };

  const handleDeleteQaLog = (id: string) => {
    const updated = storeRepository.deleteQaLog(id);
    setQaLogs(updated);
    const recalculated = storeRepository.setSavedMinutes(
      Math.max(0, savedMinutes - 3)
    );
    setSavedMinutes(recalculated);
  };

  const handleClearQaLogs = () => {
    storeRepository.clearQaLogs();
    setQaLogs([]);
    const resetMinutes = storeRepository.setSavedMinutes(0);
    setSavedMinutes(resetMinutes);
  };

  const pendingQueueCount = queueItems.filter(
    (i) => i.status !== "completed"
  ).length;

  return (
    <div className="min-h-screen bg-transparent">
      {/* 밝고 개방감 있는 반투명 글래스 상단 헤더 (라이트/다크모드 지원) */}
      <header className="sticky top-0 z-30 border-b border-slate-200/60 bg-white/80 backdrop-blur-md dark:border-slate-700/70 dark:bg-slate-900/80">
        <div className="mx-auto flex max-w-lg items-center justify-between gap-2 px-4 py-3">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <Link
                href="/"
                className="flex items-center gap-1.5 transition hover:opacity-80"
                title="J·S·M 홈페이지로 돌아가기"
              >
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-emerald-200 bg-white shadow-2xs dark:border-emerald-700/70 dark:bg-slate-800">
                  <MascotS size={24} trackEyes={false} />
                </span>
                <span className="text-sm font-extrabold tracking-tight text-[#0F172A] dark:text-[#F8FAFC] sm:text-base">
                  J·S·M
                </span>
              </Link>
              <span className="max-w-[125px] truncate rounded-full border border-emerald-200 bg-emerald-50/90 px-2 py-0.5 text-[11px] font-bold text-emerald-800 dark:border-emerald-700/70 dark:bg-emerald-950/70 dark:text-emerald-200">
                {hydrated ? activeProfile.shopName : "스튜디오"}
              </span>
              {/* 실시간 절감 효과 미니 배지 */}
              <span className="inline-flex items-center rounded-full border border-amber-200 bg-amber-50/90 px-2 py-0.5 text-[11px] font-extrabold text-amber-900 dark:border-amber-700/70 dark:bg-amber-950/70 dark:text-amber-200">
                ⏱️ 누적 절감 +{savedMinutes}분
              </span>
            </div>
            <div className="mt-1 inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 dark:text-emerald-300">
              <span>🛡️ AI 안전 가드레일 작동 중</span>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              onClick={() => setQueueOpen(true)}
              className="inline-flex min-h-[38px] items-center gap-1 rounded-xl border border-slate-200/80 bg-white/90 px-2.5 py-1.5 text-xs font-bold text-[#0F172A] shadow-2xs transition hover:bg-white dark:border-slate-700 dark:bg-slate-800/90 dark:text-slate-100 dark:hover:bg-slate-700"
            >
              <Inbox className="h-4 w-4 text-[#F59E0B]" />
              {pendingQueueCount > 0 && (
                <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-[#F59E0B] px-1.5 text-[11px] font-extrabold text-white">
                  {pendingQueueCount}
                </span>
              )}
            </button>

            <Link
              href="/"
              className="inline-flex min-h-[38px] items-center gap-1 rounded-xl border border-slate-200/80 bg-white/90 px-2.5 py-1.5 text-xs font-bold text-slate-600 shadow-2xs transition hover:bg-white hover:text-[#0F172A] dark:border-slate-700 dark:bg-slate-800/90 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">홈으로</span>
            </Link>

            <ThemeToggleButton className="!min-h-[38px] !min-w-[38px] !px-2" />
          </div>
        </div>
      </header>

      {/* 메인 콘텐츠 컨테이너 */}
      <main className="mx-auto max-w-lg px-4 pb-24 pt-3">
        {!hydrated ? (
          <div className="rounded-2xl border border-white/80 bg-white/85 p-8 text-center text-base text-slate-400 shadow-sm backdrop-blur-md dark:border-slate-700/70 dark:bg-slate-800/80">
            스튜디오 데이터를 불러오는 중...
          </div>
        ) : (
          <div className="space-y-3.5">
            {bottomSection === "assistant" && (
              <>
                <div className="flex items-center justify-between gap-2 rounded-2xl border border-white/80 bg-white/85 p-1.5 shadow-sm ring-1 ring-slate-200/50 backdrop-blur-md dark:border-slate-700/70 dark:bg-slate-800/80 dark:ring-slate-700/60">
                  <button
                    type="button"
                    onClick={() => setIndustryMode("pt")}
                    className={`min-h-[42px] flex-1 rounded-xl px-3 py-1.5 text-xs font-extrabold transition ${
                      industryMode === "pt"
                        ? "bg-[#0F172A] text-white shadow-xs dark:bg-[#10B981]"
                        : "text-slate-600 hover:bg-white/80 dark:text-slate-300 dark:hover:bg-slate-700/60"
                    }`}
                  >
                    🏋️ PT 스튜디오
                  </button>
                  <button
                    type="button"
                    onClick={() => setIndustryMode("restaurant")}
                    className={`min-h-[42px] flex-1 rounded-xl px-3 py-1.5 text-xs font-extrabold transition ${
                      industryMode === "restaurant"
                        ? "bg-[#0F172A] text-white shadow-xs dark:bg-[#10B981]"
                        : "text-slate-600 hover:bg-white/80 dark:text-slate-300 dark:hover:bg-slate-700/60"
                    }`}
                  >
                    🍽️ 음식점·주점
                  </button>
                </div>

                {/* J·S·M 3대 역할 탭 */}
                <div className="grid grid-cols-3 gap-1.5 rounded-2xl border border-white/80 bg-white/85 p-1.5 shadow-sm ring-1 ring-slate-200/50 backdrop-blur-md dark:border-slate-700/70 dark:bg-slate-800/80 dark:ring-slate-700/60">
                  <button
                    type="button"
                    onClick={() => setRoleTab("safe")}
                    className={`min-h-[46px] rounded-xl px-2 py-2 text-[11px] font-extrabold leading-tight transition sm:text-xs ${
                      roleTab === "safe"
                        ? "bg-emerald-50 text-emerald-900 shadow-2xs ring-1 ring-emerald-300 dark:bg-emerald-950/80 dark:text-emerald-200 dark:ring-emerald-700"
                        : "text-slate-600 hover:bg-white/70 dark:text-slate-300 dark:hover:bg-slate-700/60"
                    }`}
                  >
                    🛡️ Safe
                    <div className="mt-0.5 text-[10px] font-bold opacity-80">
                      고객 문의 응대
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => setRoleTab("joy")}
                    className={`min-h-[46px] rounded-xl px-2 py-2 text-[11px] font-extrabold leading-tight transition sm:text-xs ${
                      roleTab === "joy"
                        ? "bg-amber-50 text-amber-900 shadow-2xs ring-1 ring-amber-300 dark:bg-amber-950/80 dark:text-amber-200 dark:ring-amber-700"
                        : "text-slate-600 hover:bg-white/70 dark:text-slate-300 dark:hover:bg-slate-700/60"
                    }`}
                  >
                    💛 Joy
                    <div className="mt-0.5 text-[10px] font-bold opacity-80">
                      리뷰 자동 답글
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => setRoleTab("mate")}
                    className={`min-h-[46px] rounded-xl px-2 py-2 text-[11px] font-extrabold leading-tight transition sm:text-xs ${
                      roleTab === "mate"
                        ? "bg-sky-50 text-sky-900 shadow-2xs ring-1 ring-sky-300 dark:bg-sky-950/80 dark:text-sky-200 dark:ring-sky-700"
                        : "text-slate-600 hover:bg-white/70 dark:text-slate-300 dark:hover:bg-slate-700/60"
                    }`}
                  >
                    💙 Mate
                    <div className="mt-0.5 text-[10px] font-bold opacity-80">
                      SNS 홍보 작성
                    </div>
                  </button>
                </div>

                {roleTab === "safe" && (
                  <ReplyWorkspace
                    industryMode={industryMode}
                    storeProfile={activeProfile}
                    activeQueueItem={activeQueueItem}
                    onClearActiveQueueItem={() => setActiveQueueItem(null)}
                    onCompleteQueueItem={handleCompleteQueueItem}
                    onRecordQaLog={handleRecordQaLog}
                    onOneTapCopySaved={handleOneTapCopySaved}
                    onOpenQueue={() => setQueueOpen(true)}
                    pendingQueueCount={pendingQueueCount}
                  />
                )}

                {roleTab === "joy" && (
                  <JoyReviewTab
                    industryMode={industryMode}
                    storeProfile={activeProfile}
                    onOneTapCopySaved={handleOneTapCopySaved}
                  />
                )}

                {roleTab === "mate" && (
                  <MatePromoTab
                    industryMode={industryMode}
                    storeProfile={activeProfile}
                    onOneTapCopySaved={handleOneTapCopySaved}
                  />
                )}
              </>
            )}

            {bottomSection === "setup" && (
              <StoreSetupWizard
                profile={ptProfile}
                onSaveProfile={handleSaveProfile}
                onGoToReply={() => {
                  setIndustryMode("pt");
                  setBottomSection("assistant");
                  setRoleTab("safe");
                }}
              />
            )}

            {bottomSection === "analytics" && (
              <QaAnalyticsView
                logs={qaLogs}
                onDeleteLog={handleDeleteQaLog}
                onClearLogs={handleClearQaLogs}
                onGoToReply={() => {
                  setBottomSection("assistant");
                  setRoleTab("safe");
                }}
              />
            )}
          </div>
        )}
      </main>

      {/* 하단 반투명 글래스 내비게이션 */}
      <nav
        aria-label="하단 메인 탭"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200/60 bg-white/85 backdrop-blur-md dark:border-slate-700/70 dark:bg-slate-900/85"
      >
        <div className="mx-auto grid max-w-lg grid-cols-3">
          <button
            type="button"
            onClick={() => setBottomSection("assistant")}
            className={`flex min-h-[64px] flex-col items-center justify-center gap-1 px-1 py-2 text-xs font-bold transition ${
              bottomSection === "assistant"
                ? "text-[#0F172A] dark:text-[#F8FAFC]"
                : "text-slate-400 hover:text-slate-700 dark:text-slate-500 dark:hover:text-slate-200"
            }`}
          >
            <MessageSquareText
              className={`h-5 w-5 ${
                bottomSection === "assistant"
                  ? "text-[#10B981]"
                  : "text-slate-400 dark:text-slate-500"
              }`}
            />
            <span>J·S·M 비서</span>
          </button>

          <button
            type="button"
            onClick={() => setBottomSection("setup")}
            className={`flex min-h-[64px] flex-col items-center justify-center gap-1 px-1 py-2 text-xs font-bold transition ${
              bottomSection === "setup"
                ? "text-[#0F172A] dark:text-[#F8FAFC]"
                : "text-slate-400 hover:text-slate-700 dark:text-slate-500 dark:hover:text-slate-200"
            }`}
          >
            <Building2
              className={`h-5 w-5 ${
                bottomSection === "setup"
                  ? "text-[#10B981]"
                  : "text-slate-400 dark:text-slate-500"
              }`}
            />
            <span>매장 정보 설정</span>
          </button>

          <button
            type="button"
            onClick={() => setBottomSection("analytics")}
            className={`flex min-h-[64px] flex-col items-center justify-center gap-1 px-1 py-2 text-xs font-bold transition ${
              bottomSection === "analytics"
                ? "text-[#0F172A] dark:text-[#F8FAFC]"
                : "text-slate-400 hover:text-slate-700 dark:text-slate-500 dark:hover:text-slate-200"
            }`}
          >
            <BarChart3
              className={`h-5 w-5 ${
                bottomSection === "analytics"
                  ? "text-[#10B981]"
                  : "text-slate-400 dark:text-slate-500"
              }`}
            />
            <span>검증·수정 기록 ({qaLogs.length})</span>
          </button>
        </div>
      </nav>

      {/* 수업 중 대기열(큐) 드로어 */}
      <QuickQueueDrawer
        isOpen={queueOpen}
        onClose={() => setQueueOpen(false)}
        items={queueItems}
        onUpdateItems={handleUpdateQueue}
        onSelectForReply={(item) => {
          setActiveQueueItem(item);
          setBottomSection("assistant");
          setRoleTab("safe");
          setIndustryMode("pt");
        }}
      />
    </div>
  );
}

export default function WorkspacePage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-transparent text-sm font-semibold text-slate-500">
          상담 비서 화면을 준비하는 중...
        </div>
      }
    >
      <WorkspaceContent />
    </Suspense>
  );
}

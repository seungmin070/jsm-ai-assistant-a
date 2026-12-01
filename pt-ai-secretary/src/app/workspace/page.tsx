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
import ReplyWorkspace from "@/components/ReplyWorkspace";
import StoreSetupWizard from "@/components/StoreSetupWizard";
import QuickQueueDrawer from "@/components/QuickQueueDrawer";
import QaAnalyticsView from "@/components/QaAnalyticsView";
import {
  createDefaultStoreProfile,
  storeRepository,
  type QaLogEntry,
  type QueueItem,
  type StoreProfile,
} from "@/lib/storeStorage";

type ActiveTab = "reply" | "setup" | "analytics";

function WorkspaceContent() {
  const searchParams = useSearchParams();
  const initialTabParam = searchParams.get("tab");

  const [activeTab, setActiveTab] = useState<ActiveTab>("reply");
  const [hydrated, setHydrated] = useState(false);

  const [storeProfile, setStoreProfile] = useState<StoreProfile>(() =>
    createDefaultStoreProfile()
  );
  const [queueItems, setQueueItems] = useState<QueueItem[]>([]);
  const [qaLogs, setQaLogs] = useState<QaLogEntry[]>([]);
  const [activeQueueItem, setActiveQueueItem] = useState<QueueItem | null>(null);
  const [queueOpen, setQueueOpen] = useState(false);

  useEffect(() => {
    if (initialTabParam === "setup") setActiveTab("setup");
    else if (initialTabParam === "analytics") setActiveTab("analytics");
  }, [initialTabParam]);

  useEffect(() => {
    setStoreProfile(storeRepository.getStoreProfile());
    setQueueItems(storeRepository.getQueue());
    setQaLogs(storeRepository.getQaLogs());
    setHydrated(true);
  }, []);

  const handleSaveProfile = (next: StoreProfile) => {
    setStoreProfile(next);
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

  const handleClearQaLogs = () => {
    storeRepository.clearQaLogs();
    setQaLogs([]);
  };

  const pendingQueueCount = queueItems.filter(
    (i) => i.status !== "completed"
  ).length;

  return (
    <div className="min-h-screen bg-transparent">
      {/* 밝고 개방감 있는 반투명 화이트 글래스 상단 헤더 */}
      <header className="sticky top-0 z-30 border-b border-slate-200/60 bg-white/80 backdrop-blur-md">
        <div className="mx-auto flex max-w-lg items-center justify-between gap-2 px-4 py-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-emerald-200 bg-white shadow-2xs">
                <MascotS size={25} trackEyes={false} />
              </span>
              <span className="text-base font-extrabold tracking-tight text-[#0F172A]">
                J·S·M 비서
              </span>
              <span className="truncate rounded-full border border-emerald-200 bg-emerald-50/90 px-2.5 py-0.5 text-xs font-bold text-emerald-800">
                {hydrated ? storeProfile.shopName : "스튜디오"}
              </span>
            </div>
            <div className="mt-1 inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700">
              <span>🛡️ AI 안전 가드레일 작동 중</span>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              onClick={() => setQueueOpen(true)}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-200/80 bg-white/90 px-2.5 py-1.5 text-xs font-bold text-[#0F172A] shadow-2xs transition hover:bg-white"
            >
              <Inbox className="h-4 w-4 text-[#F59E0B]" />
              <span className="hidden sm:inline">수업 중 대기열(큐)</span>
              <span className="sm:hidden">대기열</span>
              {pendingQueueCount > 0 && (
                <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-[#F59E0B] px-1.5 text-[11px] font-extrabold text-white">
                  {pendingQueueCount}
                </span>
              )}
            </button>

            <Link
              href="/"
              className="inline-flex min-h-[40px] items-center gap-1 rounded-xl border border-slate-200/80 bg-white/90 px-2.5 py-1.5 text-xs font-bold text-slate-600 shadow-2xs transition hover:bg-white hover:text-[#0F172A]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              홈으로
            </Link>
          </div>
        </div>
      </header>

      {/* 모바일 퍼스트 앱 카드 컨테이너 (투명 배경으로 J·S·M 라이브 배경화면 투과) */}
      <main className="mx-auto max-w-lg px-4 pb-24 pt-4">
        {!hydrated ? (
          <div className="rounded-2xl border border-white/80 bg-white/85 p-8 text-center text-base text-slate-400 shadow-sm backdrop-blur-md">
            스튜디오 데이터를 불러오는 중...
          </div>
        ) : (
          <>
            {activeTab === "reply" && (
              <ReplyWorkspace
                storeProfile={storeProfile}
                activeQueueItem={activeQueueItem}
                onClearActiveQueueItem={() => setActiveQueueItem(null)}
                onCompleteQueueItem={handleCompleteQueueItem}
                onRecordQaLog={handleRecordQaLog}
                onOpenQueue={() => setQueueOpen(true)}
                pendingQueueCount={pendingQueueCount}
              />
            )}

            {activeTab === "setup" && (
              <StoreSetupWizard
                profile={storeProfile}
                onSaveProfile={handleSaveProfile}
                onGoToReply={() => setActiveTab("reply")}
              />
            )}

            {activeTab === "analytics" && (
              <QaAnalyticsView
                logs={qaLogs}
                onClearLogs={handleClearQaLogs}
                onGoToReply={() => setActiveTab("reply")}
              />
            )}
          </>
        )}
      </main>

      {/* 하단 반투명 화이트 글래스 탭 3개 */}
      <nav
        aria-label="하단 메인 탭"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200/60 bg-white/85 backdrop-blur-md"
      >
        <div className="mx-auto grid max-w-lg grid-cols-3">
          <button
            type="button"
            onClick={() => setActiveTab("reply")}
            className={`flex min-h-[64px] flex-col items-center justify-center gap-1 px-1 py-2 text-xs font-bold transition ${
              activeTab === "reply"
                ? "text-[#0F172A]"
                : "text-slate-400 hover:text-slate-700"
            }`}
          >
            <MessageSquareText
              className={`h-5 w-5 ${
                activeTab === "reply" ? "text-[#10B981]" : "text-slate-400"
              }`}
            />
            <span>상담 응대</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("setup")}
            className={`flex min-h-[64px] flex-col items-center justify-center gap-1 px-1 py-2 text-xs font-bold transition ${
              activeTab === "setup"
                ? "text-[#0F172A]"
                : "text-slate-400 hover:text-slate-700"
            }`}
          >
            <Building2
              className={`h-5 w-5 ${
                activeTab === "setup" ? "text-[#10B981]" : "text-slate-400"
              }`}
            />
            <span>매장 정보 설정</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("analytics")}
            className={`flex min-h-[64px] flex-col items-center justify-center gap-1 px-1 py-2 text-xs font-bold transition ${
              activeTab === "analytics"
                ? "text-[#0F172A]"
                : "text-slate-400 hover:text-slate-700"
            }`}
          >
            <BarChart3
              className={`h-5 w-5 ${
                activeTab === "analytics" ? "text-[#10B981]" : "text-slate-400"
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
          setActiveTab("reply");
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

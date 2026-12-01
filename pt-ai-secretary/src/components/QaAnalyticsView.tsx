"use client";

import React, { useMemo, useState } from "react";
import {
  BarChart3,
  CheckCircle2,
  Clock,
  FileSpreadsheet,
  Lock,
  Sparkles,
  Trash2,
  X,
  ArrowLeftRight,
} from "lucide-react";
import {
  DEFAULT_BASELINE_MANUAL_SECONDS,
  type QaLogEntry,
  type TrafficLightLevel,
} from "@/lib/storeStorage";

interface QaAnalyticsViewProps {
  logs: QaLogEntry[];
  onClearLogs: () => void;
  onGoToReply: () => void;
}

function formatDuration(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  if (m === 0) return `${s}초`;
  return `${m}분 ${s}초`;
}

const TRAFFIC_PILL: Record<TrafficLightLevel, string> = {
  green: "🟢 매장규정 일치",
  yellow: "🟡 미등록 정보 확인필요",
  red: "🔴 통증·의료 안내적용",
};

function escapeCsvCell(value: string | number): string {
  const str = String(value ?? "");
  return `"${str.replace(/"/g, '""')}"`;
}

export default function QaAnalyticsView({
  logs,
  onClearLogs,
  onGoToReply,
}: QaAnalyticsViewProps) {
  const [selectedLog, setSelectedLog] = useState<QaLogEntry | null>(null);

  const stats = useMemo(() => {
    if (logs.length === 0) {
      return {
        totalCount: 0,
        zeroEditPassRate: 0,
        avgEditRate: 0,
        avgActualSec: 0,
        avgSavedSec: 0,
        avgReductionPercent: 0,
        totalSavedSec: 0,
        zeroEditCount: 0,
        minorEditCount: 0,
        majorEditCount: 0,
        totalPiiMasked: 0,
        guardrailTriggeredCount: 0,
      };
    }

    const totalCount = logs.length;
    const sumEdit = logs.reduce((acc, l) => acc + l.editRatePercent, 0);
    const sumActual = logs.reduce((acc, l) => acc + l.actualSeconds, 0);
    const sumSaved = logs.reduce(
      (acc, l) =>
        acc + Math.max(0, DEFAULT_BASELINE_MANUAL_SECONDS - l.actualSeconds),
      0
    );
    const totalPiiMasked = logs.reduce((acc, l) => acc + l.piiMaskedCount, 0);
    const guardrailTriggeredCount = logs.filter(
      (l) => l.guardrailFlags.length > 0
    ).length;

    const zeroEditCount = logs.filter((l) => l.editRatePercent === 0).length;
    const minorEditCount = logs.filter(
      (l) => l.editRatePercent > 0 && l.editRatePercent <= 20
    ).length;
    const majorEditCount = logs.filter((l) => l.editRatePercent > 20).length;

    const avgActualSec = Math.round(sumActual / totalCount);
    const avgSavedSec = Math.round(sumSaved / totalCount);
    const avgReductionPercent = Math.max(
      0,
      Math.round(
        ((DEFAULT_BASELINE_MANUAL_SECONDS - avgActualSec) /
          DEFAULT_BASELINE_MANUAL_SECONDS) *
          100
      )
    );

    return {
      totalCount,
      zeroEditPassRate: Math.round((zeroEditCount / totalCount) * 100),
      avgEditRate: Math.round(sumEdit / totalCount),
      avgActualSec,
      avgSavedSec,
      avgReductionPercent,
      totalSavedSec: sumSaved,
      zeroEditCount,
      minorEditCount,
      majorEditCount,
      totalPiiMasked,
      guardrailTriggeredCount,
    };
  }, [logs]);

  const handleDownloadCsv = () => {
    const headers = [
      "일시",
      "유입채널",
      "상담단계",
      "안전신호등",
      "개인정보마스킹(건)",
      "AI원본대비수정률(%)",
      "응대소요시간(초)",
      "기존수기4분대비절감시간(초)",
      "문의요약",
      "AI최초생성초안",
      "대표자최종수정본",
    ];

    const rows = logs.map((l) => {
      const savedFrom4Min = Math.max(
        0,
        DEFAULT_BASELINE_MANUAL_SECONDS - l.actualSeconds
      );
      return [
        new Date(l.createdAt).toLocaleString("ko-KR"),
        l.channel,
        l.stage ?? "",
        l.trafficLight ? TRAFFIC_PILL[l.trafficLight] : "",
        l.piiMaskedCount,
        l.editRatePercent,
        l.actualSeconds,
        savedFrom4Min,
        l.inquiryPreview,
        l.aiDraft,
        l.finalReply,
      ]
        .map(escapeCsvCell)
        .join(",");
    });

    const csvContent = `\uFEFF${headers.map(escapeCsvCell).join(",")}\n${rows.join(
      "\n"
    )}`;
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `pt-ai-secretary-qa-logs-${new Date()
      .toISOString()
      .slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4">
      {/* 대시보드 헤더 */}
      <section className="rounded-2xl border border-white/80 bg-white/85 p-4 shadow-sm ring-1 ring-slate-200/50 backdrop-blur-md">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-[#0F172A]">
              <BarChart3 className="h-3.5 w-3.5 text-[#10B981]" />
              현장 실증 지표 대시보드
            </span>
            <h2 className="mt-2 text-lg font-extrabold text-[#0F172A]">
              AI 원본 대비 수정률 & 응대 시간 단축 검증
            </h2>
            <p className="mt-0.5 text-sm text-slate-600">
              기존 수기 응대 4분(240초) 기준으로 절감 시간과 AI 무수정 통과율을 자동 계산합니다.
            </p>
          </div>

          {logs.length > 0 && (
            <div className="flex w-full flex-wrap gap-2 sm:w-auto">
              <button
                type="button"
                onClick={handleDownloadCsv}
                className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#0F172A] px-3.5 py-2 text-xs font-extrabold text-white transition hover:bg-slate-800 sm:flex-initial"
              >
                <FileSpreadsheet className="h-4 w-4 text-[#10B981]" />
                CSV 파일 다운로드
              </button>
              <button
                type="button"
                onClick={onClearLogs}
                className="inline-flex min-h-[44px] items-center justify-center gap-1 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-bold text-rose-700 hover:bg-rose-100"
              >
                <Trash2 className="h-3.5 w-3.5" />
                초기화
              </button>
            </div>
          )}
        </div>
      </section>

      {/* 상단 요약 카드 3개: ① 총 응대 건수 ② AI 무수정 통과율(%) ③ 평균 응대 시간 단축률 */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="rounded-2xl border border-white/80 bg-white/85 p-4 shadow-sm ring-1 ring-slate-200/50 backdrop-blur-md">
          <div className="flex items-center gap-1.5 text-xs font-bold text-slate-500">
            <CheckCircle2 className="h-4 w-4 text-[#0F172A]" />
            ① 총 응대 건수
          </div>
          <div className="mt-2 text-2xl font-extrabold text-[#0F172A]">
            {stats.totalCount}건
          </div>
          <div className="mt-1 text-xs font-medium text-slate-500">
            누적 절감 {formatDuration(stats.totalSavedSec)} · PII 가림{" "}
            {stats.totalPiiMasked}건
          </div>
        </div>

        <div className="rounded-2xl border border-white/80 bg-white/85 p-4 shadow-sm ring-1 ring-slate-200/50 backdrop-blur-md">
          <div className="flex items-center gap-1.5 text-xs font-bold text-slate-500">
            <Sparkles className="h-4 w-4 text-[#10B981]" />
            ② AI 무수정 통과율
          </div>
          <div className="mt-2 text-2xl font-extrabold text-[#10B981]">
            {stats.zeroEditPassRate}%
          </div>
          <div className="mt-1 text-xs font-medium text-slate-500">
            무수정 {stats.zeroEditCount}/{stats.totalCount}건 · 평균 수정률{" "}
            {stats.avgEditRate}%
          </div>
        </div>

        <div className="rounded-2xl border border-white/80 bg-white/85 p-4 shadow-sm ring-1 ring-slate-200/50 backdrop-blur-md">
          <div className="flex items-center gap-1.5 text-xs font-bold text-slate-500">
            <Clock className="h-4 w-4 text-[#F59E0B]" />
            ③ 평균 응대 시간 단축률
          </div>
          <div className="mt-2 text-2xl font-extrabold text-[#0F172A]">
            {stats.avgReductionPercent}%
          </div>
          <div className="mt-1 text-xs font-semibold text-emerald-700">
            {stats.totalCount > 0
              ? `평균 ${stats.avgActualSec}초 소요 (4분 대비 ${formatDuration(
                  stats.avgSavedSec
                )} 절감)`
              : "기존 수기 4분(240초) 기준"}
          </div>
        </div>
      </div>

      {/* 수정률 분포 막대 */}
      {logs.length > 0 && (
        <section className="rounded-2xl border border-white/80 bg-white/85 p-4 shadow-sm ring-1 ring-slate-200/50 backdrop-blur-md">
          <h3 className="text-sm font-extrabold text-[#0F172A]">
            AI 원본 대비 수정률 분포
          </h3>
          <div className="mt-3 space-y-2.5 text-xs">
            {[
              {
                label: "무수정 통과 (수정률 0%)",
                count: stats.zeroEditCount,
                color: "bg-[#10B981]",
              },
              {
                label: "소폭 수정 (1~20%)",
                count: stats.minorEditCount,
                color: "bg-emerald-400",
              },
              {
                label: "직접 수정 (20% 초과)",
                count: stats.majorEditCount,
                color: "bg-[#F59E0B]",
              },
            ].map((row) => {
              const pct =
                stats.totalCount > 0
                  ? Math.round((row.count / stats.totalCount) * 100)
                  : 0;
              return (
                <div key={row.label}>
                  <div className="mb-1 flex justify-between font-semibold text-slate-700">
                    <span>{row.label}</span>
                    <span>
                      {row.count}건 ({pct}%)
                    </span>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className={`h-full rounded-full ${row.color}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* 개별 응대 내역 리스트 (클릭 시 나란히 비교 모달 오픈) */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-extrabold text-[#0F172A]">
            개별 검증 기록 ({logs.length})
          </h3>
          {logs.length > 0 && (
            <span className="text-xs font-medium text-slate-500">
              항목을 누르면 초안·수정본 비교 모달이 열립니다
            </span>
          )}
        </div>

        {logs.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-6 text-center">
            <p className="text-base font-bold text-slate-700">
              아직 검증 기록이 없습니다.
            </p>
            <p className="mt-1 text-sm text-slate-500">
              상담 응대 탭에서 &ldquo;✅ 검수 완료 & 카톡용 복사&rdquo;를 누르면 자동 저장됩니다.
            </p>
            <button
              type="button"
              onClick={onGoToReply}
              className="mt-4 inline-flex min-h-[52px] items-center justify-center rounded-2xl bg-[#10B981] px-5 py-3 text-base font-extrabold text-white hover:bg-emerald-600"
            >
              상담 응대 바로 해보기
            </button>
          </div>
        ) : (
          logs.map((log) => {
            const savedFrom4Min = Math.max(
              0,
              DEFAULT_BASELINE_MANUAL_SECONDS - log.actualSeconds
            );
            return (
              <button
                key={log.id}
                type="button"
                onClick={() => setSelectedLog(log)}
                className="w-full rounded-2xl border border-slate-200 bg-white p-4 text-left shadow-2xs transition hover:border-[#0F172A]/40 hover:bg-slate-50/40"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {log.stage && (
                      <span className="rounded-lg bg-[#0F172A] px-2 py-0.5 text-xs font-bold text-white">
                        {log.stage}
                      </span>
                    )}
                    <span className="rounded-lg bg-slate-100 px-2 py-0.5 text-xs font-bold text-slate-700">
                      {log.channel}
                    </span>
                    <span
                      className={`rounded-lg px-2 py-0.5 text-xs font-bold ${
                        log.editRatePercent === 0
                          ? "bg-emerald-50 text-emerald-700"
                          : log.editRatePercent <= 20
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-amber-50 text-amber-800"
                      }`}
                    >
                      수정률 {log.editRatePercent}%
                    </span>
                    <span className="rounded-lg bg-slate-50 px-2 py-0.5 text-xs font-semibold text-slate-600">
                      {log.actualSeconds}초 소요 · {savedFrom4Min}초 절감
                    </span>
                    {log.piiMaskedCount > 0 && (
                      <span className="inline-flex items-center gap-0.5 rounded-lg bg-amber-50 px-2 py-0.5 text-xs font-bold text-amber-800">
                        <Lock className="h-3 w-3" />
                        PII {log.piiMaskedCount}건
                      </span>
                    )}
                  </div>
                  <span className="text-xs text-slate-400">
                    {new Date(log.createdAt).toLocaleString("ko-KR", {
                      month: "short",
                      day: "numeric",
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </span>
                </div>

                {log.trafficLight && (
                  <div className="mt-2 text-xs font-bold text-slate-700">
                    {TRAFFIC_PILL[log.trafficLight]}
                  </div>
                )}

                <p className="mt-1.5 line-clamp-2 text-sm text-slate-600">
                  {log.inquiryPreview}
                </p>

                <div className="mt-2.5 inline-flex items-center gap-1.5 text-xs font-extrabold text-[#10B981]">
                  <ArrowLeftRight className="h-3.5 w-3.5" />
                  AI 초안 vs 최종 수정본 나란히 비교하기 →
                </div>
              </button>
            );
          })
        )}
      </section>

      {/* 나란히 비교 모달 */}
      {selectedLog && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F172A]/60 p-3 backdrop-blur-[1px]"
          role="dialog"
          aria-modal="true"
          aria-label="AI 최초 생성 초안과 대표자 최종 수정본 비교"
          onClick={() => setSelectedLog(null)}
        >
          <div
            className="flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between bg-[#0F172A] px-4 py-3.5 text-white">
              <div>
                <h3 className="text-base font-extrabold">
                  AI 최초 생성 초안 vs 대표자 최종 수정본
                </h3>
                <p className="mt-0.5 text-xs text-slate-300">
                  AI 원본 대비 수정률 {selectedLog.editRatePercent}% ·{" "}
                  {selectedLog.actualSeconds}초 소요 (4분 대비{" "}
                  {Math.max(
                    0,
                    DEFAULT_BASELINE_MANUAL_SECONDS - selectedLog.actualSeconds
                  )}
                  초 절감)
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedLog(null)}
                aria-label="비교 모달 닫기"
                className="rounded-xl p-2 text-slate-300 hover:bg-white/10 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4">
              <div className="mb-3 flex flex-wrap items-center gap-2 text-xs">
                {selectedLog.stage && (
                  <span className="rounded-lg bg-slate-100 px-2.5 py-1 font-bold text-[#0F172A]">
                    {selectedLog.stage}
                  </span>
                )}
                <span className="rounded-lg bg-slate-100 px-2.5 py-1 font-bold text-slate-700">
                  {selectedLog.channel}
                </span>
                {selectedLog.trafficLight && (
                  <span className="rounded-lg bg-slate-100 px-2.5 py-1 font-bold text-slate-800">
                    {TRAFFIC_PILL[selectedLog.trafficLight]}
                  </span>
                )}
              </div>

              <div className="mb-4 rounded-xl border border-slate-200 bg-[#F8FAFC] p-3 text-sm text-slate-700">
                <span className="font-bold text-[#0F172A]">고객 문의 요약: </span>
                {selectedLog.inquiryPreview}
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="rounded-2xl border border-slate-200 bg-[#F8FAFC] p-3.5">
                  <div className="mb-2 flex items-center justify-between">
                    <span className="text-xs font-extrabold text-slate-600">
                      AI 최초 생성 초안
                    </span>
                    <span className="rounded-md bg-white px-2 py-0.5 text-[11px] font-semibold text-slate-500 ring-1 ring-slate-200">
                      원본
                    </span>
                  </div>
                  <pre className="whitespace-pre-wrap font-sans text-sm leading-relaxed text-slate-700">
                    {selectedLog.aiDraft}
                  </pre>
                </div>

                <div className="rounded-2xl border border-emerald-200 bg-emerald-50/50 p-3.5">
                  <div className="mb-2 flex items-center justify-between">
                    <span className="text-xs font-extrabold text-emerald-900">
                      대표자 최종 수정본
                    </span>
                    <span className="rounded-md bg-white px-2 py-0.5 text-[11px] font-bold text-[#10B981] ring-1 ring-emerald-200">
                      수정률 {selectedLog.editRatePercent}%
                    </span>
                  </div>
                  <pre className="whitespace-pre-wrap font-sans text-sm leading-relaxed text-slate-900">
                    {selectedLog.finalReply}
                  </pre>
                </div>
              </div>
            </div>

            <div className="border-t border-slate-200 bg-white p-3.5">
              <button
                type="button"
                onClick={() => setSelectedLog(null)}
                className="flex min-h-[48px] w-full items-center justify-center rounded-xl bg-[#0F172A] text-sm font-extrabold text-white hover:bg-slate-800"
              >
                닫기
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

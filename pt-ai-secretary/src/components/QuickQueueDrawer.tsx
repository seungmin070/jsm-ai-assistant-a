"use client";

import React, { useState } from "react";
import {
  Clock,
  Inbox,
  Plus,
  Trash2,
  X,
  ArrowUpRight,
  AlertCircle,
  CheckCircle2,
  RotateCcw,
} from "lucide-react";
import { maskPII } from "@/lib/piiMasker";
import {
  CONSULTATION_STAGES,
  createSampleQueueItems,
  type ConsultationStage,
  type InquiryChannel,
  type QueueItem,
} from "@/lib/storeStorage";

interface QuickQueueDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  items: QueueItem[];
  onUpdateItems: (items: QueueItem[]) => void;
  onSelectForReply: (item: QueueItem) => void;
}

const CHANNELS: InquiryChannel[] = [
  "카카오톡",
  "네이버 톡톡",
  "인스타 DM",
  "문자/전화",
];

function formatRelativeTime(iso: string): string {
  const diffMin = Math.max(
    0,
    Math.round((Date.now() - new Date(iso).getTime()) / 60000)
  );
  if (diffMin < 1) return "방금 전";
  if (diffMin < 60) return `${diffMin}분 전`;
  const hours = Math.floor(diffMin / 60);
  return `${hours}시간 전`;
}

export default function QuickQueueDrawer({
  isOpen,
  onClose,
  items,
  onUpdateItems,
  onSelectForReply,
}: QuickQueueDrawerProps) {
  const [channel, setChannel] = useState<InquiryChannel>("카카오톡");
  const [stage, setStage] = useState<ConsultationStage>("첫 문의");
  const [customerLabel, setCustomerLabel] = useState("");
  const [rawInquiry, setRawInquiry] = useState("");
  const [urgent, setUrgent] = useState(false);

  if (!isOpen) return null;

  const pendingItems = items.filter((i) => i.status !== "completed");
  const completedItems = items.filter((i) => i.status === "completed");

  const handleAddItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!rawInquiry.trim()) return;
    const now = new Date();
    const defaultLabel = `${String(now.getHours()).padStart(2, "0")}:${String(
      now.getMinutes()
    ).padStart(2, "0")} 수업 중 도착`;

    const nextItem: QueueItem = {
      id: `q-${Date.now()}`,
      channel,
      stage,
      customerLabel: customerLabel.trim() || defaultLabel,
      rawInquiry: rawInquiry.trim(),
      receivedAt: now.toISOString(),
      status: "pending",
      priority: urgent ? "urgent" : "normal",
    };

    onUpdateItems([nextItem, ...items]);
    setRawInquiry("");
    setCustomerLabel("");
    setUrgent(false);
  };

  const handleDelete = (id: string) => {
    onUpdateItems(items.filter((i) => i.id !== id));
  };

  const handleRestoreSamples = () => {
    const samples = createSampleQueueItems();
    onUpdateItems([...samples, ...items]);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#0F172A]/50 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-label="수업 중 대기열(큐)"
    >
      <div className="flex h-full w-full max-w-md flex-col bg-[#F8FAFC] shadow-2xl">
        {/* 헤더 */}
        <div className="flex items-center justify-between bg-[#0F172A] px-4 py-4 text-white">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#F59E0B] text-white">
              <Inbox className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-extrabold">수업 중 대기열(큐)</h2>
              <p className="text-xs text-slate-300">
                수업 사이 빠르게 메모해 두고 순서대로 클릭해 답장하세요.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="닫기"
            className="rounded-xl p-2 text-slate-300 hover:bg-white/10 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* 빠른 메모 등록 폼 */}
        <form
          onSubmit={handleAddItem}
          className="border-b border-slate-200 bg-white p-4"
        >
          <div className="flex flex-wrap gap-1.5">
            {CHANNELS.map((ch) => (
              <button
                key={ch}
                type="button"
                onClick={() => setChannel(ch)}
                className={`rounded-lg px-2.5 py-1.5 text-xs font-bold transition ${
                  channel === ch
                    ? "bg-[#0F172A] text-white"
                    : "border border-slate-200 bg-[#F8FAFC] text-slate-600"
                }`}
              >
                {ch}
              </button>
            ))}
          </div>

          <div className="mt-2 flex gap-2">
            <select
              value={stage}
              onChange={(e) => setStage(e.target.value as ConsultationStage)}
              className="min-h-[42px] rounded-xl border border-slate-300 bg-white px-2.5 text-xs font-semibold text-slate-700"
            >
              {CONSULTATION_STAGES.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
            <input
              type="text"
              value={customerLabel}
              onChange={(e) => setCustomerLabel(e.target.value)}
              placeholder="메모 라벨 (예: 16시 수업 중)"
              className="min-h-[42px] w-full rounded-xl border border-slate-300 bg-white px-3 text-sm"
            />
            <button
              type="button"
              onClick={() => setUrgent((v) => !v)}
              className={`shrink-0 rounded-xl border px-3 text-xs font-bold ${
                urgent
                  ? "border-rose-300 bg-rose-50 text-rose-700"
                  : "border-slate-200 bg-[#F8FAFC] text-slate-500"
              }`}
            >
              긴급
            </button>
          </div>

          <textarea
            value={rawInquiry}
            onChange={(e) => setRawInquiry(e.target.value)}
            rows={2}
            placeholder="수업 중 도착한 문의를 그대로 붙여넣어 대기열에 담기..."
            className="mt-2 w-full rounded-xl border border-slate-300 bg-white p-3 text-base text-slate-900 placeholder:text-slate-400 focus:border-[#0F172A] focus:outline-none"
          />

          <div className="mt-2.5 flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={handleRestoreSamples}
              className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-[#0F172A]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              샘플 3건 불러오기
            </button>
            <button
              type="submit"
              className="inline-flex min-h-[46px] items-center gap-1.5 rounded-xl bg-[#10B981] px-4 py-2 text-sm font-extrabold text-white hover:bg-emerald-600"
            >
              <Plus className="h-4 w-4" />
              대기열에 저장
            </button>
          </div>
        </form>

        {/* 대기 목록 */}
        <div className="flex-1 space-y-4 overflow-y-auto p-4">
          <div>
            <div className="mb-2 text-sm font-extrabold text-[#0F172A]">
              답변 대기 중 ({pendingItems.length})
            </div>

            {pendingItems.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-6 text-center text-sm text-slate-400">
                대기 중인 문의가 없습니다.
              </div>
            ) : (
              <div className="space-y-3">
                {pendingItems.map((item) => {
                  const masked = maskPII(item.rawInquiry);
                  return (
                    <div
                      key={item.id}
                      className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-2xs"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="rounded-lg bg-slate-100 px-2 py-0.5 text-xs font-bold text-[#0F172A]">
                            {item.channel}
                          </span>
                          {item.stage && (
                            <span className="rounded-lg bg-emerald-50 px-2 py-0.5 text-xs font-bold text-emerald-800">
                              {item.stage}
                            </span>
                          )}
                          {item.priority === "urgent" && (
                            <span className="inline-flex items-center gap-0.5 rounded-lg bg-rose-50 px-2 py-0.5 text-xs font-bold text-rose-700">
                              <AlertCircle className="h-3 w-3" />
                              긴급
                            </span>
                          )}
                        </div>
                        <span className="inline-flex items-center gap-1 text-xs text-slate-400">
                          <Clock className="h-3.5 w-3.5" />
                          {formatRelativeTime(item.receivedAt)}
                        </span>
                      </div>

                      <div className="mt-1.5 text-sm font-bold text-slate-800">
                        {item.customerLabel}
                      </div>

                      <p className="mt-1.5 line-clamp-3 text-sm leading-relaxed text-slate-600">
                        {masked.maskedText}
                      </p>

                      <div className="mt-3 flex items-center justify-between gap-2 border-t border-slate-100 pt-2.5">
                        <button
                          type="button"
                          onClick={() => handleDelete(item.id)}
                          aria-label="대기열 항목 삭제"
                          className="inline-flex h-[44px] w-[44px] items-center justify-center rounded-xl border border-slate-200 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            onSelectForReply(item);
                            onClose();
                          }}
                          className="inline-flex min-h-[46px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#0F172A] px-3 py-2 text-sm font-extrabold text-white hover:bg-slate-800"
                        >
                          이 문의 답변 생성하기
                          <ArrowUpRight className="h-4 w-4 text-[#10B981]" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {completedItems.length > 0 && (
            <div>
              <div className="mb-2 text-xs font-bold text-slate-500">
                완료됨 ({completedItems.length})
              </div>
              <div className="space-y-2">
                {completedItems.slice(0, 5).map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-500"
                  >
                    <div className="flex items-center gap-1.5 truncate">
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-[#10B981]" />
                      <span className="font-semibold">{item.channel}</span>
                      <span className="truncate">{item.customerLabel}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDelete(item.id)}
                      className="text-slate-400 hover:text-rose-600"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

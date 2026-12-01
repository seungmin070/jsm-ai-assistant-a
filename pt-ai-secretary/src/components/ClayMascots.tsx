"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  AnimatePresence,
  motion,
  motionValue,
  useInView,
  useSpring,
  useTransform,
} from "framer-motion";

const SPRING_PHYSICS = { stiffness: 180, damping: 18, mass: 0.8 } as const;

// React 리렌더링 제로(0%)를 위한 모듈 단위 공유 MotionValue (데스크톱 전용)
const pointerNormX = motionValue(0);
const pointerNormY = motionValue(0);
let listenerCount = 0;

function handleGlobalPointerMove(e: PointerEvent) {
  const w = window.innerWidth || 1;
  const h = window.innerHeight || 1;
  pointerNormX.set(Math.max(-1, Math.min(1, (e.clientX / w) * 2 - 1)));
  pointerNormY.set(Math.max(-1, Math.min(1, (e.clientY / h) * 2 - 1)));
}

function useDesktopEyeTracking(enabled: boolean) {
  useEffect(() => {
    if (!enabled || typeof window === "undefined") return;
    const isDesktop = window.matchMedia(
      "(min-width: 768px) and (pointer: fine)"
    ).matches;
    if (!isDesktop) return;

    if (listenerCount === 0) {
      window.addEventListener("pointermove", handleGlobalPointerMove, {
        passive: true,
      });
    }
    listenerCount += 1;

    return () => {
      listenerCount = Math.max(0, listenerCount - 1);
      if (listenerCount === 0) {
        window.removeEventListener("pointermove", handleGlobalPointerMove);
      }
    };
  }, [enabled]);

  const smoothX = useSpring(pointerNormX, SPRING_PHYSICS);
  const smoothY = useSpring(pointerNormY, SPRING_PHYSICS);
  const eyeX = useTransform(smoothX, [-1, 1], [-2.5, 2.5]);
  const eyeY = useTransform(smoothY, [-1, 1], [-2.0, 2.0]);

  return { eyeX, eyeY };
}

interface MascotProps {
  size?: number;
  className?: string;
  trackEyes?: boolean;
  interactive?: boolean;
  bubbleText?: string;
  animateFloat?: boolean;
  floatDelay?: number;
  floatDistance?: number;
  stepX?: number;
  floatDuration?: number;
}

const DEFAULT_BUBBLES: Record<"J" | "S" | "M", string> = {
  J: "리뷰 답글 완료!",
  S: "24시간 안전 응대 중!",
  M: "인스타 홍보 완성!",
};

function InteractiveMascotShell({
  variant,
  bubbleText,
  interactive,
  animateFloat,
  floatDelay = 0,
  floatDistance = 8,
  stepX = 0,
  floatDuration = 4.2,
  children,
}: {
  variant: "J" | "S" | "M";
  bubbleText?: string;
  interactive?: boolean;
  animateFloat?: boolean;
  floatDelay?: number;
  floatDistance?: number;
  stepX?: number;
  floatDuration?: number;
  children: React.ReactNode;
}) {
  const ref = useRef<HTMLDivElement | null>(null);
  const inView = useInView(ref, { amount: 0.05 });
  const [hovered, setHovered] = useState(false);
  const [jumpKey, setJumpKey] = useState(0);
  const [pinnedBubble, setPinnedBubble] = useState(false);

  const label = bubbleText ?? DEFAULT_BUBBLES[variant];
  const showBubble = interactive && (hovered || pinnedBubble);

  const handleTap = () => {
    if (!interactive) return;
    setJumpKey((k) => k + 1);
    setPinnedBubble(true);
    window.setTimeout(() => setPinnedBubble(false), 1800);
  };

  const bubbleAccent =
    variant === "S"
      ? "border-emerald-200 bg-white text-emerald-900"
      : variant === "J"
        ? "border-amber-200 bg-white text-amber-900"
        : "border-sky-200 bg-white text-sky-900";

  return (
    <div
      ref={ref}
      className={`relative inline-flex flex-col items-center ${
        interactive ? "cursor-pointer select-none" : ""
      }`}
      onMouseEnter={() => interactive && setHovered(true)}
      onMouseLeave={() => interactive && setHovered(false)}
      onClick={handleTap}
    >
      <AnimatePresence>
        {showBubble && (
          <motion.div
            initial={{ opacity: 0, y: 6, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 4, scale: 0.92 }}
            transition={{ type: "spring", ...SPRING_PHYSICS }}
            className={`pointer-events-none absolute -top-9 z-30 whitespace-nowrap rounded-full border px-2.5 py-1 text-[11px] font-extrabold shadow-md ${bubbleAccent}`}
          >
            {label}
          </motion.div>
        )}
      </AnimatePresence>

      <motion.div
        key={jumpKey}
        animate={
          jumpKey > 0
            ? {
                y: [0, -16, 2, -6, 0],
                scaleX: [1, 0.92, 1.08, 0.98, 1],
                scaleY: [1, 1.08, 0.9, 1.03, 1],
              }
            : animateFloat && inView
              ? {
                  y: [0, -floatDistance, 0],
                  x: stepX ? [0, stepX, 0, -stepX, 0] : 0,
                  rotate: [-1.5, 1.5, -1.5],
                }
              : { y: 0, x: 0, rotate: 0 }
        }
        transition={
          jumpKey > 0
            ? { duration: 0.52, ease: "easeOut" }
            : {
                duration: floatDuration,
                repeat: animateFloat && inView ? Infinity : 0,
                ease: "easeInOut",
                delay: floatDelay,
              }
        }
        whileHover={
          interactive
            ? {
                y: -6,
                scaleX: 1.04,
                scaleY: 0.96,
                transition: { type: "spring", ...SPRING_PHYSICS },
              }
            : undefined
        }
        whileTap={interactive ? { scaleX: 1.1, scaleY: 0.88 } : undefined}
      >
        {children}
      </motion.div>
    </div>
  );
}

/**
 * 3D 매트 클레이 스타일 'S' 마스코트 (Safe / 에메랄드 민트 #10B981)
 * 무거운 SVG <filter> 없이 순수 다중 그라데이션으로 60fps 렌더링
 */
export function MascotS({
  size = 84,
  className = "",
  trackEyes = true,
  interactive = false,
  bubbleText,
  animateFloat = false,
  floatDelay = 0,
  floatDistance = 8,
  stepX = 0,
  floatDuration = 4.2,
}: MascotProps) {
  const { eyeX, eyeY } = useDesktopEyeTracking(trackEyes);

  const svg = (
    <svg
      width={size}
      height={size}
      viewBox="0 0 120 120"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label="J·S·M 마스코트 S (Safe)"
    >
      <defs>
        <radialGradient id="claySGrad" cx="34%" cy="26%" r="74%">
          <stop offset="0%" stopColor="#6EE7B7" />
          <stop offset="52%" stopColor="#10B981" />
          <stop offset="100%" stopColor="#047857" />
        </radialGradient>
      </defs>

      <ellipse cx="60" cy="110" rx="30" ry="5" fill="#0F172A" fillOpacity="0.09" />

      {/* 하단 3D 입체 음영 레이어 */}
      <path
        d="M84 38C84 25 72 18 58 18C41 18 30 27 30 40C30 54 43 59 59 63C74 67 81 72 81 81C81 90 72 95 60 95C49 95 41 90 38 82"
        stroke="#065F46"
        strokeOpacity="0.24"
        strokeWidth="26"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* 메인 클레이 바디 */}
      <path
        d="M84 35C84 22 72 15 58 15C41 15 30 24 30 37C30 51 43 56 59 60C74 64 81 69 81 78C81 87 72 92 60 92C49 92 41 87 38 79"
        stroke="url(#claySGrad)"
        strokeWidth="26"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* 매트 클레이 상단 소프트 하이라이트 */}
      <path
        d="M78 30C75 24 67 21 58 21C46 21 38 27 38 35"
        stroke="#A7F3D0"
        strokeOpacity="0.65"
        strokeWidth="5.5"
        strokeLinecap="round"
      />

      {/* 동그란 검은 눈 두 개 (MotionValue 커서 시선 추적) */}
      <motion.g style={trackEyes ? { x: eyeX, y: eyeY } : undefined}>
        <circle cx="49" cy="39" r="4.6" fill="#0F172A" />
        <circle cx="67" cy="39" r="4.6" fill="#0F172A" />
        <circle cx="47.4" cy="37.2" r="1.4" fill="#FFFFFF" />
        <circle cx="65.4" cy="37.2" r="1.4" fill="#FFFFFF" />
      </motion.g>
    </svg>
  );

  if (!interactive && !animateFloat) return svg;

  return (
    <InteractiveMascotShell
      variant="S"
      bubbleText={bubbleText}
      interactive={interactive}
      animateFloat={animateFloat}
      floatDelay={floatDelay}
      floatDistance={floatDistance}
      stepX={stepX}
      floatDuration={floatDuration}
    >
      {svg}
    </InteractiveMascotShell>
  );
}

/**
 * 3D 매트 클레이 스타일 'J' 마스코트 (Joy / 웜 옐로우 #FBBF24)
 */
export function MascotJ({
  size = 68,
  className = "",
  trackEyes = true,
  interactive = false,
  bubbleText,
  animateFloat = false,
  floatDelay = 0.4,
  floatDistance = 7,
  stepX = 0,
  floatDuration = 4.6,
}: MascotProps) {
  const { eyeX, eyeY } = useDesktopEyeTracking(trackEyes);

  const svg = (
    <svg
      width={size}
      height={size}
      viewBox="0 0 120 120"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label="J·S·M 마스코트 J (Joy)"
    >
      <defs>
        <radialGradient id="clayJGrad" cx="35%" cy="25%" r="75%">
          <stop offset="0%" stopColor="#FDE68A" />
          <stop offset="52%" stopColor="#FBBF24" />
          <stop offset="100%" stopColor="#D97706" />
        </radialGradient>
      </defs>

      <ellipse cx="60" cy="110" rx="26" ry="4.5" fill="#0F172A" fillOpacity="0.09" />

      <path
        d="M44 27H82M72 28V75C72 90 61 99 47 99C34 99 27 90 27 80"
        stroke="#92400E"
        strokeOpacity="0.2"
        strokeWidth="24"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M44 24H82"
        stroke="url(#clayJGrad)"
        strokeWidth="23"
        strokeLinecap="round"
      />
      <path
        d="M72 25V72C72 87 61 96 47 96C34 96 27 87 27 77"
        stroke="url(#clayJGrad)"
        strokeWidth="25"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M45 20H76"
        stroke="#FEF3C7"
        strokeOpacity="0.7"
        strokeWidth="5"
        strokeLinecap="round"
      />

      <motion.g style={trackEyes ? { x: eyeX, y: eyeY } : undefined}>
        <circle cx="63" cy="48" r="4.3" fill="#0F172A" />
        <circle cx="78" cy="48" r="4.3" fill="#0F172A" />
        <circle cx="61.6" cy="46.4" r="1.3" fill="#FFFFFF" />
        <circle cx="76.6" cy="46.4" r="1.3" fill="#FFFFFF" />
      </motion.g>
    </svg>
  );

  if (!interactive && !animateFloat) return svg;

  return (
    <InteractiveMascotShell
      variant="J"
      bubbleText={bubbleText}
      interactive={interactive}
      animateFloat={animateFloat}
      floatDelay={floatDelay}
      floatDistance={floatDistance}
      stepX={stepX}
      floatDuration={floatDuration}
    >
      {svg}
    </InteractiveMascotShell>
  );
}

/**
 * 3D 매트 클레이 스타일 'M' 마스코트 (Mate / 스카이 블루 #38BDF8)
 */
export function MascotM({
  size = 68,
  className = "",
  trackEyes = true,
  interactive = false,
  bubbleText,
  animateFloat = false,
  floatDelay = 0.8,
  floatDistance = 7,
  stepX = 0,
  floatDuration = 4.4,
}: MascotProps) {
  const { eyeX, eyeY } = useDesktopEyeTracking(trackEyes);

  const svg = (
    <svg
      width={size}
      height={size}
      viewBox="0 0 120 120"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label="J·S·M 마스코트 M (Mate)"
    >
      <defs>
        <radialGradient id="clayMGrad" cx="35%" cy="25%" r="75%">
          <stop offset="0%" stopColor="#BAE6FD" />
          <stop offset="52%" stopColor="#38BDF8" />
          <stop offset="100%" stopColor="#0284C7" />
        </radialGradient>
      </defs>

      <ellipse cx="60" cy="110" rx="33" ry="4.5" fill="#0F172A" fillOpacity="0.09" />

      <path
        d="M25 92V37C25 30 33 28 38 33L60 57L82 33C87 28 95 30 95 37V92"
        stroke="#075985"
        strokeOpacity="0.2"
        strokeWidth="25"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M25 89V34C25 27 33 25 38 30L60 54L82 30C87 25 95 27 95 34V89"
        stroke="url(#clayMGrad)"
        strokeWidth="25"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M31 29C35 28 40 31 45 36"
        stroke="#E0F2FE"
        strokeOpacity="0.7"
        strokeWidth="5"
        strokeLinecap="round"
      />

      <motion.g style={trackEyes ? { x: eyeX, y: eyeY } : undefined}>
        <circle cx="51" cy="66" r="4.3" fill="#0F172A" />
        <circle cx="69" cy="66" r="4.3" fill="#0F172A" />
        <circle cx="49.6" cy="64.4" r="1.3" fill="#FFFFFF" />
        <circle cx="67.6" cy="64.4" r="1.3" fill="#FFFFFF" />
      </motion.g>
    </svg>
  );

  if (!interactive && !animateFloat) return svg;

  return (
    <InteractiveMascotShell
      variant="M"
      bubbleText={bubbleText}
      interactive={interactive}
      animateFloat={animateFloat}
      floatDelay={floatDelay}
      floatDistance={floatDistance}
      stepX={stepX}
      floatDuration={floatDuration}
    >
      {svg}
    </InteractiveMascotShell>
  );
}

/**
 * 히어로 섹션용 J · S · M 3인조 스테이지 (둥실 유영 + 부드러운 좌우 스텝 + 클릭 점프)
 */
export function MascotTrioStage({ compact = false }: { compact?: boolean }) {
  return (
    <div
      className={`relative flex flex-col items-center ${
        compact ? "mt-6 lg:items-start" : "mx-auto mt-2 max-w-sm"
      }`}
    >
      <div className="relative z-10 flex items-end justify-center gap-2 sm:gap-4">
        <div className="-mb-1">
          <MascotJ
            size={compact ? 58 : 62}
            animateFloat
            interactive
            floatDelay={0.2}
            floatDistance={7}
            stepX={4}
            floatDuration={4.6}
          />
        </div>
        <div className="z-20">
          <MascotS
            size={compact ? 78 : 86}
            animateFloat
            interactive
            floatDelay={0}
            floatDistance={10}
            stepX={-3}
            floatDuration={4.1}
          />
        </div>
        <div className="-mb-1">
          <MascotM
            size={compact ? 58 : 62}
            animateFloat
            interactive
            floatDelay={0.6}
            floatDistance={7}
            stepX={-4}
            floatDuration={4.9}
          />
        </div>
      </div>

      {/* 부드러운 곡선 클레이 스테이지 */}
      <div className="relative -mt-3 h-6 w-64 rounded-[100%] border border-[#E5E7EB] bg-gradient-to-b from-white to-slate-100 shadow-xs dark:border-slate-700 dark:from-slate-700 dark:to-slate-800 sm:w-72" />

      <div className="mt-2.5 flex flex-wrap items-center justify-center gap-1.5 text-[11px] font-bold text-slate-600 dark:text-slate-300 lg:justify-start">
        <span className="rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-amber-900 dark:border-amber-700/70 dark:bg-amber-950/70 dark:text-amber-200">
          J · Joy (리뷰)
        </span>
        <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-emerald-900 dark:border-emerald-700/70 dark:bg-emerald-950/70 dark:text-emerald-200">
          S · Safe (예약·가드레일)
        </span>
        <span className="rounded-full border border-sky-200 bg-sky-50 px-2.5 py-0.5 text-sky-900 dark:border-sky-700/70 dark:bg-sky-950/70 dark:text-sky-200">
          M · Mate (홍보·재등록)
        </span>
      </div>
    </div>
  );
}

/**
 * 카드 상단 미니 3D 클레이 배지 (S / J / M)
 */
export function MascotMiniBadge({ variant }: { variant: "S" | "J" | "M" }) {
  const bg =
    variant === "S"
      ? "bg-emerald-50 border-emerald-200 dark:bg-emerald-950/60 dark:border-emerald-700/70"
      : variant === "J"
        ? "bg-amber-50 border-amber-200 dark:bg-amber-950/60 dark:border-amber-700/70"
        : "bg-sky-50 border-sky-200 dark:bg-sky-950/60 dark:border-sky-700/70";

  return (
    <span
      className={`inline-flex h-12 w-12 items-center justify-center rounded-2xl border shadow-2xs ${bg}`}
    >
      {variant === "S" && <MascotS size={38} trackEyes={false} />}
      {variant === "J" && <MascotJ size={36} trackEyes={false} />}
      {variant === "M" && <MascotM size={36} trackEyes={false} />}
    </span>
  );
}

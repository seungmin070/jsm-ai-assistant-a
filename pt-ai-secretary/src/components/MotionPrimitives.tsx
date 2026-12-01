"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  AnimatePresence,
  animate,
  motion,
  useInView,
  useScroll,
  useSpring,
  useTransform,
} from "framer-motion";
import { MascotJ, MascotM, MascotS } from "@/components/ClayMascots";

const SPRING_PHYSICS = { stiffness: 180, damping: 18, mass: 0.8 } as const;

/**
 * 60fps 정적 CSS 메쉬 그라데이션 오라 (filter: blur 애니메이션 없음)
 */
export function HeroMeshAura() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden"
      style={{
        backgroundImage: [
          "radial-gradient(circle at 12% 14%, rgba(16, 185, 129, 0.16), transparent 36%)",
          "radial-gradient(circle at 86% 10%, rgba(251, 191, 36, 0.14), transparent 34%)",
          "radial-gradient(circle at 92% 48%, rgba(56, 189, 248, 0.14), transparent 38%)",
        ].join(", "),
      }}
    />
  );
}

/**
 * 스크롤 등장 애니메이션 래퍼 (Fade-up + Spring)
 */
export function ScrollReveal({
  children,
  delay = 0,
  className = "",
}: {
  children: React.ReactNode;
  delay?: number;
  className?: string;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{
        type: "spring",
        ...SPRING_PHYSICS,
        delay,
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

/**
 * 화면 진입 시 0부터 목표 숫자까지 카운트업되는 컴포넌트
 */
export function CountUpNumber({
  target,
  suffix = "",
  duration = 1.2,
}: {
  target: number;
  suffix?: string;
  duration?: number;
}) {
  const ref = useRef<HTMLSpanElement | null>(null);
  const inView = useInView(ref, { once: true, amount: 0.5 });
  const [display, setDisplay] = useState(0);

  useEffect(() => {
    if (!inView) return;
    const controls = animate(0, target, {
      duration,
      ease: "easeOut",
      onUpdate: (latest) => setDisplay(Math.round(latest)),
    });
    return () => controls.stop();
  }, [inView, target, duration]);

  return (
    <span ref={ref}>
      {display}
      {suffix}
    </span>
  );
}

/**
 * 에메랄드 민트 주요 CTA 버튼용 Shimmer 광택 + 탄성 눌림 효과
 */
export function ShimmerLink({
  href,
  children,
  className = "",
}: {
  href: string;
  children: React.ReactNode;
  className?: string;
}) {
  const isAnchor = href.startsWith("#");
  const inner = (
    <motion.span
      whileHover={{ y: -1 }}
      whileTap={{ scale: 0.97 }}
      className={`group relative inline-flex overflow-hidden ${className}`}
    >
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/30 to-transparent transition-transform duration-700 group-hover:translate-x-full"
      />
      <span className="relative z-10 inline-flex items-center justify-center gap-2">
        {children}
      </span>
    </motion.span>
  );

  if (isAnchor) {
    return (
      <a href={href} className="inline-flex w-full sm:w-auto">
        {inner}
      </a>
    );
  }

  return (
    <Link href={href} className="inline-flex w-full sm:w-auto">
      {inner}
    </Link>
  );
}

/**
 * 스크롤 연동 '섹션 모서리 부드러운 이동 (Smooth Glide & Peek)'
 * useScroll + useTransform + useSpring만 사용해 React 리렌더링 0%로 모서리에서 캐릭터가 고개를 내밈
 */
export function SectionPeekCard({
  variant,
  corner,
  children,
}: {
  variant: "J" | "S" | "M";
  corner: "top-left" | "top-right";
  children: React.ReactNode;
}) {
  const cardRef = useRef<HTMLDivElement | null>(null);
  const { scrollYProgress } = useScroll({
    target: cardRef,
    offset: ["start end", "center center"],
  });

  const smoothProgress = useSpring(scrollYProgress, SPRING_PHYSICS);
  const startX = corner === "top-left" ? 18 : -18;
  const peekX = useTransform(smoothProgress, [0.15, 0.85], [startX, 0]);
  const peekY = useTransform(smoothProgress, [0.15, 0.85], [16, -6]);
  const peekRotate = useTransform(
    smoothProgress,
    [0.15, 0.85],
    [corner === "top-left" ? 10 : -10, corner === "top-left" ? -6 : 6]
  );
  const peekOpacity = useTransform(smoothProgress, [0.1, 0.55], [0, 1]);

  const cornerPos = corner === "top-left" ? "left-4 -top-7" : "right-4 -top-7";

  return (
    <div ref={cardRef} className="relative h-full pt-3">
      {/* 모서리 뒤에서 부드럽게 미끄러져 나오는 담당 캐릭터 */}
      <motion.div
        style={{
          x: peekX,
          y: peekY,
          rotate: peekRotate,
          opacity: peekOpacity,
        }}
        className={`pointer-events-none absolute z-0 ${cornerPos}`}
      >
        {variant === "J" && <MascotJ size={52} trackEyes={false} />}
        {variant === "S" && <MascotS size={54} trackEyes={false} />}
        {variant === "M" && <MascotM size={52} trackEyes={false} />}
      </motion.div>

      <div className="relative z-10 h-full">{children}</div>
    </div>
  );
}

/**
 * 데스크톱 좌우 바깥 여백 무중력 유영 오브제 (모바일에서는 완전 숨김: hidden md:block)
 * 본문 바깥, pointer-events-none, 낮은 z-index, 10~14초 완만한 곡선 GPU transform
 */
export function OuterMarginFloaters() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 hidden overflow-hidden md:block"
    >
      {/* 좌측 상단 여백 - J */}
      <motion.div
        animate={{
          x: [0, 14, -8, 0],
          y: [0, -24, 14, 0],
          rotate: [-4, 6, -3, -4],
        }}
        transition={{ duration: 12, repeat: Infinity, ease: "easeInOut" }}
        className="absolute left-2 top-1/4 opacity-55 xl:left-6"
      >
        <MascotJ size={38} trackEyes={false} />
      </motion.div>

      {/* 우측 중단 여백 - M */}
      <motion.div
        animate={{
          x: [0, -16, 10, 0],
          y: [0, 22, -18, 0],
          rotate: [4, -6, 3, 4],
        }}
        transition={{
          duration: 14,
          repeat: Infinity,
          ease: "easeInOut",
          delay: 1.5,
        }}
        className="absolute right-2 top-1/3 opacity-55 xl:right-6"
      >
        <MascotM size={38} trackEyes={false} />
      </motion.div>

      {/* 좌측 하단 여백 - S */}
      <motion.div
        animate={{
          x: [0, 10, -12, 0],
          y: [0, -18, 16, 0],
          rotate: [-3, 5, -4, -3],
        }}
        transition={{
          duration: 10.5,
          repeat: Infinity,
          ease: "easeInOut",
          delay: 2.2,
        }}
        className="absolute bottom-24 left-2 opacity-55 xl:left-8"
      >
        <MascotS size={42} trackEyes={false} />
      </motion.div>
    </div>
  );
}

/**
 * 우측 하단 플로팅 미니 'S' AI 펫 버튼
 * 4초마다 한 번씩 부드럽게 깡충 뛰고, 호버 시 말풍선 표시, 클릭 시 #playground 스무스 스크롤
 */
export function FloatingPetS() {
  const [hovered, setHovered] = useState(false);

  const handleScrollToPlayground = () => {
    const el = document.getElementById("playground");
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  return (
    <div className="fixed bottom-6 right-6 z-40 flex flex-col items-end gap-2">
      <AnimatePresence>
        {hovered && (
          <motion.div
            initial={{ opacity: 0, y: 6, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 4, scale: 0.94 }}
            transition={{ type: "spring", ...SPRING_PHYSICS }}
            className="whitespace-nowrap rounded-2xl border border-emerald-200 bg-white px-3.5 py-2 text-xs font-extrabold text-[#0F172A] shadow-lg dark:border-emerald-700 dark:bg-slate-800 dark:text-slate-100"
          >
            원장님, 3초 체험해 보실래요?
          </motion.div>
        )}
      </AnimatePresence>

      <motion.button
        type="button"
        aria-label="3초 맛보기 체험존으로 이동"
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
        onClick={handleScrollToPlayground}
        whileHover={{ y: -3, scale: 1.05 }}
        whileTap={{ scale: 0.94 }}
        transition={{ type: "spring", ...SPRING_PHYSICS }}
        className="flex h-14 w-14 items-center justify-center rounded-full border border-emerald-200/80 bg-white/90 shadow-lg backdrop-blur-md transition hover:border-[#10B981] dark:border-emerald-700/70 dark:bg-slate-800/90"
      >
        <MascotS size={40} trackEyes={false} />
      </motion.button>
    </div>
  );
}

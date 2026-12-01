import React from "react";
import { MascotJ, MascotM, MascotS } from "@/components/ClayMascots";

/**
 * 전 페이지 공통 'J·S·M Ambient Living Wallpaper' (라이트/다크모드 모두 지원)
 * - 라이트: 따뜻한 아이보리 화이트(#FAF9F6) + 은은한 민트·옐로우·스카이블루 빛 번짐
 * - 다크: 딥 슬레이트(#0F172A ~ #1E293B) + 차분한 앰비언트 글로우
 * - 6개의 3D 매트 클레이 J·S·M 오브제가 순수 CSS GPU transform으로 유영
 */
export default function JsmLivingWallpaper() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-[#FAF9F6] transition-colors duration-300 dark:bg-gradient-to-br dark:from-[#0F172A] dark:via-[#131D31] dark:to-[#1E293B]"
    >
      {/* 라이트모드 정적 CSS 앰비언트 빛 번짐 */}
      <div
        className="absolute inset-0 dark:opacity-0"
        style={{
          backgroundImage: [
            "radial-gradient(circle at 12% 14%, rgba(16, 185, 129, 0.14), transparent 40%)",
            "radial-gradient(circle at 88% 12%, rgba(251, 191, 36, 0.14), transparent 38%)",
            "radial-gradient(circle at 84% 72%, rgba(56, 189, 248, 0.14), transparent 42%)",
            "radial-gradient(circle at 16% 84%, rgba(16, 185, 129, 0.1), transparent 36%)",
          ].join(", "),
        }}
      />

      {/* 다크모드 정적 CSS 앰비언트 빛 번짐 */}
      <div
        className="absolute inset-0 opacity-0 dark:opacity-100"
        style={{
          backgroundImage: [
            "radial-gradient(circle at 14% 16%, rgba(16, 185, 129, 0.12), transparent 42%)",
            "radial-gradient(circle at 86% 14%, rgba(251, 191, 36, 0.08), transparent 38%)",
            "radial-gradient(circle at 82% 76%, rgba(56, 189, 248, 0.10), transparent 44%)",
          ].join(", "),
        }}
      />

      {/* 1. 좌측 상단 여백 — 웜 옐로우 J */}
      <div
        className="animate-jsm-float-a absolute -left-4 top-20 opacity-30 dark:opacity-15 sm:left-6 sm:top-24 sm:opacity-45 sm:dark:opacity-25"
        style={{ animationDelay: "0s" }}
      >
        <MascotJ size={108} trackEyes={false} />
      </div>

      {/* 2. 우측 상단 여백 — 스카이 블루 M */}
      <div
        className="animate-jsm-float-b absolute -right-5 top-16 opacity-30 dark:opacity-15 sm:right-8 sm:top-20 sm:opacity-45 sm:dark:opacity-25"
        style={{ animationDelay: "-4s" }}
      >
        <MascotM size={118} trackEyes={false} />
      </div>

      {/* 3. 중앙 우측 뒤편 — 에메랄드 민트 S */}
      <div
        className="animate-jsm-float-c absolute right-4 top-[46%] opacity-25 dark:opacity-15 sm:right-[12%] sm:opacity-40 sm:dark:opacity-22"
        style={{ animationDelay: "-7s" }}
      >
        <MascotS size={92} trackEyes={false} />
      </div>

      {/* 4. 좌측 중단 여백 — 에메랄드 민트 S */}
      <div
        className="animate-jsm-float-b absolute -left-6 top-[54%] opacity-25 dark:opacity-15 sm:left-[7%] sm:opacity-45 sm:dark:opacity-25"
        style={{ animationDelay: "-2.5s" }}
      >
        <MascotS size={116} trackEyes={false} />
      </div>

      {/* 5. 좌측 하단 여백 — 스카이 블루 M */}
      <div
        className="animate-jsm-float-c absolute bottom-12 left-4 opacity-25 dark:opacity-15 sm:bottom-16 sm:left-[14%] sm:opacity-40 sm:dark:opacity-22"
        style={{ animationDelay: "-9s" }}
      >
        <MascotM size={84} trackEyes={false} />
      </div>

      {/* 6. 우측 하단 여백 — 웜 옐로우 J */}
      <div
        className="animate-jsm-float-a absolute bottom-16 right-4 opacity-25 dark:opacity-15 sm:bottom-20 sm:right-[10%] sm:opacity-45 sm:dark:opacity-25"
        style={{ animationDelay: "-5.5s" }}
      >
        <MascotJ size={90} trackEyes={false} />
      </div>
    </div>
  );
}

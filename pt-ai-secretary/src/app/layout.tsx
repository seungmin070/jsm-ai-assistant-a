import type { Metadata, Viewport } from "next";
import "./globals.css";
import JsmLivingWallpaper from "@/components/JsmLivingWallpaper";

export const metadata: Metadata = {
  title: "J·S·M (Joy · Safe · Mate) | PT 운영 비서",
  description:
    "수업 사이 쉬는 시간 10초 만에 카톡 문의 답변 초안을 안전하게 생성·복사하는 J·S·M AI 매장 운영 파트너",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ko">
      <body className="min-h-screen bg-[#FAF9F6] text-base text-slate-900 selection:bg-emerald-100 selection:text-emerald-950">
        <JsmLivingWallpaper />
        {children}
      </body>
    </html>
  );
}

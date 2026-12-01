import type { Metadata, Viewport } from "next";
import "./globals.css";
import JsmLivingWallpaper from "@/components/JsmLivingWallpaper";
import { ThemeProvider } from "@/components/ThemeProvider";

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

const THEME_INIT_SCRIPT = `(function(){try{if(localStorage.getItem('jsm_theme_v1')==='dark'){document.documentElement.classList.add('dark');}}catch(e){}})();`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ko" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="min-h-screen bg-[#FAF9F6] text-base text-slate-900 selection:bg-emerald-100 selection:text-emerald-950 dark:bg-[#0F172A] dark:text-[#F8FAFC] dark:selection:bg-emerald-900 dark:selection:text-emerald-100">
        <ThemeProvider>
          <JsmLivingWallpaper />
          {children}
        </ThemeProvider>
      </body>
    </html>
  );
}

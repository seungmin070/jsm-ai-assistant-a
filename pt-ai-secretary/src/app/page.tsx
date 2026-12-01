import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  ClipboardCopy,
  Clock,
  FileText,
  Lock,
  MessageSquareText,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Stethoscope,
  TrendingUp,
  XCircle,
} from "lucide-react";
import LandingPlayground from "@/components/LandingPlayground";
import PhoneLiveDemo from "@/components/PhoneLiveDemo";
import { ThemeToggleButton } from "@/components/ThemeProvider";
import {
  MascotMiniBadge,
  MascotS,
  MascotTrioStage,
} from "@/components/ClayMascots";
import {
  CountUpNumber,
  FloatingPetS,
  ScrollReveal,
  ShimmerLink,
} from "@/components/MotionPrimitives";

const CORE_BENEFITS = [
  {
    num: "01",
    title: "응대 시간 90% 단축",
    desc: "건당 4분 걸리던 답장 작성을 20초로 단축",
    icon: Clock,
    badgeClass:
      "bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/70 dark:text-emerald-200 dark:border-emerald-700/70",
  },
  {
    num: "02",
    title: "미등록 할인·가격 추측 0%",
    desc: "없는 혜택은 지어내지 않고 '[담당자 확인 필요]'로 안전 방어",
    icon: ShieldAlert,
    badgeClass:
      "bg-amber-50 text-amber-900 border-amber-200 dark:bg-amber-950/70 dark:text-amber-200 dark:border-amber-700/70",
  },
  {
    num: "03",
    title: "통증·의료 처방 자동 차단",
    desc: "디스크·재활 문의는 무리한 운동 처방을 막고 대면 상담 유도",
    icon: Stethoscope,
    badgeClass:
      "bg-rose-50 text-rose-900 border-rose-200 dark:bg-rose-950/70 dark:text-rose-200 dark:border-rose-700/70",
  },
  {
    num: "04",
    title: "개인정보 자동 비식별화",
    desc: "이름·전화번호는 입력 즉시 '[성명 제외]', '[연락처 제외]'로 자동 마스킹",
    icon: Lock,
    badgeClass:
      "bg-sky-50 text-sky-900 border-sky-200 dark:bg-sky-950/70 dark:text-sky-200 dark:border-sky-700/70",
  },
];

const MASCOT_CORE_CARDS: Array<{
  variant: "J" | "S" | "M";
  roleTag: string;
  title: string;
  desc: string;
  tagClass: string;
}> = [
  {
    variant: "J",
    roleTag: "Joy · 웜 옐로우 J",
    title: "기분 좋은 첫인상 & 리뷰 자동 답글",
    desc: "수업이 바빠 놓치기 쉬운 네이버 플레이스·카카오맵 회원 후기에 스튜디오의 따뜻한 진심을 담은 맞춤 답글을 제안합니다.",
    tagClass:
      "bg-amber-50 text-amber-900 border-amber-200 dark:bg-amber-950/70 dark:text-amber-200 dark:border-amber-700/70",
  },
  {
    variant: "S",
    roleTag: "Safe · 에메랄드 민트 S",
    title: "24시간 예약 응대 & 안전 가드레일",
    desc: "미등록 할인·가격 추측과 통증·의료 처방을 자동으로 막고, 우리 매장 가격표와 환불 규정에 맞춰 빈틈없이 응대합니다.",
    tagClass:
      "bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/70 dark:text-emerald-200 dark:border-emerald-700/70",
  },
  {
    variant: "M",
    roleTag: "Mate · 스카이 블루 M",
    title: "인스타·블로그 홍보 & 재등록 안내",
    desc: "수업 만료 회원을 위한 부드러운 재등록 안내 메시지부터 인스타그램·블로그 홍보 글까지 사장님 곁에서 알아서 챙겨드립니다.",
    tagClass:
      "bg-sky-50 text-sky-900 border-sky-200 dark:bg-sky-950/70 dark:text-sky-200 dark:border-sky-700/70",
  },
];

const HOW_IT_WORKS_STEPS = [
  {
    step: "STEP 1",
    title: "기존 카톡·네이버 안내문 복붙 등록",
    desc: "이미 쓰고 계신 채널 공지글이나 가격표 안내문을 그대로 붙여넣으면 스튜디오명·가격표·환불 규정이 10초 만에 자동 등록됩니다.",
    icon: FileText,
    badge: "최초 1회 세팅",
  },
  {
    step: "STEP 2",
    title: "고객 문의 원탭 붙여넣기",
    desc: "수업 사이 쉬는 시간에 카톡 문의를 복사해 붙여넣기 버튼만 누르세요. 이름·연락처는 자동으로 가려지고 상담 단계도 자동 판별됩니다.",
    icon: MessageSquareText,
    badge: "입력 피로도 0%",
  },
  {
    step: "STEP 3",
    title: "안전 신호등 확인 후 원탭 복사·발송",
    desc: "🟢/🟡/🔴 안전 신호등으로 오안내 여부를 1초 만에 확인한 뒤, 하단 고정 버튼으로 복사해 카톡에 바로 발송하세요.",
    icon: ClipboardCopy,
    badge: "한 손 즉시 발송",
  },
];

const PILOT_REVIEWS = [
  {
    focus: "환불 규정 정확한 안내",
    quote:
      "수업 끝나고 밤마다 카톡 답장하느라 지쳤는데, 환불 규정까지 우리 샵 기준에 맞춰 정확히 챙겨줘서 마음이 놓입니다.",
    author: "김OO 대표",
    studio: "전주 효자동 1인 PT 스튜디오",
  },
  {
    focus: "애매한 지인 할인 질문 방어",
    quote:
      "지인할인이나 없는 패키지 물어볼 때 일반 AI는 마음대로 답해서 불안했는데, 여긴 '[담당자 확인 필요]'로 딱 막아줘서 실수가 없습니다.",
    author: "박OO 원장",
    studio: "익산 영등동 1:1 체형교정 스튜디오",
  },
  {
    focus: "수업 사이 5분 시간 절약",
    quote:
      "50분 수업 사이 5분 쉬는 시간에 한 손으로 붙여넣고 복사하면 끝이라, 밀리던 부재중 문의 응대 시간이 4분에서 20초로 줄었어요.",
    author: "이OO 트레이너",
    studio: "전주 혁신도시 프라이빗 PT",
  },
];

export default function LandingPage() {
  return (
    <div className="relative min-h-screen bg-transparent text-[#0F172A] dark:text-[#F8FAFC]">
      {/* 상단 고정 반투명 글래스 네비게이션 */}
      <header className="sticky top-0 z-40 border-b border-slate-200/60 bg-white/80 backdrop-blur-md dark:border-slate-700/70 dark:bg-slate-900/80">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="flex h-10 w-10 items-center justify-center rounded-2xl border border-emerald-200 bg-white shadow-2xs dark:border-emerald-700/70 dark:bg-slate-800">
              <MascotS size={32} trackEyes={false} />
            </span>
            <div className="leading-tight">
              <div className="text-base font-extrabold tracking-tight text-[#0F172A] dark:text-[#F8FAFC] sm:text-lg">
                J·S·M
              </div>
              <div className="text-[11px] font-bold tracking-wide text-slate-500 dark:text-slate-400">
                Joy · Safe · Mate
              </div>
            </div>
          </Link>

          <nav className="hidden items-center gap-7 text-sm font-bold text-slate-600 dark:text-slate-300 md:flex">
            <a
              href="#benefits"
              className="transition hover:text-[#0F172A] dark:hover:text-white"
            >
              도입 장점
            </a>
            <a
              href="#playground"
              className="transition hover:text-[#0F172A] dark:hover:text-white"
            >
              맛보기 체험
            </a>
            <a
              href="#how-it-works"
              className="transition hover:text-[#0F172A] dark:hover:text-white"
            >
              사용법
            </a>
            <a
              href="#reviews"
              className="transition hover:text-[#0F172A] dark:hover:text-white"
            >
              후기
            </a>
          </nav>

          <div className="flex items-center gap-2">
            <ThemeToggleButton />
            <Link
              href="/workspace"
              className="group relative inline-flex min-h-[44px] items-center justify-center gap-1.5 overflow-hidden rounded-xl bg-[#10B981] px-4 py-2 text-sm font-extrabold text-white shadow-sm transition hover:bg-emerald-600"
            >
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/30 to-transparent transition-transform duration-700 group-hover:translate-x-full"
              />
              <span className="relative z-10 inline-flex items-center gap-1.5">
                상담 비서 실행하기
                <ArrowRight className="h-4 w-4" />
              </span>
            </Link>
          </div>
        </div>
      </header>

      {/* ① 히어로 섹션 */}
      <section className="relative border-b border-slate-200/60 bg-transparent dark:border-slate-800/80">
        <div className="relative z-10 mx-auto grid max-w-6xl grid-cols-1 items-center gap-10 px-4 py-12 sm:px-6 lg:grid-cols-12 lg:gap-8 lg:py-16">
          {/* 좌측: 카피 + CTA 버튼 + J·S·M 3인조 */}
          <div className="text-center lg:col-span-6 lg:text-left">
            <div className="inline-flex items-center gap-2 rounded-full border border-white/80 bg-white/85 px-3.5 py-1.5 text-xs font-extrabold text-[#0F172A] shadow-xs ring-1 ring-slate-200/60 backdrop-blur-md dark:border-slate-700 dark:bg-slate-800/85 dark:text-slate-100 dark:ring-slate-700 sm:text-sm">
              <ShieldCheck className="h-4 w-4 text-[#10B981]" />
              AI 매장 운영 파트너 · J·S·M (Joy · Safe · Mate)
            </div>

            <h1 className="mt-5 text-3xl font-extrabold leading-tight tracking-tight text-[#0F172A] dark:text-[#F8FAFC] sm:text-5xl sm:leading-[1.18]">
              원장님이 수업에 집중하는 동안,{" "}
              <span className="text-[#10B981]">
                Joy · Safe · Mate가 매장을 지킵니다
              </span>
            </h1>

            <p className="mx-auto mt-4 max-w-xl text-base leading-relaxed text-slate-600 dark:text-slate-300 sm:text-lg lg:mx-0">
              기분 좋은 응대(Joy), 빈틈없는 규정 방어(Safe), 알아서 챙기는
              홍보(Mate)까지—사장님 곁의 3인 1조 AI 운영 비서
            </p>

            <div className="mt-7 flex flex-col items-center gap-3 sm:flex-row sm:justify-center lg:justify-start">
              <ShimmerLink
                href="#playground"
                className="min-h-[56px] w-full items-center justify-center rounded-2xl bg-[#10B981] px-7 py-3.5 text-base font-extrabold text-white shadow-lg shadow-emerald-500/20 transition hover:bg-emerald-600 sm:w-auto"
              >
                ⚡ 3초 맛보기 체험하기
                <ArrowRight className="h-5 w-5" />
              </ShimmerLink>

              <Link
                href="/workspace?tab=setup"
                className="inline-flex min-h-[56px] w-full items-center justify-center gap-2 rounded-2xl border border-white/80 bg-white/85 px-7 py-3.5 text-base font-bold text-[#0F172A] shadow-sm ring-1 ring-slate-200/70 backdrop-blur-md transition hover:bg-white dark:border-slate-700 dark:bg-slate-800/85 dark:text-slate-100 dark:ring-slate-700 dark:hover:bg-slate-800 sm:w-auto"
              >
                우리 매장 간편 등록하기
              </Link>
            </div>

            <MascotTrioStage compact />
          </div>

          {/* 우측: 피클 스타일 실사용 영상형 아이폰 라이브 시연기 */}
          <div className="lg:col-span-6">
            <PhoneLiveDemo />
          </div>
        </div>
      </section>

      {/* ② 한눈에 보는 도입 장점 */}
      <section
        id="benefits"
        className="relative z-10 mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24"
      >
        <ScrollReveal className="text-center">
          <span className="inline-flex items-center rounded-full border border-white/80 bg-white/85 px-3.5 py-1 text-xs font-extrabold text-[#0F172A] ring-1 ring-slate-200/60 backdrop-blur-md dark:border-slate-700 dark:bg-slate-800/85 dark:text-slate-100 dark:ring-slate-700">
            WHY J·S·M
          </span>
          <h2 className="mt-3 text-2xl font-extrabold tracking-tight text-[#0F172A] dark:text-[#F8FAFC] sm:text-4xl">
            기존 수기 응대·일반 챗GPT와 무엇이 다를까요?
          </h2>
          <p className="mt-3 text-base text-slate-600 dark:text-slate-300">
            소상공인 스튜디오의 실제 위험 요소를 막고 응대 시간을 획기적으로 줄여줍니다.
          </p>
        </ScrollReveal>

        {/* Before vs After 대비 카드 */}
        <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2">
          <ScrollReveal delay={0.05}>
            <div className="h-full rounded-3xl border border-white/80 bg-white/85 p-6 shadow-sm ring-1 ring-slate-200/60 backdrop-blur-md dark:border-slate-700/70 dark:bg-slate-800/80 dark:ring-slate-700/60 sm:p-8">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1 text-xs font-extrabold text-slate-700 dark:bg-slate-700 dark:text-slate-200">
                BEFORE · 기존 카톡 수기 응대 · 일반 챗GPT
              </div>
              <ul className="mt-5 space-y-3.5 text-sm font-medium text-slate-700 dark:text-slate-300 sm:text-base">
                <li className="flex items-start gap-2.5">
                  <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-slate-400" />
                  <span>
                    수업 끝나고 밤마다 카톡·DM 일일이 타이핑 (건당 평균{" "}
                    <strong className="dark:text-white">4분</strong> 소요)
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-slate-400" />
                  <span>
                    일반 챗GPT는 없는 지인할인·임의 가격을 그럴듯하게 지어내는{" "}
                    <strong className="dark:text-white">오안내 위험</strong>
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-slate-400" />
                  <span>
                    허리 디스크·통증 문의에 위험한 운동 처방을 내릴 수 있는{" "}
                    <strong className="dark:text-white">법적·안전 리스크</strong>
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-slate-400" />
                  <span>
                    고객 실명·전화번호가 그대로 외부 AI에 전송되는{" "}
                    <strong className="dark:text-white">개인정보 노출 우려</strong>
                  </span>
                </li>
              </ul>
            </div>
          </ScrollReveal>

          <ScrollReveal delay={0.1}>
            <div className="h-full rounded-3xl border-2 border-[#10B981]/80 bg-white/90 p-6 shadow-md ring-1 ring-emerald-200/50 backdrop-blur-md dark:border-emerald-500/70 dark:bg-slate-800/85 dark:ring-emerald-800/50 sm:p-8">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-extrabold text-emerald-800 dark:bg-emerald-950/80 dark:text-emerald-200">
                AFTER · J·S·M 도입 후
              </div>
              <ul className="mt-5 space-y-3.5 text-sm font-semibold text-[#0F172A] dark:text-slate-100 sm:text-base">
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#10B981]" />
                  <span>
                    쉬는 시간 한 손 붙여넣기 → <strong>20초 만에</strong> 우리
                    매장 말투로 완성
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#10B981]" />
                  <span>
                    미등록 할인·가격 문의는 추측 0%,{" "}
                    <strong className="text-amber-700 dark:text-amber-300">
                      [담당자 확인 필요]
                    </strong>
                    로 안전 방어
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#10B981]" />
                  <span>
                    통증·재활 문의는 운동 처방을 자동 차단하고{" "}
                    <strong>전문의 확인·대면 상담</strong>으로 유도
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#10B981]" />
                  <span>
                    이름·전화번호는 입력 즉시{" "}
                    <strong>[성명 제외], [연락처 제외]</strong>로 자동 비식별화
                  </span>
                </li>
              </ul>
            </div>
          </ScrollReveal>
        </div>

        {/* 4대 핵심 이점 배지 */}
        <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {CORE_BENEFITS.map((item, idx) => {
            const Icon = item.icon;
            return (
              <ScrollReveal key={item.num} delay={0.04 * (idx + 1)}>
                <div className="h-full rounded-3xl border border-white/80 bg-white/85 p-5 shadow-sm ring-1 ring-slate-200/60 backdrop-blur-md transition hover:bg-white/95 dark:border-slate-700/70 dark:bg-slate-800/80 dark:ring-slate-700/60 dark:hover:bg-slate-800">
                  <div className="flex items-center justify-between">
                    <span
                      className={`inline-flex h-10 w-10 items-center justify-center rounded-2xl border ${item.badgeClass}`}
                    >
                      <Icon className="h-5 w-5" />
                    </span>
                    <span className="text-xs font-extrabold text-slate-400">
                      {item.num}
                    </span>
                  </div>
                  <h3 className="mt-4 text-base font-extrabold text-[#0F172A] dark:text-[#F8FAFC]">
                    {item.title}
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                    {item.desc}
                  </p>
                </div>
              </ScrollReveal>
            );
          })}
        </div>

        {/* J · S · M 3대 핵심 기능 카드 */}
        <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-3">
          {MASCOT_CORE_CARDS.map((card, idx) => (
            <ScrollReveal key={card.variant} delay={0.06 * (idx + 1)}>
              <div className="h-full rounded-3xl border border-white/80 bg-white/85 p-6 shadow-sm ring-1 ring-slate-200/60 backdrop-blur-md transition hover:bg-white/95 dark:border-slate-700/70 dark:bg-slate-800/80 dark:ring-slate-700/60 dark:hover:bg-slate-800">
                <div className="flex items-center justify-between gap-2">
                  <MascotMiniBadge variant={card.variant} />
                  <span
                    className={`rounded-full border px-3 py-1 text-xs font-extrabold ${card.tagClass}`}
                  >
                    {card.roleTag}
                  </span>
                </div>
                <h3 className="mt-4 text-lg font-extrabold text-[#0F172A] dark:text-[#F8FAFC]">
                  {card.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                  {card.desc}
                </p>
              </div>
            </ScrollReveal>
          ))}
        </div>
      </section>

      {/* ③ 홈페이지 내 '3초 맛보기 체험존' */}
      <section
        id="playground"
        className="relative z-10 border-y border-slate-200/60 bg-transparent dark:border-slate-800/80"
      >
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24">
          <ScrollReveal className="text-center">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/90 px-3.5 py-1 text-xs font-extrabold text-[#10B981] shadow-2xs ring-1 ring-emerald-200 dark:bg-slate-800 dark:ring-emerald-700/70">
              <Sparkles className="h-3.5 w-3.5" />
              3초 맛보기 체험존
            </span>
            <h2 className="mt-3 text-2xl font-extrabold tracking-tight text-[#0F172A] dark:text-[#F8FAFC] sm:text-4xl">
              로그인·매장 등록 없이 바로 눌러보세요
            </h2>
            <p className="mt-3 text-base text-slate-600 dark:text-slate-300">
              PT 스튜디오와 음식점·주점 업종을 전환하며 Safe(S) 비서의 규정 스캔과 실시간 타이핑을 체험해 보세요.
            </p>
          </ScrollReveal>

          <ScrollReveal delay={0.06} className="mt-10">
            <LandingPlayground />
          </ScrollReveal>
        </div>
      </section>

      {/* ④ 3단계 초간편 사용 설명서 */}
      <section
        id="how-it-works"
        className="relative z-10 mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24"
      >
        <ScrollReveal className="text-center">
          <span className="inline-flex items-center rounded-full border border-white/80 bg-white/85 px-3.5 py-1 text-xs font-extrabold text-[#0F172A] ring-1 ring-slate-200/60 dark:border-slate-700 dark:bg-slate-800/85 dark:text-slate-100 dark:ring-slate-700">
            HOW IT WORKS
          </span>
          <h2 className="mt-3 text-2xl font-extrabold tracking-tight text-[#0F172A] dark:text-[#F8FAFC] sm:text-4xl">
            별도 매뉴얼 없이 3단계로 바로 씁니다
          </h2>
        </ScrollReveal>

        <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-3">
          {HOW_IT_WORKS_STEPS.map((item, idx) => {
            const Icon = item.icon;
            return (
              <ScrollReveal key={item.step} delay={0.06 * (idx + 1)}>
                <div className="h-full rounded-3xl border border-white/80 bg-white/85 p-6 shadow-sm ring-1 ring-slate-200/60 backdrop-blur-md transition hover:bg-white/95 dark:border-slate-700/70 dark:bg-slate-800/80 dark:ring-slate-700/60 dark:hover:bg-slate-800">
                  <div className="flex items-center justify-between">
                    <span className="rounded-xl bg-[#0F172A] px-3 py-1 text-xs font-extrabold text-white dark:bg-[#10B981]">
                      {item.step}
                    </span>
                    <span className="text-xs font-bold text-[#10B981]">
                      {item.badge}
                    </span>
                  </div>
                  <div className="mt-5 flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50 text-[#10B981] dark:bg-emerald-950/70">
                    <Icon className="h-6 w-6" />
                  </div>
                  <h3 className="mt-4 text-lg font-extrabold leading-snug text-[#0F172A] dark:text-[#F8FAFC]">
                    {item.title}
                  </h3>
                  <p className="mt-2.5 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                    {item.desc}
                  </p>
                </div>
              </ScrollReveal>
            );
          })}
        </div>
      </section>

      {/* ⑤ 현장 파일럿 리뷰 & 도입 효과 섹션 */}
      <section
        id="reviews"
        className="relative z-10 border-t border-slate-200/60 bg-transparent dark:border-slate-800/80"
      >
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24">
          <ScrollReveal className="text-center">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50/90 px-3.5 py-1 text-xs font-extrabold text-emerald-800 ring-1 ring-emerald-200 dark:bg-emerald-950/70 dark:text-emerald-200 dark:ring-emerald-700/70">
              <TrendingUp className="h-3.5 w-3.5 text-[#10B981]" />
              현장 파일럿 실증 성과
            </span>
            <h2 className="mt-3 text-2xl font-extrabold tracking-tight text-[#0F172A] dark:text-[#F8FAFC] sm:text-4xl">
              이미 현장에서 검증된 응대 시간 단축 효과
            </h2>
          </ScrollReveal>

          {/* 숫자 카운트업 성과 배너 */}
          <ScrollReveal delay={0.06} className="mt-10">
            <div className="grid grid-cols-1 gap-4 rounded-3xl bg-[#0F172A] p-6 text-white shadow-xl dark:border dark:border-slate-700 dark:bg-slate-800/90 sm:grid-cols-3 sm:p-8">
              <div className="border-b border-white/15 pb-4 text-center sm:border-b-0 sm:border-r sm:pb-0 sm:pr-4">
                <div className="text-xs font-bold text-slate-300">
                  시간 절감
                </div>
                <div className="mt-1.5 text-4xl font-extrabold text-[#10B981]">
                  <CountUpNumber target={91} suffix="%" />
                </div>
                <div className="mt-1 text-xs font-medium text-slate-300">
                  91% 시간 절감 (4분 → 20초)
                </div>
              </div>

              <div className="border-b border-white/15 pb-4 text-center sm:border-b-0 sm:border-r sm:pb-0 sm:px-4">
                <div className="text-xs font-bold text-slate-300">
                  평균 응대
                </div>
                <div className="mt-1.5 text-4xl font-extrabold text-white">
                  <CountUpNumber target={20} suffix="초" />
                </div>
                <div className="mt-1 text-xs font-medium text-slate-300">
                  20초 평균 응대
                </div>
              </div>

              <div className="pt-1 text-center sm:pl-4 sm:pt-0">
                <div className="text-xs font-bold text-slate-300">
                  무수정 발송
                </div>
                <div className="mt-1.5 text-4xl font-extrabold text-[#10B981]">
                  <CountUpNumber target={84} suffix="%" />
                </div>
                <div className="mt-1 text-xs font-medium text-slate-300">
                  84% 무수정 발송
                </div>
              </div>
            </div>
          </ScrollReveal>

          {/* PT 스튜디오 대표님 후기 카드 3개 */}
          <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-3">
            {PILOT_REVIEWS.map((review, idx) => (
              <ScrollReveal key={review.studio} delay={0.06 * (idx + 1)}>
                <div className="flex h-full flex-col justify-between rounded-3xl border border-white/80 bg-white/85 p-6 shadow-sm ring-1 ring-slate-200/60 backdrop-blur-md transition hover:bg-white/95 dark:border-slate-700/70 dark:bg-slate-800/80 dark:ring-slate-700/60 dark:hover:bg-slate-800">
                  <div>
                    <span className="inline-block rounded-lg bg-emerald-50 px-2.5 py-1 text-xs font-extrabold text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-200">
                      {review.focus}
                    </span>
                    <p className="mt-3 text-base font-medium leading-relaxed text-slate-800 dark:text-slate-200">
                      &ldquo;{review.quote}&rdquo;
                    </p>
                  </div>
                  <div className="mt-5 border-t border-slate-100 pt-4 dark:border-slate-700">
                    <div className="text-sm font-extrabold text-[#0F172A] dark:text-[#F8FAFC]">
                      {review.author}
                    </div>
                    <div className="text-xs font-semibold text-[#10B981]">
                      {review.studio}
                    </div>
                  </div>
                </div>
              </ScrollReveal>
            ))}
          </div>

          {/* 하단 CTA */}
          <ScrollReveal delay={0.08} className="mt-12">
            <div className="rounded-3xl border border-white/80 bg-white/90 px-6 py-10 text-center shadow-lg ring-1 ring-slate-200/60 backdrop-blur-md dark:border-slate-700/70 dark:bg-slate-800/85 dark:ring-slate-700 sm:px-12">
              <h3 className="text-2xl font-extrabold text-[#0F172A] dark:text-[#F8FAFC] sm:text-3xl">
                지금 우리 스튜디오 전용 J·S·M 운영 비서를 시작해 보세요
              </h3>
              <div className="mt-6 flex flex-col items-center justify-center gap-3 sm:flex-row">
                <ShimmerLink
                  href="/workspace"
                  className="min-h-[54px] w-full items-center justify-center rounded-2xl bg-[#10B981] px-7 py-3 text-base font-extrabold text-white shadow-lg shadow-emerald-500/20 transition hover:bg-emerald-600 sm:w-auto"
                >
                  상담 비서 실행하기
                  <ArrowRight className="h-5 w-5" />
                </ShimmerLink>
                <Link
                  href="/workspace?tab=setup"
                  className="inline-flex min-h-[54px] w-full items-center justify-center rounded-2xl border border-slate-200 bg-white px-7 py-3 text-base font-bold text-[#0F172A] transition hover:bg-slate-50 dark:border-slate-600 dark:bg-slate-700 dark:text-slate-100 dark:hover:bg-slate-600 sm:w-auto"
                >
                  1분 만에 우리 매장 등록하기
                </Link>
              </div>
            </div>
          </ScrollReveal>
        </div>
      </section>

      {/* 푸터 */}
      <footer className="relative z-10 border-t border-slate-200/60 bg-white/70 px-4 py-10 text-center backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/75">
        <p className="text-sm font-extrabold text-[#0F172A] dark:text-[#F8FAFC]">
          J·S·M (Joy · Safe · Mate) — 창업자의 이니셜을 걸고 사장님의 매장을
          지키는 3인 1조 AI 운영 파트너
        </p>
        <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
          © {new Date().getFullYear()} J·S·M PT 운영 비서 · 1인 PT·필라테스 스튜디오 전용 AI 솔루션
        </p>
      </footer>

      {/* 우측 하단 차분한 'S' 빠른 체험 버튼 */}
      <FloatingPetS />
    </div>
  );
}

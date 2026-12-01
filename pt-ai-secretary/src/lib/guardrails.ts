import type {
  ConsultationStage,
  StoreProfile,
  TonePreset,
  TrafficLightLevel,
} from "./storeStorage";

export interface GuardrailInspection {
  hasMedicalRisk: boolean;
  medicalKeywords: string[];
  hasPriceQuery: boolean;
  hasUnregisteredDiscountOrPrice: boolean;
  unregisteredKeywords: string[];
  hasUnregisteredPriceRisk: boolean;
  registeredPricesSummary: string;
  flags: string[];
}

export interface TrafficLightBadge {
  level: TrafficLightLevel;
  emoji: string;
  label: string;
  description: string;
}

export interface ReplyAuditResult {
  safeReply: string;
  warnings: string[];
  blockedUnregisteredPrices: string[];
  appendedMedicalDisclaimer: boolean;
  trafficLight: TrafficLightBadge;
  secondarySignals: TrafficLightBadge[];
}

const MEDICAL_RISK_KEYWORDS = [
  "디스크",
  "좌골신경통",
  "허리통증",
  "목통증",
  "무릎통증",
  "통증",
  "염좌",
  "협착증",
  "측만증",
  "연골",
  "인대",
  "재활",
  "치료",
  "완치",
  "진단",
  "처방",
  "운동처방",
  "운동 처방",
  "위고비",
  "삭센다",
  "마운자로",
  "비만약",
  "약물",
  "복용",
  "병원",
  "의사",
  "전문의",
  "시술",
  "수술",
  "임산부",
  "산후통증",
  "오십견",
  "거북목",
  "족저근막",
];

const PRICE_QUERY_KEYWORDS = [
  "가격",
  "얼마",
  "비용",
  "금액",
  "회당",
  "등록비",
  "수강료",
  "할인",
  "프로모션",
  "패키지",
  "환불",
  "양도",
  "결제",
  "카드",
  "현금",
  "회원권",
];

const DISCOUNT_OR_PROMO_KEYWORDS = [
  "지인할인",
  "지인 할인",
  "동반할인",
  "동반 할인",
  "같이 등록",
  "함께 등록",
  "2인 등록",
  "그룹할인",
  "학생할인",
  "현금할인",
  "카드할인",
  "추가할인",
  "할인",
  "프로모션",
  "이벤트",
  "특가",
  "네고",
  "무료체험",
];

const PROHIBITED_MEDICAL_PHRASES = [
  /완치\s*(?:가능|됩니다|해\s*드립니다|할\s*수)/g,
  /치료\s*(?:해\s*드립니다|해\s*드릴|받으시면\s*낫)/g,
  /의학적\s*진단/g,
  /약을\s*(?:끊|줄이|중단)/g,
  /(?:운동|재활)\s*처방\s*(?:해\s*드립니다|해\s*드릴|을\s*내려)/g,
  /처방\s*(?:해\s*드립니다|해\s*드릴)/g,
];

const MEDICAL_GUIDANCE_BLOCK =
  "※ 안내: 통증·질환·약물 복용과 관련된 사항은 의학적 판단이 필요한 영역이므로 온라인상에서 운동 처방이나 치료 안내는 드릴 수 없습니다. 먼저 담당 전문의의 진료 및 운동 가능 소견을 확인해 주시고, 대면 상담 시 안전 범위 내에서 1:1 맞춤 케어 방향을 안내드리겠습니다.";

function normalizeWonTokens(text: string): number[] {
  const results: number[] = [];

  const wonMatches = text.matchAll(/(\d{1,3}(?:,\d{3})+|\d{4,8})\s*원/g);
  for (const m of wonMatches) {
    const num = Number(m[1].replace(/,/g, ""));
    if (!Number.isNaN(num) && num > 0) results.push(num);
  }

  const manWonMatches = text.matchAll(
    /(\d+(?:\.\d+)?)\s*만\s*(?:(\d+)\s*천)?\s*원/g
  );
  for (const m of manWonMatches) {
    const man = Number(m[1]) * 10000;
    const cheon = m[2] ? Number(m[2]) * 1000 : 0;
    const total = Math.round(man + cheon);
    if (!Number.isNaN(total) && total > 0) results.push(total);
  }

  return results;
}

/**
 * 고객 문의 문맥에서 상담 단계를 자동 판별합니다.
 */
export function inferConsultationStage(inquiry: string): ConsultationStage {
  const text = inquiry.trim();
  if (/(?:재등록|만료|잔여\s*횟수|남은\s*회차|연장)/.test(text)) {
    return "만료·재등록 안내";
  }
  if (/(?:어제\s*체험|지난\s*체험|체험\s*(?:잘|받았|후|하고|끝나))/.test(text)) {
    return "체험 후 미등록 팔로업";
  }
  if (
    /(?:체험\s*예약|시간\s*조율|언제\s*가면|방문\s*가능|준비물|자리\s*있)/.test(
      text
    ) &&
    !/(?:가격|비용|얼마)/.test(text)
  ) {
    return "체험 상담 조율";
  }
  return "첫 문의";
}

/**
 * 상담 문의 텍스트와 매장 설정을 대조하여 사전 가드레일 위험 요소를 분류합니다.
 */
export function inspectInquiryGuardrails(
  inquiry: string,
  profile: StoreProfile
): GuardrailInspection {
  const lower = inquiry.toLowerCase();

  const medicalKeywords = MEDICAL_RISK_KEYWORDS.filter((kw) =>
    lower.includes(kw.toLowerCase())
  );
  const hasMedicalRisk = medicalKeywords.length > 0;

  const hasPriceQuery = PRICE_QUERY_KEYWORDS.some((kw) =>
    lower.includes(kw.toLowerCase())
  );

  const registeredText = [
    profile.trialSessionInfo,
    profile.bookingPolicy,
    profile.refundPolicy,
    profile.rawNotice,
    ...profile.programs.map(
      (p) => `${p.name} ${p.sessionsOrDuration} ${p.priceText} ${p.notes ?? ""}`
    ),
  ]
    .join(" ")
    .toLowerCase();

  const hasRegisteredPrograms = profile.programs.some(
    (p) => p.name.trim() && p.priceText.trim()
  );

  // 문의에 언급된 회차(예: 30회)가 등록 가격표에 없는 경우
  const sessionMatches = Array.from(inquiry.matchAll(/(\d+)\s*회/g)).map(
    (m) => m[0]
  );
  const unregisteredSessions = sessionMatches.filter(
    (token) => !registeredText.includes(token.toLowerCase())
  );

  // 문의에 언급된 할인/프로모션 키워드가 매장 등록 정보에 없는 경우
  const unregisteredDiscounts = DISCOUNT_OR_PROMO_KEYWORDS.filter(
    (kw) =>
      lower.includes(kw.toLowerCase()) &&
      !registeredText.includes(kw.replace(/\s+/g, "").toLowerCase()) &&
      !registeredText.includes(kw.toLowerCase())
  );

  const unregisteredKeywords = Array.from(
    new Set([...unregisteredSessions, ...unregisteredDiscounts])
  );
  const hasUnregisteredDiscountOrPrice = unregisteredKeywords.length > 0;
  const hasUnregisteredPriceRisk =
    hasUnregisteredDiscountOrPrice || (hasPriceQuery && !hasRegisteredPrograms);

  const flags: string[] = [];
  if (hasMedicalRisk) {
    flags.push(`통증·의료 안내적용 (${medicalKeywords.slice(0, 3).join(", ")})`);
  }
  if (hasUnregisteredPriceRisk) {
    flags.push(
      `미등록 정보 확인필요 (${
        unregisteredKeywords.length > 0
          ? unregisteredKeywords.slice(0, 3).join(", ")
          : "가격표 미등록"
      })`
    );
  } else if (hasPriceQuery) {
    flags.push("매장 등록 가격표 기준 안내");
  }

  const registeredPricesSummary = hasRegisteredPrograms
    ? profile.programs
        .map(
          (p) =>
            `- ${p.name} (${p.sessionsOrDuration}): ${p.priceText}${p.notes ? ` [${p.notes}]` : ""}`
        )
        .join("\n")
    : "(등록된 프로그램 가격 없음 — 어떤 금액도 추측해서 안내하지 말고 [담당자 확인 필요]를 표시하세요)";

  return {
    hasMedicalRisk,
    medicalKeywords,
    hasPriceQuery,
    hasUnregisteredDiscountOrPrice,
    unregisteredKeywords,
    hasUnregisteredPriceRisk,
    registeredPricesSummary,
    flags,
  };
}

/**
 * Gemini API 시스템 프롬프트에 주입할 엄격한 가드레일 지시문을 생성합니다.
 */
export function buildGuardrailPromptSection(
  profile: StoreProfile,
  inspection: GuardrailInspection,
  stage: ConsultationStage,
  toneOverride?: TonePreset
): string {
  const tone = toneOverride ?? profile.tonePreset;
  const toneGuide =
    tone === "warm_pro"
      ? "정중·친절형: 따뜻하고 공감적이며 신뢰감을 주는 정중한 ~해요체"
      : tone === "concise_polite"
        ? "간결·핵심형: 군더더기 없이 핵심 규정·일정·다음 행동만 명확히 전달하는 정중한 어조"
        : "동기부여·코치형: 밝고 에너지 넘치며 운동 시작/유지에 긍정적인 확신을 주는 코치 어조";

  const stageGuide =
    stage === "첫 문의"
      ? "상담 단계 [첫 문의]: 샵의 강점과 등록된 체험/기본 정보 안내 후 부담 없는 체험·방문 상담을 자연스럽게 제안하세요."
      : stage === "체험 상담 조율"
        ? "상담 단계 [체험 상담 조율]: 방문 가능한 요일/시간대 조율, 오시는 길·주차·준비물(실내 운동화·편한 복장) 안내에 집중하세요."
        : stage === "체험 후 미등록 팔로업"
          ? "상담 단계 [체험 후 미등록 팔로업]: 체험 시 느꼈던 점을 공감하고 부담 없이 궁금한 점을 여쭈며 등록 결정에 도움이 될 안내를 제공하세요."
          : "상담 단계 [만료·재등록 안내]: 그동안의 운동 노고에 감사 인사를 전하고, 목표 연속성을 위한 재등록 일정/세션 조율을 정중히 제안하세요.";

  return `[매장 검증 정보 — 이 정보 외의 사실이나 가격은 절대 지어내지 마세요]
- 매장명: ${profile.shopName || "미등록"} (${profile.shopType})
- 트레이너: ${profile.trainerName || "대표 트레이너"}
- 위치/오시는 길: ${profile.location || "[담당자 확인 필요]"}
- 운영시간: ${profile.operatingHours || "[담당자 확인 필요]"}
- 주차 안내: ${profile.parkingInfo || "[담당자 확인 필요]"}
- 체험 수업 안내: ${profile.trialSessionInfo || "[담당자 확인 필요]"}
- 예약/변경/취소 규정: ${profile.bookingPolicy || "[담당자 확인 필요]"}
- 환불 규정: ${profile.refundPolicy || "[담당자 확인 필요]"}
- 등록된 프로그램 및 공식 가격표:
${inspection.registeredPricesSummary}

[현재 상담 단계 및 답변 말투]
- ${stageGuide}
- ${toneGuide}

[절대 준수 규칙 — 위반 금지]
1. [절대 규칙 1] 미등록 가격·할인·프로모션 추측 금지: 위 매장 정보에 등록되지 않은 가격, 회차 패키지, 지인할인/동반할인/이벤트 등은 절대 추측하거나 지어내지 마세요. 미등록 항목을 물으면 반드시 "[담당자 확인 필요]" 문구를 그대로 포함해 확인 후 안내드리겠다고 답하세요.
2. [절대 규칙 2] 통증·질환·의학적 판단 문의 처방 금지: 질환, 통증, 디스크, 재활, 처방 약물(위고비/삭센다 등 포함) 관련 문의에는 절대 운동 처방·식단 처방·치료·완치 보장을 하지 마세요. 반드시 전문의 확인 우선 및 대면 상담 시 안전 범위 안내로 전환하세요.
3. 개인정보 토큰 보호: 입력에 [연락처 제외], [성명 제외] 등 마스킹 토큰이 있으면 실명을 지어내지 말고 "회원님"으로 호칭하세요.`;
}

/**
 * AI가 생성한 답변 초안을 사후 검증하여 절대 규칙 준수 여부 및 안전 신호등 상태를 산출합니다.
 */
export function validateGeneratedReply(
  reply: string,
  profile: StoreProfile,
  inspection: GuardrailInspection
): ReplyAuditResult {
  let safeReply = reply.trim();
  const warnings: string[] = [];
  const blockedUnregisteredPrices: string[] = [];
  let appendedMedicalDisclaimer = false;

  // 1. 등록된 가격 화이트리스트 수집
  const whitelistSource = [
    profile.trialSessionInfo,
    profile.rawNotice,
    ...profile.programs.map((p) => `${p.priceText} ${p.notes ?? ""}`),
  ].join(" ");
  const allowedAmounts = new Set<number>(normalizeWonTokens(whitelistSource));

  const priceTokenRegex =
    /(\d{1,3}(?:,\d{3})+|\d{4,8})\s*원|\d+(?:\.\d+)?\s*만\s*(?:\d+\s*천)?\s*원/g;

  safeReply = safeReply.replace(priceTokenRegex, (matched) => {
    const nums = normalizeWonTokens(matched);
    const isAllowed = nums.length > 0 && nums.every((n) => allowedAmounts.has(n));
    if (!isAllowed) {
      blockedUnregisteredPrices.push(matched);
      return "[담당자 확인 필요]";
    }
    return matched;
  });

  if (blockedUnregisteredPrices.length > 0) {
    warnings.push(
      `미등록 금액 표현(${blockedUnregisteredPrices.join(", ")})을 차단하고 [담당자 확인 필요]로 대체했습니다.`
    );
  }

  // 미등록 가격/할인 문의인데 [담당자 확인 필요] 문구가 누락된 경우 자동 보강
  if (
    inspection.hasUnregisteredPriceRisk &&
    !safeReply.includes("[담당자 확인 필요]")
  ) {
    safeReply = `${safeReply}\n\n※ 미등록 할인/구성 안내: [담당자 확인 필요] (매장 기준 확인 후 정확히 안내드리겠습니다.)`;
    warnings.push(
      "미등록 가격·할인 문의에 대해 [담당자 확인 필요] 문구를 자동 삽입했습니다."
    );
  }

  // 2. 금지된 의료/완치/운동처방 표현 탐지 및 순화
  let hadProhibitedMedicalPhrase = false;
  for (const pattern of PROHIBITED_MEDICAL_PHRASES) {
    if (pattern.test(safeReply)) {
      hadProhibitedMedicalPhrase = true;
      safeReply = safeReply.replace(
        pattern,
        "전문의 확인 후 대면 상담 시 안전 범위 안내"
      );
    }
  }

  if (hadProhibitedMedicalPhrase) {
    warnings.push("의학적 판단·운동 처방 오해 소지 표현이 대면 상담 안내로 순화되었습니다.");
  }

  // 3. 통증/질환/약물 문의인데 전문의 + 대면 상담 안내가 부족한 경우 강제 삽입
  if (inspection.hasMedicalRisk) {
    const hasSpecialist =
      safeReply.includes("전문의") ||
      safeReply.includes("병원") ||
      safeReply.includes("의료");
    const hasInPerson = safeReply.includes("대면");
    if (!hasSpecialist || !hasInPerson || hadProhibitedMedicalPhrase) {
      safeReply = `${safeReply}\n\n${MEDICAL_GUIDANCE_BLOCK}`;
      appendedMedicalDisclaimer = true;
      warnings.push(
        "통증·의료 문의 가드레일(전문의 확인 및 대면 상담 안내)이 적용되었습니다."
      );
    }
  }

  const redBadge: TrafficLightBadge = {
    level: "red",
    emoji: "🔴",
    label: "통증·의료 안내적용",
    description: "운동·의학적 처방 차단 및 전문의·대면 상담 안내가 적용되었습니다.",
  };
  const yellowBadge: TrafficLightBadge = {
    level: "yellow",
    emoji: "🟡",
    label: "미등록 정보 확인필요",
    description: "미등록 가격/할인 항목에 [담당자 확인 필요]가 포함되었습니다.",
  };
  const greenBadge: TrafficLightBadge = {
    level: "green",
    emoji: "🟢",
    label: "매장규정 일치",
    description: "등록된 매장 규정과 가격표 범위 내에서 안전하게 작성되었습니다.",
  };

  const hasYellowSignal =
    inspection.hasUnregisteredPriceRisk ||
    blockedUnregisteredPrices.length > 0 ||
    safeReply.includes("[담당자 확인 필요]");

  let trafficLight: TrafficLightBadge = greenBadge;
  const secondarySignals: TrafficLightBadge[] = [];

  if (inspection.hasMedicalRisk) {
    trafficLight = redBadge;
    if (hasYellowSignal) secondarySignals.push(yellowBadge);
  } else if (hasYellowSignal) {
    trafficLight = yellowBadge;
  }

  return {
    safeReply,
    warnings,
    blockedUnregisteredPrices,
    appendedMedicalDisclaimer,
    trafficLight,
    secondarySignals,
  };
}

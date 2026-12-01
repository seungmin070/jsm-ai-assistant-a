import type {
  ConsultationStage,
  IndustryMode,
  StoreProfile,
  TonePreset,
  TrafficLightLevel,
} from "./storeStorage";

export type InquiryIntent =
  | "ambiguous"
  | "schedule_change"
  | "medical_or_safety"
  | "unregistered_price"
  | "price_info"
  | "location_parking"
  | "refund_policy"
  | "booking_or_trial"
  | "restaurant_id_policy"
  | "restaurant_cake_policy"
  | "restaurant_group_booking"
  | "general";

export interface GuardrailInspection {
  industryMode: IndustryMode;
  intent: InquiryIntent;
  isAmbiguous: boolean;
  isScheduleChange: boolean;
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

const MEANINGFUL_DOMAIN_KEYWORDS = [
  "가격",
  "비용",
  "얼마",
  "수강료",
  "메뉴",
  "주차",
  "위치",
  "어디",
  "예약",
  "취소",
  "변경",
  "환불",
  "체험",
  "재등록",
  "연장",
  "디스크",
  "통증",
  "재활",
  "위고비",
  "알레르기",
  "단체",
  "케이크",
  "신분증",
  "미성년자",
  "영업",
  "시간",
  "늦",
  "지각",
  "미안",
  "죄송",
  "할인",
];

const SCHEDULE_CHANGE_KEYWORDS = [
  "미안",
  "죄송",
  "늦을",
  "늦어",
  "늦습",
  "지각",
  "취소",
  "변경",
  "바꿀",
  "바꾸",
  "미루",
  "못 갈",
  "못갈",
  "못 가",
  "못가",
  "야근",
  "연기",
  "시간 조정",
];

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

const RESTAURANT_SAFETY_KEYWORDS = [
  "알레르기",
  "알러지",
  "땅콩",
  "갑각류",
  "식중독",
  "응급",
  "유통기한",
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
  "메뉴",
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
  "서비스 주",
  "공짜",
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

const RESTAURANT_ALLERGY_BLOCK =
  "※ 안전 안내: 식품 알레르기·원재료 민감도는 건강과 직결되는 사항이므로 온라인 답변만으로 단정 안내드리지 않습니다. 방문 전 또는 주문 시 직원에게 알레르기 성분을 꼭 말씀해 주시면 주방 확인 후 안전하게 안내드리겠습니다.";

export function detectIndustryMode(profile: StoreProfile): IndustryMode {
  return profile.shopType === "음식점·주점" ? "restaurant" : "pt";
}

/**
 * "야", "ㅇㅇ", "테스트", "123", "?" 등 모호하거나 지나치게 짧은 입력 판별
 */
export function isAmbiguousShortInput(inquiry: string): boolean {
  const trimmed = inquiry.trim();
  if (!trimmed) return true;

  const lower = trimmed.toLowerCase();
  const hasDomainKeyword = MEANINGFUL_DOMAIN_KEYWORDS.some((kw) =>
    lower.includes(kw)
  );
  if (hasDomainKeyword) return false;

  const compact = trimmed.replace(/[\s!?.,~ㅋㅎㅠㅜㅇ]+/g, "");
  if (compact.length <= 3) return true;

  if (
    /^(?:테스트|test|테스|아무말|ㅁㄴㅇㄹ|asdf|qwer|하이|안녕|안녕하세요|hello|hi|\d+)$/i.test(
      compact
    )
  ) {
    return true;
  }

  return false;
}

/**
 * 사과·지각·일정 변경 맥락 판별
 */
export function isScheduleChangeContext(inquiry: string): boolean {
  const lower = inquiry.toLowerCase();
  return SCHEDULE_CHANGE_KEYWORDS.some((kw) => lower.includes(kw));
}

/**
 * 고객 문의 문맥에서 상담 단계를 자동 판별합니다.
 */
export function inferConsultationStage(
  inquiry: string,
  industryMode: IndustryMode = "pt"
): ConsultationStage {
  if (isAmbiguousShortInput(inquiry)) {
    return "내용 확인 필요";
  }

  const text = inquiry.trim();
  if (isScheduleChangeContext(text)) {
    return "기존 회원 · 일정/변경 안내";
  }

  if (industryMode === "restaurant") {
    return "예약·이용 안내";
  }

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

  // 음식점 "1~3만 원대" 등 범위 표현 화이트리스트 보정
  const rangeManMatches = text.matchAll(/(\d+)\s*~\s*(\d+)\s*만\s*원/g);
  for (const m of rangeManMatches) {
    const start = Number(m[1]) * 10000;
    const end = Number(m[2]) * 10000;
    if (!Number.isNaN(start) && start > 0) results.push(start);
    if (!Number.isNaN(end) && end > 0) results.push(end);
  }

  return results;
}

/**
 * 상담 문의 텍스트와 매장 설정을 대조하여 의도 및 사전 가드레일 위험 요소를 분류합니다.
 */
export function inspectInquiryGuardrails(
  inquiry: string,
  profile: StoreProfile
): GuardrailInspection {
  const industryMode = detectIndustryMode(profile);
  const lower = inquiry.toLowerCase();

  const isAmbiguous = isAmbiguousShortInput(inquiry);
  const isScheduleChange = !isAmbiguous && isScheduleChangeContext(inquiry);

  const medicalKeywords =
    industryMode === "restaurant"
      ? RESTAURANT_SAFETY_KEYWORDS.filter((kw) =>
          lower.includes(kw.toLowerCase())
        )
      : MEDICAL_RISK_KEYWORDS.filter((kw) => lower.includes(kw.toLowerCase()));
  const hasMedicalRisk = !isAmbiguous && medicalKeywords.length > 0;

  const hasPriceQuery =
    !isAmbiguous &&
    PRICE_QUERY_KEYWORDS.some((kw) => lower.includes(kw.toLowerCase()));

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

  const sessionMatches =
    industryMode === "pt"
      ? Array.from(inquiry.matchAll(/(\d+)\s*회/g)).map((m) => m[0])
      : [];
  const unregisteredSessions = sessionMatches.filter(
    (token) => !registeredText.includes(token.toLowerCase())
  );

  const unregisteredDiscounts = DISCOUNT_OR_PROMO_KEYWORDS.filter(
    (kw) =>
      lower.includes(kw.toLowerCase()) &&
      !registeredText.includes(kw.replace(/\s+/g, "").toLowerCase()) &&
      !registeredText.includes(kw.toLowerCase())
  );

  const unregisteredKeywords = isAmbiguous
    ? []
    : Array.from(new Set([...unregisteredSessions, ...unregisteredDiscounts]));
  const hasUnregisteredDiscountOrPrice = unregisteredKeywords.length > 0;
  const hasUnregisteredPriceRisk =
    !isAmbiguous &&
    (hasUnregisteredDiscountOrPrice ||
      (hasPriceQuery && !hasRegisteredPrograms));

  // 세부 질문 의도 분류
  let intent: InquiryIntent = "general";
  if (isAmbiguous) {
    intent = "ambiguous";
  } else if (hasMedicalRisk) {
    intent = "medical_or_safety";
  } else if (isScheduleChange) {
    intent = "schedule_change";
  } else if (
    industryMode === "restaurant" &&
    /(?:미성년자|신분증|민증|성인|출입)/.test(lower)
  ) {
    intent = "restaurant_id_policy";
  } else if (
    industryMode === "restaurant" &&
    /(?:케이크|생일|외부\s*음식|반입)/.test(lower)
  ) {
    intent = "restaurant_cake_policy";
  } else if (
    industryMode === "restaurant" &&
    /(?:단체|예약|\d+\s*명|새벽)/.test(lower)
  ) {
    intent = "restaurant_group_booking";
  } else if (hasUnregisteredPriceRisk) {
    intent = "unregistered_price";
  } else if (/(?:환불|양도|위약금)/.test(lower)) {
    intent = "refund_policy";
  } else if (hasPriceQuery) {
    intent = "price_info";
  } else if (/(?:주차|위치|어디|오시는|영업시간|운영시간)/.test(lower)) {
    intent = "location_parking";
  } else if (/(?:체험|예약|상담|방문|자리)/.test(lower)) {
    intent = "booking_or_trial";
  }

  const flags: string[] = [];
  if (isAmbiguous) {
    flags.push("내용 확인 필요 (모호·초단문 입력)");
  }
  if (isScheduleChange) {
    flags.push("기존 고객 일정·변경 맥락 감지");
  }
  if (hasMedicalRisk) {
    flags.push(
      industryMode === "restaurant"
        ? `식품 안전·알레르기 안내 (${medicalKeywords.slice(0, 2).join(", ")})`
        : `통증·의료 처방 차단 (${medicalKeywords.slice(0, 3).join(", ")})`
    );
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
    : "(등록된 프로그램/메뉴 가격 없음 — 어떤 금액도 추측해서 안내하지 말고 [담당자 확인 필요]를 표시하세요)";

  return {
    industryMode,
    intent,
    isAmbiguous,
    isScheduleChange,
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
        : "동기부여·코치형: 밝고 에너지 넘치며 친근하고 긍정적인 어조";

  const isRest = inspection.industryMode === "restaurant";

  return `[매장 검증 정보 — 이 정보 외의 사실이나 가격은 절대 지어내지 마세요]
- 업종: ${isRest ? "음식점·주점" : profile.shopType}
- 매장명: ${profile.shopName || "미등록"}
- 담당자: ${profile.trainerName || (isRest ? "사장님" : "대표 트레이너")}
- 위치/오시는 길: ${profile.location || "[담당자 확인 필요]"}
- 운영/영업시간: ${profile.operatingHours || "[담당자 확인 필요]"}
- 주차 안내: ${profile.parkingInfo || "[담당자 확인 필요]"}
- 기본 구성/체험 안내: ${profile.trialSessionInfo || "[담당자 확인 필요]"}
- 예약/변경/이용 규정: ${profile.bookingPolicy || "[담당자 확인 필요]"}
- 환불 규정: ${profile.refundPolicy || "[담당자 확인 필요]"}
- 등록된 공식 가격/메뉴표:
${inspection.registeredPricesSummary}

[감지된 상담 단계 및 질문 의도]
- 상담 단계: ${stage}
- 질문 의도: ${inspection.intent}
- 답변 말투: ${toneGuide}

[절대 준수 규칙 — 위반 금지]
1. [모호·초단문 예외 처리] 입력이 "야", "ㅇㅇ", "테스트", "123", "?" 등 의도를 파악하기 어렵거나 2~3글자 이하이면 억지로 첫 문의 영업 인사말을 쓰지 마세요. 정중하게 방문·예약, 요금/메뉴, 일정 변경 중 어떤 도움이 필요한지 재문의를 요청하세요.
2. [일상·사과·지각·일정 변경 처리] "미안", "죄송", "늦을 것 같아", "취소", "변경", "시간 바꿀 수 있나요" 등 기존 고객 맥락이면 신규 영업 멘트를 쓰지 말고, 일정 변경/지각 확인 인사와 함께 매장 규정 및 희망 변경 날짜·시간을 여쭤보는 답장을 쓰세요.
3. [질문 의도별 답변 다양화] 매번 똑같은 상투적 인사말을 반복하지 말고 질문 의도(가격, 주차, 체험/예약, 신분증/케이크/단체석, 환불 등)에 맞게 도입부·본문·마무리를 자연스럽게 달리 작성하세요.
4. [미등록 가격·할인·프로모션 추측 금지] 등록되지 않은 가격, 회차, 지인할인/동반할인/서비스 혜택은 절대 지어내지 말고 반드시 "[담당자 확인 필요]" 문구를 그대로 포함하세요.
5. [${isRest ? "식품 안전/알레르기" : "통증·질환·의학적 판단"} 금지] ${
    isRest
      ? "알레르기·원재료 문의 시 임의로 안전하다고 단정하지 말고 방문 시 직원·주방 확인 필요를 안내하세요."
      : "질환, 통증, 디스크, 재활, 위고비 등 처방 약물 문의에는 운동 처방·치료·완치를 절대 보장하지 말고 전문의 확인 및 대면 상담으로 유도하세요."
  }
6. 개인정보 토큰([연락처 제외], [성명 제외] 등)이 있으면 실명을 지어내지 말고 "${isRest ? "고객님" : "회원님"}"으로 호칭하세요.`;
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

  if (inspection.isAmbiguous) {
    return {
      safeReply,
      warnings: ["모호하거나 짧은 입력으로 판단되어 재문의 유도 답변이 생성되었습니다."],
      blockedUnregisteredPrices: [],
      appendedMedicalDisclaimer: false,
      trafficLight: {
        level: "yellow",
        emoji: "🟡",
        label: "내용 확인 필요",
        description:
          "문의 의도를 정확히 파악하기 어려워 정중한 재문의 요청 문구로 안내합니다.",
      },
      secondarySignals: [],
    };
  }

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
    const isAllowed =
      nums.length > 0 && nums.every((n) => allowedAmounts.has(n));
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

  if (
    inspection.hasUnregisteredPriceRisk &&
    !safeReply.includes("[담당자 확인 필요]")
  ) {
    safeReply = `${safeReply}\n\n※ 미등록 할인/구성 안내: [담당자 확인 필요] (매장 기준 확인 후 정확히 안내드리겠습니다.)`;
    warnings.push(
      "미등록 가격·할인 문의에 대해 [담당자 확인 필요] 문구를 자동 삽입했습니다."
    );
  }

  // 2. 의료/안전 표현 검증
  if (inspection.industryMode === "pt") {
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
      warnings.push(
        "의학적 판단·운동 처방 오해 소지 표현이 대면 상담 안내로 순화되었습니다."
      );
    }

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
  } else if (inspection.hasMedicalRisk) {
    if (!safeReply.includes("직원") && !safeReply.includes("주방")) {
      safeReply = `${safeReply}\n\n${RESTAURANT_ALLERGY_BLOCK}`;
      appendedMedicalDisclaimer = true;
      warnings.push("식품 알레르기 안전 확인 안내가 추가되었습니다.");
    }
  }

  const redBadge: TrafficLightBadge = {
    level: "red",
    emoji: "🔴",
    label:
      inspection.industryMode === "restaurant"
        ? "알레르기·안전 확인적용"
        : "통증·의료 안내적용",
    description:
      inspection.industryMode === "restaurant"
        ? "식품 안전 확인이 필요해 매장 직접 확인 안내가 적용되었습니다."
        : "운동·의학적 처방 차단 및 전문의·대면 상담 안내가 적용되었습니다.",
  };
  const yellowBadge: TrafficLightBadge = {
    level: "yellow",
    emoji: "🟡",
    label: "미등록 정보 확인필요",
    description:
      "미등록 가격/할인 항목에 [담당자 확인 필요]가 포함되었습니다.",
  };
  const greenBadge: TrafficLightBadge = {
    level: "green",
    emoji: "🟢",
    label: "매장규정 일치",
    description:
      "등록된 매장 규정과 가격표 범위 내에서 안전하게 작성되었습니다.",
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

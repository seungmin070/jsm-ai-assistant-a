import { NextRequest, NextResponse } from "next/server";
import { maskPII } from "@/lib/piiMasker";
import {
  buildGuardrailPromptSection,
  detectIndustryMode,
  inferConsultationStage,
  inspectInquiryGuardrails,
  validateGeneratedReply,
  type GuardrailInspection,
} from "@/lib/guardrails";
import type {
  ConsultationStage,
  IndustryMode,
  InquiryChannel,
  ProgramPrice,
  StoreProfile,
  TonePreset,
} from "@/lib/storeStorage";

const GEMINI_MODEL_CHAIN = [
  "gemini-4-hydrogen",
  "gemini-3.8-flash",
  "gemini-4-argon",
] as const;

interface GenerateReplyRequest {
  mode?:
    | "generate_reply"
    | "parse_notice"
    | "generate_review_reply"
    | "generate_promo";
  inquiry?: string;
  channel?: InquiryChannel;
  stage?: ConsultationStage | "auto";
  tonePreset?: TonePreset;
  trainerMemo?: string;
  storeProfile?: StoreProfile;
  rawNotice?: string;
  industryMode?: IndustryMode;
  // Joy 리뷰 답글용
  reviewText?: string;
  rating?: number;
  // Mate SNS 홍보용
  keyword?: string;
  promoChannel?: "인스타그램" | "네이버 플레이스";
}

interface ParsedNoticeResult {
  shopName?: string;
  trainerName?: string;
  location?: string;
  operatingHours?: string;
  parkingInfo?: string;
  trialSessionInfo?: string;
  bookingPolicy?: string;
  refundPolicy?: string;
  programs: ProgramPrice[];
}

function getApiKey(): string | null {
  const key = (
    process.env.GEMINI_API_KEY || process.env.NEXT_PUBLIC_GEMINI_API_KEY
  )?.trim();
  if (!key || key === "your_gemini_api_key_here") return null;
  return key;
}

async function callGeminiWithModel<T>(
  modelName: string,
  apiKey: string,
  systemInstruction: string,
  userPrompt: string
): Promise<T> {
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${modelName}:generateContent`;

  const res = await fetch(endpoint, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-goog-api-key": apiKey,
    },
    body: JSON.stringify({
      systemInstruction: {
        parts: [{ text: systemInstruction }],
      },
      contents: [
        {
          role: "user",
          parts: [{ text: userPrompt }],
        },
      ],
      generationConfig: {
        temperature: 0.45,
        responseMimeType: "application/json",
      },
    }),
  });

  if (!res.ok) {
    const errBody = await res.text().catch(() => "");
    throw new Error(
      `[${modelName}] HTTP ${res.status}: ${errBody.slice(0, 200)}`
    );
  }

  const data = (await res.json()) as {
    candidates?: Array<{
      content?: {
        parts?: Array<{ text?: string }>;
      };
    }>;
  };

  const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!rawText) {
    throw new Error(`[${modelName}] Gemini API 응답 본문이 비어 있습니다.`);
  }

  const cleaned = rawText
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/```\s*$/i, "")
    .trim();

  return JSON.parse(cleaned) as T;
}

/**
 * 1순위: gemini-4-hydrogen -> 2순위: gemini-3.8-flash -> 3순위: gemini-4-argon 자동 폴백
 */
async function callGeminiJson<T>(
  apiKey: string,
  systemInstruction: string,
  userPrompt: string
): Promise<{ data: T; usedModel: string }> {
  let lastError: unknown;
  for (const modelName of GEMINI_MODEL_CHAIN) {
    try {
      const data = await callGeminiWithModel<T>(
        modelName,
        apiKey,
        systemInstruction,
        userPrompt
      );
      return { data, usedModel: modelName };
    } catch (err) {
      lastError = err;
    }
  }
  throw lastError instanceof Error
    ? lastError
    : new Error("모든 Gemini 모델 호출에 실패했습니다.");
}

function buildSmartFallbackReply(
  maskedInquiry: string,
  channel: InquiryChannel,
  stage: ConsultationStage,
  tone: TonePreset,
  trainerMemo: string,
  profile: StoreProfile,
  inspection: GuardrailInspection
): { reply: string; shortReply: string; checkPoints: string[] } {
  const shopName = profile.shopName || "저희 매장";
  const isRest = inspection.industryMode === "restaurant";
  const guestWord = isRest ? "고객님" : "회원님";

  // 1. 모호·초단문 입력 예외 처리 ("야", "ㅇㅇ", "테스트", "123", "?")
  if (inspection.isAmbiguous) {
    const clarify = isRest
      ? "방문·단체석 예약 문의, 메뉴·이용 안내, 반입·일정 변경 중 어떤 도움이 필요하신지 편하게 남겨주시면 확인 후 바로 안내해 드리겠습니다."
      : "방문·예약 문의, 이용 요금 안내, 일정 변경 중 어떤 도움이 필요하신지 편하게 남겨주시면 확인 후 바로 안내해 드리겠습니다.";

    const full = `${shopName}입니다.\n\n남겨주신 내용만으로는 정확한 문의 의도를 파악하기 어렵습니다. ${clarify}`;
    return {
      reply: full,
      shortReply: `남겨주신 내용만으로는 문의 의도를 파악하기 어렵습니다. ${clarify}`,
      checkPoints: ["모호·초단문 입력 감지", "정중한 재문의 유도"],
    };
  }

  // 2. 일상·사과·지각·일정 변경 맥락 ("미안", "죄송", "늦을 것 같아", "취소", "변경", "시간 바꿀 수 있나요")
  if (inspection.intent === "schedule_change") {
    const policyText =
      profile.bookingPolicy || "당일 취소·변경 규정 (사전 연락 시 조율)";
    const lateOrCancelNote = /(?:늦|지각)/.test(maskedInquiry)
      ? "조금 늦으시는 부분 확인했습니다. 오시는 길 안전히 오시고, 도착 예상 시간만 미리 한 번 더 말씀해 주세요."
      : "일정 변경(또는 취소) 문의 확인했습니다.";

    const refundExtra =
      /(?:환불)/.test(maskedInquiry) && profile.refundPolicy
        ? `\n\n📌 환불 기준: ${profile.refundPolicy}`
        : "";

    const memoLine = trainerMemo.trim()
      ? `\n\n🗓️ 확인된 가능 시간: ${trainerMemo.trim()}`
      : "";

    const full = `${guestWord}, 연락 주셔서 감사합니다. ${lateOrCancelNote}\n\n등록된 매장 기준(${policyText})에 따라 안내해 드리며, 변경 희망하시는 날짜와 시간대를 남겨주시면 확인 후 바로 조율해 드리겠습니다.${refundExtra}${memoLine}`;

    return {
      reply: full,
      shortReply: `연락 주셔서 감사합니다. 일정 확인했으며 등록된 매장 기준(${policyText})으로 안내드립니다. 원하시는 변경 날짜·시간대 남겨주시면 바로 조율해 드릴게요.`,
      checkPoints: ["기존 고객 일정·변경 맥락 반영", "매장 취소·변경 규정 안내"],
    };
  }

  const lower = maskedInquiry.toLowerCase();
  const checkPoints: string[] = [];

  // 의도별 다양한 인사말 (매번 똑같은 상투적 멘트 방지)
  const openerByIntent = (): string => {
    if (isRest) {
      if (inspection.intent === "restaurant_id_policy") {
        return `안녕하세요, ${shopName}입니다. 출입 및 신분증 기준 문의 주셨네요.`;
      }
      if (inspection.intent === "restaurant_cake_policy") {
        return `안녕하세요 ${guestWord}, ${shopName}입니다. 기념일 케이크 반입 문의 감사드립니다!`;
      }
      if (inspection.intent === "restaurant_group_booking") {
        return `반갑습니다, ${shopName}입니다! 단체 방문 예약 문의 주셔서 감사합니다.`;
      }
      return `안녕하세요 ${guestWord}, ${shopName}입니다.`;
    }

    switch (inspection.intent) {
      case "medical_or_safety":
        return `${guestWord}, 현재 몸 상태와 관련해 신중히 문의 남겨주셔서 감사합니다.`;
      case "unregistered_price":
        return `안녕하세요, ${shopName}입니다. 할인 및 패키지 구성 문의 확인했습니다.`;
      case "price_info":
        return `반갑습니다 ${guestWord}! ${shopName} 프로그램 및 수강료 안내해 드리겠습니다.`;
      case "location_parking":
        return `안녕하세요 ${guestWord}, ${shopName} 오시는 길과 주차 안내드립니다.`;
      case "refund_policy":
        return `${guestWord}, 문의하신 이용·환불 규정 정확히 확인해 안내드립니다.`;
      case "booking_or_trial":
        return tone === "energetic"
          ? `안녕하세요 ${guestWord}! ${shopName}와 함께 건강한 시작을 응원합니다 💪`
          : `안녕하세요 ${guestWord}, ${shopName} 1:1 체험·상담 문의 감사드립니다.`;
      default:
        return `안녕하세요 ${guestWord}, ${shopName}입니다. 남겨주신 문의 확인했습니다.`;
    }
  };

  const sections: string[] = [openerByIntent()];

  // 3. 음식점·주점 전용 의도 처리
  if (isRest) {
    if (inspection.intent === "restaurant_id_policy") {
      sections.push(
        "저희 매장은 주류 취급 업소로 **전원 실물 신분증(또는 모바일 신분증) 지참이 필수**입니다. 미성년자는 보호자 동반 여부와 관계없이 출입 및 주류 판매가 제한되는 점 양해 부탁드립니다."
      );
      checkPoints.push("신분증 지참 필수 & 미성년자 출입 제한 안내");
    }

    if (inspection.intent === "restaurant_cake_policy") {
      sections.push(
        "🎂 **외부 케이크 반입 안내**: 사전 문의를 주시면 생일·기념일용 외부 케이크 반입은 허용해 드리고 있습니다! (단, 일반 외부 음식·주류 반입은 불가하며, 매장 내 포크·접시 지원 여부는 방문 시 직원에게 말씀해 주세요.)"
      );
      checkPoints.push("외부 케이크 사전 문의 허용 규정 안내");
    }

    if (inspection.intent === "restaurant_group_booking") {
      sections.push(
        `🍻 **단체석 예약 안내**: 8인 이상 단체석 예약 가능합니다! 영업시간(${profile.operatingHours || "17:00~04:00"}) 내 방문 예정 시각과 정확한 인원수를 알려주시면 좌석 현황 확인 후 바로 배정해 드리겠습니다. (전원 신분증 지참 필수)`
      );
      checkPoints.push("8인 이상 단체석 & 영업시간 안내");
    }
  }

  // 4. 의료·통증·알레르기 안전 가드레일
  if (inspection.hasMedicalRisk) {
    if (isRest) {
      sections.push(
        `문의해 주신 식품 안전/알레르기(${inspection.medicalKeywords.slice(0, 2).join(", ")}) 관련 부분은 원재료 교차 오염 가능성까지 꼼꼼히 체크해야 하므로, 온라인에서 임의로 안전 여부를 단정 안내드리지 않고 있습니다.`
      );
      checkPoints.push("알레르기 안전 확인 안내 적용");
    } else {
      sections.push(
        `말씀해 주신 통증·약물 관련 내용(${inspection.medicalKeywords.slice(0, 3).join(", ")})은 의학적 판단이 필요한 영역이므로 온라인상에서 임의로 운동 처방이나 식단·치료 지침을 드리지 않습니다.`
      );
      sections.push(
        "우선 담당 전문의의 진료를 통해 현재 상태와 운동 가능 소견을 확인해 주시고, 이후 스튜디오 대면 상담 시 전문의 소견을 바탕으로 안전한 범위 내에서 1:1 맞춤 케어를 안내드리겠습니다."
      );
      checkPoints.push("운동 처방 금지 및 전문의 확인·대면 상담 전환");
    }
  }

  // 5. 가격·할인·미등록 구성
  if (inspection.hasPriceQuery || inspection.hasUnregisteredDiscountOrPrice) {
    if (inspection.hasUnregisteredPriceRisk) {
      if (profile.programs.length > 0) {
        const knownLines = profile.programs
          .slice(0, 3)
          .map(
            (p) =>
              `• ${p.name} (${p.sessionsOrDuration}): ${p.priceText}${p.notes ? ` · ${p.notes}` : ""}`
          )
          .join("\n");
        sections.push(
          `현재 공식 등록된 기준 안내는 아래와 같습니다.\n${knownLines}`
        );
      }
      const missingTarget =
        inspection.unregisteredKeywords.length > 0
          ? inspection.unregisteredKeywords.join(", ")
          : "문의하신 구성";
      sections.push(
        `요청하신 [${missingTarget}] 적용 여부 및 별도 금액은 임의로 추측해 안내드리지 않고 [담당자 확인 필요] 항목으로 확인 후 정확히 안내드리겠습니다.`
      );
      checkPoints.push("미등록 가격·할인 추측 차단 ([담당자 확인 필요])");
    } else if (profile.programs.length > 0) {
      const priceLines = profile.programs
        .slice(0, 4)
        .map(
          (p) =>
            `• ${p.name} (${p.sessionsOrDuration}): ${p.priceText}${p.notes ? ` · ${p.notes}` : ""}`
        )
        .join("\n");
      sections.push(`공식 가격 및 구성 안내드립니다.\n${priceLines}`);
      checkPoints.push("등록된 매장 공식 가격표 인용");
    }
  }

  // 6. 위치·주차·운영시간
  if (
    lower.includes("주차") ||
    lower.includes("위치") ||
    lower.includes("어디") ||
    lower.includes("영업") ||
    lower.includes("운영")
  ) {
    sections.push(
      `📍 위치 및 주차: ${profile.location || "[담당자 확인 필요]"} / ${profile.parkingInfo || "[담당자 확인 필요]"}\n🕒 운영시간: ${profile.operatingHours || "[담당자 확인 필요]"}`
    );
    checkPoints.push("위치·주차·운영시간 안내");
  }

  // 7. 체험 또는 환불 규정
  if (
    !isRest &&
    (lower.includes("체험") || stage === "체험 상담 조율") &&
    !inspection.hasPriceQuery &&
    profile.trialSessionInfo
  ) {
    sections.push(`👟 1:1 체험 안내: ${profile.trialSessionInfo}`);
    checkPoints.push("체험 수업 구성 안내");
  }

  if (lower.includes("환불") && profile.refundPolicy) {
    sections.push(`📌 환불 규정: ${profile.refundPolicy}`);
    checkPoints.push("매장 환불 규정 안내");
  }

  // 8. 트레이너/사장님 메모 & 의도별 맞춤 마무리
  if (trainerMemo.trim()) {
    sections.push(`🗓️ 안내 가능 일정 및 메모: ${trainerMemo.trim()}`);
    checkPoints.push("담당자 전달 메모 반영");
  }

  const closingByIntent = (): string => {
    if (tone === "concise_polite") {
      return `${channel}으로 희망 날짜·시간대 회신 주시면 확인 즉시 답변드리겠습니다.`;
    }
    if (isRest) {
      return "방문 예정 인원과 시간대 알려주시면 좌석·이용 안내 빠르게 챙겨드리겠습니다. 즐거운 시간 되실 수 있도록 정성껏 준비하겠습니다!";
    }
    if (inspection.intent === "medical_or_safety") {
      return "전문의 소견 확인 후 편하신 일정으로 방문 상담 원하시면 언제든 말씀 남겨주세요.";
    }
    if (stage === "만료·재등록 안내") {
      return "그동안 꾸준히 함께해 주셔서 감사드리며, 희망하시는 재등록 주기와 요일·시간대 알려주시면 우선 배정 도와드리겠습니다.";
    }
    return `운영시간(${profile.operatingHours || "영업시간 내"}) 중 편하신 요일과 시간대 1~2개를 남겨주시면 확인 즉시 일정 잡아드리겠습니다!`;
  };

  sections.push(closingByIntent());

  const shortParts = [
    openerByIntent(),
    inspection.hasMedicalRisk
      ? isRest
        ? "알레르기 성분은 방문·주문 시 직원에게 말씀해 주시면 주방 확인 후 안내드리겠습니다."
        : "통증·질환 문의는 전문의 확인 후 대면 상담 시 안전한 범위로 안내드리고 있습니다."
      : null,
    inspection.hasUnregisteredPriceRisk
      ? "문의하신 할인·미등록 구성은 [담당자 확인 필요] 사항으로 확인 후 정확히 안내드리겠습니다."
      : null,
    trainerMemo.trim()
      ? `가능 일정: ${trainerMemo.trim()}`
      : "희망하시는 날짜·시간대 남겨주시면 확인 후 바로 안내드리겠습니다.",
  ].filter(Boolean);

  return {
    reply: sections.join("\n\n"),
    shortReply: shortParts.join(" "),
    checkPoints: checkPoints.length > 0 ? checkPoints : ["질문 의도 맞춤형 안내"],
  };
}

function buildFallbackReviewReply(
  reviewText: string,
  rating: number,
  industryMode: IndustryMode,
  profile: StoreProfile
): { reply: string; toneSummary: string } {
  const shopName = profile.shopName || "저희 매장";
  const isRest = industryMode === "restaurant";
  const guestWord = isRest ? "고객님" : "회원님";

  const mentionedFoodOrMenu =
    /(?:꼬치|전골|육회|안주|맥주|소주|막걸리|하이볼|음식|맛있|분위기|가성비|단체)/.exec(
      reviewText
    )?.[0];
  const mentionedWorkout =
    /(?:체형|교정|허리|어깨|다이어트|근력|친절|설명|수업|체험|주차)/.exec(
      reviewText
    )?.[0];

  const isLowRating = rating <= 3;

  if (isLowRating) {
    return {
      reply: `안녕하세요 ${guestWord}, ${shopName}입니다. 소중한 시간 내어 솔직한 후기 남겨주셔서 진심으로 감사드립니다.\n\n이번 방문에서 기대에 충분히 부응하지 못한 부분이 있어 죄송한 마음입니다. 남겨주신 의견은 하나하나 꼼꼼히 살펴보고 바로 개선하겠습니다.\n\n다음에 다시 찾아주실 때는 더욱 만족스러운 ${
        isRest ? "음식과 서비스" : "맞춤 케어와 수업 환경"
      }으로 보답하겠습니다. 감사합니다.`,
      toneSummary: `${rating}점 개선 감사 · 진정성 있는 사과 및 개선 약속형`,
    };
  }

  const contextMention = isRest
    ? mentionedFoodOrMenu
      ? `특히 '${mentionedFoodOrMenu}' 부분을 좋게 봐주셔서 주방과 홀 모두 큰 힘이 됩니다! `
      : "정성껏 준비한 메뉴와 분위기를 기분 좋게 즐겨주셔서 정말 감사합니다! "
    : mentionedWorkout
      ? `말씀해 주신 '${mentionedWorkout}' 부분에 만족하셨다니 지도하는 입장에서 가장 큰 보람을 느낍니다! `
      : "1:1 수업 시간마다 열정적으로 함께해 주셔서 저희가 오히려 더 큰 에너지를 얻고 있습니다! ";

  const closing = isRest
    ? `다음에도 좋은 분들과 편안하고 즐거운 시간 보내실 수 있도록 변함없는 맛과 서비스로 기다리고 있겠습니다. ${shopName}에 또 들러주세요! 😊`
    : `앞으로도 회원님의 몸 상태와 목표에 딱 맞춘 안전하고 즐거운 운동으로 보답하겠습니다. 다음 수업 시간에 뵙겠습니다! 💪`;

  return {
    reply: `${guestWord}, 소중한 ${rating}점 리뷰와 따뜻한 말씀 진심으로 감사드립니다!\n\n${contextMention}${closing}`,
    toneSummary: `${rating}점 감사 · ${
      isRest ? "음식점·주점 다정다감형" : "PT 스튜디오 전문 코치형"
    }`,
  };
}

function buildFallbackPromoPost(
  keyword: string,
  promoChannel: "인스타그램" | "네이버 플레이스",
  industryMode: IndustryMode,
  profile: StoreProfile
): { post: string; hashtags: string[] } {
  const shopName = profile.shopName || "저희 매장";
  const isRest = industryMode === "restaurant";
  const hours = profile.operatingHours || (isRest ? "17:00~04:00" : "평일 07:00~22:00");
  const location = profile.location || "";

  if (isRest) {
    const isInsta = promoChannel === "인스타그램";
    const post = isInsta
      ? `✨ 오늘 밤 딱 어울리는 [ ${keyword} ] ✨\n\n하루의 피로를 풀고 싶은 저녁,\n${shopName}에서 따뜻한 안주와 시원한 한 잔 어떠신가요?\n\n✅ 전 메뉴 1~3만 원대 부담 없는 구성\n✅ 8인 이상 단체석 예약 가능 · 외부 케이크 사전 문의 시 OK\n🕒 영업시간: ${hours}${location ? `\n📍 ${location}` : ""}\n\n오늘도 기분 좋은 자리, ${shopName}가 정성껏 준비해 기다리겠습니다 🍻`
      : `[${shopName} 공지] ${keyword} 안내드립니다.\n\n항상 ${shopName}을 찾아주셔서 감사합니다.\n이번 주 추천 테마는 '${keyword}'입니다!\n\n• 영업시간: ${hours}\n• 안내사항: 전 메뉴 1~3만 원대 / 8인 이상 단체석 예약 가능 / 전원 신분증 지참 필수${location ? `\n• 오시는 길: ${location}` : ""}\n\n방문 전 단체석이나 케이크 반입 문의는 톡톡·전화로 편하게 연락 주세요!`;

    return {
      post,
      hashtags: [
        `#${shopName.replace(/\s+/g, "")}`,
        "#야시장포차",
        "#이자카야맛집",
        "#단체석환영",
        `#${keyword.replace(/\s+/g, "").slice(0, 12)}`,
      ],
    };
  }

  const isInsta = promoChannel === "인스타그램";
  const post = isInsta
    ? `💪 [ ${keyword} ] 지금 시작하기 딱 좋은 타이밍!\n\n혼자 하는 운동이 막막하거나 자세가 고민되시나요?\n${shopName}에서는 체형 평가부터 맞춤 루틴까지 1:1로 꼼꼼하게 함께합니다.\n\n✅ ${profile.trialSessionInfo || "1:1 체험 PT 진행 중"}\n✅ ${profile.parkingInfo || "편리한 주차 지원"}\n🕒 운영시간: ${hours}\n\n체험·상담 문의는 프로필 링크 또는 카톡으로 편하게 남겨주세요 😊`
    : `[${shopName} 소식] ${keyword} 안내\n\n안녕하세요, ${shopName}입니다.\n'${keyword}'와 관련해 1:1 맞춤 상담 및 체험 수업을 진행하고 있습니다.\n\n• 체험 안내: ${profile.trialSessionInfo || "1:1 체형평가 + 맞춤 운동 50분"}\n• 운영시간: ${hours}${location ? `\n• 위치: ${location}` : ""}\n\n수업 중에는 답변이 조금 늦을 수 있으니 문의 남겨주시면 확인 즉시 정성껏 안내드리겠습니다.`;

  return {
    post,
    hashtags: [
      `#${shopName.replace(/\s+/g, "")}`,
      "#1인PT샵",
      "#체형교정",
      "#개인레슨",
      `#${keyword.replace(/\s+/g, "").slice(0, 12)}`,
    ],
  };
}

function heuristicParseNotice(rawNotice: string): ParsedNoticeResult {
  const lines = rawNotice
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const result: ParsedNoticeResult = { programs: [] };

  const bracketMatch = rawNotice.match(/\[([^\]]{2,50})\]/);
  if (bracketMatch) {
    result.shopName = bracketMatch[1]
      .replace(
        /\s*(?:운영\s*(?:및\s*가격\s*)?안내|가격\s*안내|공지사항|안내|공지)\s*$/i,
        ""
      )
      .trim();
  } else {
    const studioMatch = rawNotice.match(
      /([가-힣A-Za-z0-9\s]{2,24}(?:PT\s*스튜디오|스튜디오|필라테스|피티샵|짐|포차|이자카야))/
    );
    if (studioMatch) result.shopName = studioMatch[1].trim();
  }

  for (const line of lines) {
    if (/^\[.+\]$/.test(line)) continue;
    const clean = line.replace(/^[📍🕒💪📋📌✅•\-*]+\s*/, "");
    if (
      !result.trainerName &&
      /(?:트레이너|강사|원장|대표)/.test(clean) &&
      !clean.includes("위치")
    ) {
      const m = clean.match(/([가-힣]{2,4})\s*(?:대표\s*)?(?:트레이너|강사|원장)/);
      if (m) result.trainerName = m[0];
    }
    if (!result.location && /(?:위치|주소|오시는\s*길|출구)/.test(clean)) {
      result.location = clean.replace(
        /^(?:위치|주소|오시는\s*길)\s*[:：]?\s*/,
        ""
      );
    }
    if (!result.parkingInfo && /주차/.test(clean)) {
      const parkPart = clean.match(/주차[^.\n)]+/);
      result.parkingInfo = parkPart ? parkPart[0].trim() : clean;
    }
    if (
      !result.operatingHours &&
      /(?:운영\s*시간|영업\s*시간|평일|토요일|매일)/.test(clean)
    ) {
      result.operatingHours = clean.replace(
        /^(?:운영\s*시간|영업\s*시간)\s*[:：]?\s*/,
        ""
      );
    }
    if (!result.trialSessionInfo && /체험/.test(clean)) {
      result.trialSessionInfo = clean.replace(
        /^(?:체험\s*수업\s*구성|1:1\s*체험\s*(?:PT|수업|안내)?)\s*[:：]?\s*/,
        ""
      );
    }
    if (!result.bookingPolicy && /(?:예약|취소|노쇼|변경)/.test(clean)) {
      result.bookingPolicy = clean.replace(
        /^(?:예약\s*(?:변경[·/]?\s*취소|취소[·/]?\s*변경|\/?변경)\s*규정|예약\s*규정|취소\s*규정)\s*[:：]?\s*/,
        ""
      );
    }
    if (!result.refundPolicy && /환불/.test(clean)) {
      result.refundPolicy = clean.replace(/^환불\s*규정\s*[:：]?\s*/, "");
    }

    const priceMatch = clean.match(/([\d,]+\s*원(?:\s*\([^)]+\))?)/);
    if (priceMatch && /(?:PT|필라테스|체험|회|패키지|레슨|수업)/i.test(clean)) {
      const priceText = priceMatch[1].trim();
      const beforePrice = clean
        .slice(0, clean.indexOf(priceMatch[0]))
        .replace(/^(?:체험\s*수업\s*구성)\s*[:：]?\s*/, "")
        .replace(/[:：\-]\s*$/, "")
        .trim();
      const durationMatch = beforePrice.match(/\(([^)]+)\)/);
      const sessionsMatch = beforePrice.match(/\d+\s*회/);
      const name = beforePrice.replace(/\([^)]+\)/g, "").trim() || "프로그램";
      result.programs.push({
        id: `parsed-${result.programs.length + 1}`,
        name,
        sessionsOrDuration:
          durationMatch?.[1] ?? sessionsMatch?.[0] ?? "1회 / 50분",
        priceText,
      });
    }
  }

  return result;
}

export async function GET() {
  return NextResponse.json({
    apiKeyConfigured: Boolean(getApiKey()),
    model: GEMINI_MODEL_CHAIN[0],
    fallbackModels: GEMINI_MODEL_CHAIN.slice(1),
  });
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as GenerateReplyRequest;
    const mode = body.mode ?? "generate_reply";
    const apiKey = getApiKey();

    // 1. 공지문 자동 파싱
    if (mode === "parse_notice") {
      const rawNotice = body.rawNotice?.trim() ?? "";
      if (!rawNotice) {
        return NextResponse.json(
          { error: "파싱할 공지문 텍스트를 입력해 주세요." },
          { status: 400 }
        );
      }

      if (apiKey) {
        try {
          const { data: parsed, usedModel } =
            await callGeminiJson<ParsedNoticeResult>(
              apiKey,
              `당신은 소상공인 매장 공지문 구조화 파서입니다.
반드시 JSON 객체만 출력하세요. 원문에 없는 정보는 절대 추측하지 말고 빈 문자열("") 또는 빈 배열([])로 두세요.
JSON 스키마:
{
  "shopName": string,
  "trainerName": string,
  "location": string,
  "operatingHours": string,
  "parkingInfo": string,
  "trialSessionInfo": string,
  "bookingPolicy": string,
  "refundPolicy": string,
  "programs": [{ "name": string, "sessionsOrDuration": string, "priceText": string, "notes": string }]
}`,
              `다음 매장 공지문에서 정보를 추출하세요:\n\n${rawNotice}`
            );

          const normalizedPrograms: ProgramPrice[] = Array.isArray(
            parsed.programs
          )
            ? parsed.programs
                .filter((p) => p && p.name && p.priceText)
                .map((p, idx) => ({
                  id: `parsed-${Date.now()}-${idx}`,
                  name: String(p.name),
                  sessionsOrDuration: String(p.sessionsOrDuration || "50분"),
                  priceText: String(p.priceText),
                  notes: p.notes ? String(p.notes) : undefined,
                }))
            : [];

          return NextResponse.json({
            usedLiveApi: true,
            model: usedModel,
            parsed: {
              ...parsed,
              programs: normalizedPrograms,
            },
          });
        } catch {
          return NextResponse.json({
            usedLiveApi: false,
            parsed: heuristicParseNotice(rawNotice),
          });
        }
      }

      return NextResponse.json({
        usedLiveApi: false,
        parsed: heuristicParseNotice(rawNotice),
      });
    }

    // 2. Joy · 리뷰 자동 답글 생성
    if (mode === "generate_review_reply") {
      const reviewText = body.reviewText?.trim() ?? "";
      const rating = Math.min(5, Math.max(1, Number(body.rating ?? 5)));
      const storeProfile = body.storeProfile;
      const industryMode: IndustryMode =
        body.industryMode ??
        (storeProfile ? detectIndustryMode(storeProfile) : "pt");

      if (!reviewText) {
        return NextResponse.json(
          { error: "고객 리뷰 내용을 입력해 주세요." },
          { status: 400 }
        );
      }

      const maskedReview = maskPII(reviewText);
      let usedLiveApi = false;
      let result: { reply: string; toneSummary: string };

      if (apiKey && storeProfile) {
        try {
          const { data: aiRes } = await callGeminiJson<{
            reply?: string;
            toneSummary?: string;
          }>(
            apiKey,
            `당신은 J·S·M의 리뷰 답글 담당 'Joy(J)' AI입니다.
업종: ${industryMode === "restaurant" ? "음식점·주점" : "1인 PT·필라테스 스튜디오"}
매장명: ${storeProfile.shopName}
리뷰 별점과 언급된 메뉴/수업 내용을 구체적으로 짚어 정성스럽고 인간미 넘치는 사장님 답글을 작성하세요.
별점이 3점 이하이면 변명 없이 진심 어린 감사와 개선 의지를 담으세요.
JSON 스키마: { "reply": string, "toneSummary": string }`,
            `[별점] ${rating}점\n[비식별화된 고객 리뷰]\n${maskedReview.maskedText}`
          );
          if (!aiRes.reply) throw new Error("Empty review reply");
          result = {
            reply: aiRes.reply,
            toneSummary: aiRes.toneSummary || `${rating}점 맞춤 답글`,
          };
          usedLiveApi = true;
        } catch {
          result = buildFallbackReviewReply(
            maskedReview.maskedText,
            rating,
            industryMode,
            storeProfile
          );
        }
      } else if (storeProfile) {
        result = buildFallbackReviewReply(
          maskedReview.maskedText,
          rating,
          industryMode,
          storeProfile
        );
      } else {
        return NextResponse.json(
          { error: "매장 설정 정보가 필요합니다." },
          { status: 400 }
        );
      }

      return NextResponse.json({
        usedLiveApi,
        piiMaskedCount: maskedReview.totalCount,
        reply: result.reply,
        toneSummary: result.toneSummary,
      });
    }

    // 3. Mate · SNS 홍보 글 작성
    if (mode === "generate_promo") {
      const keyword = body.keyword?.trim() ?? "";
      const promoChannel = body.promoChannel ?? "인스타그램";
      const storeProfile = body.storeProfile;
      const industryMode: IndustryMode =
        body.industryMode ??
        (storeProfile ? detectIndustryMode(storeProfile) : "pt");

      if (!keyword) {
        return NextResponse.json(
          { error: "오늘의 홍보 키워드를 입력해 주세요." },
          { status: 400 }
        );
      }
      if (!storeProfile) {
        return NextResponse.json(
          { error: "매장 설정 정보가 필요합니다." },
          { status: 400 }
        );
      }

      let usedLiveApi = false;
      let result: { post: string; hashtags: string[] };

      if (apiKey) {
        try {
          const { data: aiRes } = await callGeminiJson<{
            post?: string;
            hashtags?: string[];
          }>(
            apiKey,
            `당신은 J·S·M의 홍보·마케팅 담당 'Mate(M)' AI입니다.
업종: ${industryMode === "restaurant" ? "음식점·주점" : "1인 PT·필라테스 스튜디오"}
매장명: ${storeProfile.shopName}
위치: ${storeProfile.location}
운영시간: ${storeProfile.operatingHours}
채널(${promoChannel}) 특성에 맞춰 바로 복붙해 올릴 수 있는 매력적인 공지/홍보 글과 해시태그 4~5개를 작성하세요. 매장 정보에 없는 할인이나 가격은 절대 지어내지 마세요.
JSON 스키마: { "post": string, "hashtags": string[] }`,
            `[오늘의 키워드] ${keyword}`
          );
          if (!aiRes.post) throw new Error("Empty promo post");
          result = {
            post: aiRes.post,
            hashtags: Array.isArray(aiRes.hashtags) ? aiRes.hashtags : [],
          };
          usedLiveApi = true;
        } catch {
          result = buildFallbackPromoPost(
            keyword,
            promoChannel,
            industryMode,
            storeProfile
          );
        }
      } else {
        result = buildFallbackPromoPost(
          keyword,
          promoChannel,
          industryMode,
          storeProfile
        );
      }

      return NextResponse.json({
        usedLiveApi,
        post: result.post,
        hashtags: result.hashtags,
      });
    }

    // 4. Safe · 고객 문의 응대 (generate_reply)
    const rawInquiry = body.inquiry?.trim() ?? "";
    const channel: InquiryChannel = body.channel ?? "카카오톡";
    const storeProfile = body.storeProfile;
    const tonePreset: TonePreset =
      body.tonePreset ?? storeProfile?.tonePreset ?? "warm_pro";
    const trainerMemo = body.trainerMemo?.trim() ?? "";

    if (!rawInquiry) {
      return NextResponse.json(
        { error: "고객 문의 내용을 입력해 주세요." },
        { status: 400 }
      );
    }
    if (!storeProfile) {
      return NextResponse.json(
        { error: "매장 설정 정보가 필요합니다." },
        { status: 400 }
      );
    }

    const piiResult = maskPII(rawInquiry);
    const industryMode = detectIndustryMode(storeProfile);
    const stage: ConsultationStage =
      !body.stage || body.stage === "auto"
        ? inferConsultationStage(piiResult.maskedText, industryMode)
        : body.stage;
    const inspection = inspectInquiryGuardrails(
      piiResult.maskedText,
      storeProfile
    );

    let draftPayload: {
      reply: string;
      shortReply: string;
      checkPoints: string[];
    };
    let usedLiveApi = false;
    let activeModelName: string = GEMINI_MODEL_CHAIN[0];

    if (apiKey && !inspection.isAmbiguous) {
      try {
        const systemInstruction = `당신은 소상공인 매장의 'Safe(S)' AI 운영 비서입니다.
단순 키워드 매칭이 아니라 고객 메시지의 숨은 의도와 맥락을 먼저 깊이 해석한 뒤 답변하세요:
- 감정 상태 파악: 사과/미안함("미안", "죄송"), 다급함("오늘 저녁", "야근"), 통증·건강 불안("디스크", "통증", "위고비"), 가격·혜택 탐색, 망설임 등 고객의 감정과 처한 상황에 공감하세요.
- 일정 변경·지각 맥락: 기존 고객의 사과/지각/변경 요청에는 신규 영업 멘트를 절대 쓰지 말고, 안심시키며 매장 규정과 변경 희망 시간 조율만 정중히 안내하세요.
- 애매한 초단문 질문: 문맥이 부족하면 억측하지 말고 정중하게 어떤 도움이 필요한지 확인 질문으로 응답하세요.
- 매장 규정 위반·미등록 정보 방어: 등록되지 않은 할인·가격·의료 처방 요청은 절대 지어내지 말고 매장 기준과 전문의/대면 상담 안내로 안전하게 방어하세요.

${buildGuardrailPromptSection(storeProfile, inspection, stage, tonePreset)}

반드시 아래 JSON 형식으로만 응답하세요:
{
  "reply": "고객에게 바로 복사해 보낼 수 있는 자연스럽고 정중한 사장님 말투의 완성된 답변",
  "shortReply": "10초 만에 보낼 수 있는 2~3문장 핵심 요약 답변",
  "checkPoints": ["이 답변에 적용된 핵심 포인트 2~3개"]
}`;

        const userPrompt = `[상담 단계] ${stage}
[유입 채널] ${channel}
[비식별화된 고객 문의]
${piiResult.maskedText}

[담당자 추가 메모]
${trainerMemo || "(없음)"}`;

        const { data: aiResult, usedModel } = await callGeminiJson<{
          reply?: string;
          shortReply?: string;
          checkPoints?: string[];
        }>(apiKey, systemInstruction, userPrompt);

        if (!aiResult.reply) {
          throw new Error("Gemini 응답에 reply 필드가 없습니다.");
        }

        draftPayload = {
          reply: aiResult.reply,
          shortReply: aiResult.shortReply || aiResult.reply,
          checkPoints: Array.isArray(aiResult.checkPoints)
            ? aiResult.checkPoints.slice(0, 4)
            : [],
        };
        usedLiveApi = true;
        activeModelName = usedModel;
      } catch {
        draftPayload = buildSmartFallbackReply(
          piiResult.maskedText,
          channel,
          stage,
          tonePreset,
          trainerMemo,
          storeProfile,
          inspection
        );
      }
    } else {
      draftPayload = buildSmartFallbackReply(
        piiResult.maskedText,
        channel,
        stage,
        tonePreset,
        trainerMemo,
        storeProfile,
        inspection
      );
    }

    const mainAudit = validateGeneratedReply(
      draftPayload.reply,
      storeProfile,
      inspection
    );
    const shortAudit = validateGeneratedReply(
      draftPayload.shortReply,
      storeProfile,
      inspection
    );

    return NextResponse.json({
      usedLiveApi,
      model: activeModelName,
      detectedStage: stage,
      intent: inspection.intent,
      maskedInquiry: piiResult.maskedText,
      piiMatches: piiResult.matches,
      piiMaskedCount: piiResult.totalCount,
      inspection,
      reply: mainAudit.safeReply,
      shortReply: shortAudit.safeReply,
      checkPoints: draftPayload.checkPoints,
      trafficLight: mainAudit.trafficLight,
      secondarySignals: mainAudit.secondarySignals,
      auditWarnings: Array.from(
        new Set([...mainAudit.warnings, ...shortAudit.warnings])
      ),
    });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "답변 생성 요청 처리 중 오류가 발생했습니다.",
      },
      { status: 500 }
    );
  }
}

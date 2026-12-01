import { NextRequest, NextResponse } from "next/server";
import { maskPII } from "@/lib/piiMasker";
import {
  buildGuardrailPromptSection,
  inferConsultationStage,
  inspectInquiryGuardrails,
  validateGeneratedReply,
  type GuardrailInspection,
} from "@/lib/guardrails";
import type {
  ConsultationStage,
  InquiryChannel,
  ProgramPrice,
  StoreProfile,
  TonePreset,
} from "@/lib/storeStorage";

const GEMINI_MODEL = "gemini-2.5-flash";

interface GenerateReplyRequest {
  mode?: "generate_reply" | "parse_notice";
  inquiry?: string;
  channel?: InquiryChannel;
  stage?: ConsultationStage | "auto";
  tonePreset?: TonePreset;
  trainerMemo?: string;
  storeProfile?: StoreProfile;
  rawNotice?: string;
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
  const key = process.env.GEMINI_API_KEY?.trim();
  if (!key || key === "your_gemini_api_key_here") return null;
  return key;
}

async function callGeminiJson<T>(
  apiKey: string,
  systemInstruction: string,
  userPrompt: string
): Promise<T> {
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent`;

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
        temperature: 0.35,
        responseMimeType: "application/json",
      },
    }),
  });

  if (!res.ok) {
    const errBody = await res.text().catch(() => "");
    throw new Error(`Gemini API HTTP ${res.status}: ${errBody.slice(0, 240)}`);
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
    throw new Error("Gemini API 응답 본문이 비어 있습니다.");
  }

  const cleaned = rawText
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/```\s*$/i, "")
    .trim();

  return JSON.parse(cleaned) as T;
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
  const shopName = profile.shopName || "저희 스튜디오";
  const trainerName = profile.trainerName || "대표 트레이너";

  const greeting =
    tone === "concise_polite"
      ? `안녕하세요, ${shopName}입니다.`
      : tone === "energetic"
        ? `안녕하세요 회원님! 건강한 변화를 함께 만드는 ${shopName} ${trainerName}입니다 💪`
        : `안녕하세요 회원님, ${shopName} ${trainerName}입니다.`;

  const stageOpening: Record<ConsultationStage, string> = {
    "첫 문의": "소중한 상담 문의 남겨주셔서 감사합니다.",
    "체험 상담 조율": "1:1 체험 상담 일정 조율을 위해 연락 주셔서 감사합니다.",
    "체험 후 미등록 팔로업":
      "지난 체험 수업에 함께해 주셔서 감사했습니다. 수업 이후 몸 상태는 어떠셨는지 궁금해 연락드려요.",
    "만료·재등록 안내":
      "그동안 꾸준히 수업에 참여해 주셔서 진심으로 감사드립니다. 운동 흐름이 끊기지 않도록 다음 일정 안내드립니다.",
  };

  const lines: string[] = [greeting, stageOpening[stage]];
  const checkPoints: string[] = [`상담 단계: ${stage}`];

  // [절대 규칙 2] 질환·통증·약물(위고비 등)·재활 문의 처리
  if (inspection.hasMedicalRisk) {
    lines.push(
      `말씀해 주신 내용(${inspection.medicalKeywords.slice(0, 3).join(", ")})은 의학적 판단이 필요한 영역이므로 온라인상에서 임의로 운동 처방이나 식단·치료 지침을 드리지 않습니다.`
    );
    lines.push(
      "우선 담당 전문의의 진료를 통해 현재 상태와 운동 가능 여부를 확인해 주시고, 이후 스튜디오 대면 상담 시 전문의 소견을 바탕으로 안전한 범위 내에서 1:1 맞춤 케어 방향을 안내드리겠습니다."
    );
    checkPoints.push("운동 처방 금지 및 전문의 확인·대면 상담 전환");
  }

  // [절대 규칙 1] 가격·할인·미등록 구성 처리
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
        lines.push(`현재 매장에 공식 등록된 기본 프로그램 안내는 아래와 같습니다.\n${knownLines}`);
      }
      const missingTarget =
        inspection.unregisteredKeywords.length > 0
          ? inspection.unregisteredKeywords.join(", ")
          : "문의하신 구성";
      lines.push(
        `요청하신 [${missingTarget}] 적용 여부 및 정확한 금액은 임의로 안내드리지 않고 [담당자 확인 필요] 항목으로 확인 후 정확히 안내드리겠습니다.`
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
      lines.push(`공식 프로그램 및 비용 안내드립니다.\n${priceLines}`);
      checkPoints.push("등록된 매장 공식 가격표 인용");
    }
  }

  const lower = maskedInquiry.toLowerCase();
  if (
    stage === "체험 상담 조율" ||
    lower.includes("주차") ||
    lower.includes("위치") ||
    lower.includes("어디") ||
    lower.includes("시간")
  ) {
    lines.push(
      `📍 위치 및 주차: ${profile.location || "[담당자 확인 필요]"} / ${profile.parkingInfo || "[담당자 확인 필요]"}`
    );
    if (stage === "체험 상담 조율" && profile.trialSessionInfo) {
      lines.push(`👟 체험 안내: ${profile.trialSessionInfo} (실내 운동화 및 편한 복장 지참)`);
    }
    checkPoints.push("위치·주차·체험 안내 반영");
  }

  if (
    lower.includes("취소") ||
    lower.includes("변경") ||
    lower.includes("환불") ||
    lower.includes("예약")
  ) {
    lines.push(
      `📌 이용 규정: ${profile.bookingPolicy || "[담당자 확인 필요]"}${
        profile.refundPolicy ? ` / ${profile.refundPolicy}` : ""
      }`
    );
    checkPoints.push("예약·환불 규정 반영");
  }

  if (trainerMemo.trim()) {
    lines.push(`🗓️ 안내 가능 일정 및 메모: ${trainerMemo.trim()}`);
    checkPoints.push("트레이너 메모 반영");
  } else if (stage === "체험 후 미등록 팔로업") {
    lines.push(
      "체험 이후 궁금하셨던 부분이나 일정/프로그램 관련 고민이 있으시면 편하게 말씀해 주세요. 회원님 생활 패턴에 맞춰 부담 없이 조율 도와드리겠습니다."
    );
  } else if (stage === "만료·재등록 안내") {
    lines.push(
      "현재까지의 운동 루틴이 잘 이어질 수 있도록 희망하시는 재등록 주기와 요일·시간대를 남겨주시면 우선 배정 도와드리겠습니다."
    );
  } else if (profile.operatingHours) {
    lines.push(
      `운영시간(${profile.operatingHours}) 중 편하신 요일과 시간대 1~2개를 알려주시면 수업 마치는 대로 확인해 바로 잡아드리겠습니다.`
    );
  }

  const closing =
    tone === "concise_polite"
      ? `${channel}으로 희망 시간대 회신 부탁드립니다. 감사합니다.`
      : tone === "energetic"
        ? "편하신 시간대 남겨주시면 확인 즉시 반갑게 답변드릴게요! 오늘도 건강한 하루 보내세요 😊"
        : "편하신 시간대나 궁금하신 점 남겨주시면 확인 즉시 정성껏 답변드리겠습니다.";

  lines.push(closing);

  const shortParts = [
    greeting,
    inspection.hasMedicalRisk
      ? "통증·질환 관련 문의는 전문의 확인 후 대면 상담 시 안전한 범위로 안내드리고 있습니다."
      : null,
    inspection.hasUnregisteredPriceRisk
      ? "문의하신 할인·미등록 구성은 [담당자 확인 필요] 사항으로 확인 후 바로 안내드리겠습니다."
      : inspection.hasPriceQuery && profile.trialSessionInfo
        ? `체험 안내는 [${profile.trialSessionInfo}] 기준입니다.`
        : null,
    trainerMemo.trim()
      ? `가능 일정: ${trainerMemo.trim()}`
      : "희망하시는 요일과 시간대 남겨주시면 확인 후 바로 일정 잡아드리겠습니다.",
  ].filter(Boolean);

  return {
    reply: lines.join("\n\n"),
    shortReply: shortParts.join(" "),
    checkPoints,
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
      /([가-힣A-Za-z0-9\s]{2,24}(?:PT\s*스튜디오|스튜디오|필라테스|피티샵|짐))/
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
      /(?:운영\s*시간|영업\s*시간|평일|토요일)/.test(clean)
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
    model: GEMINI_MODEL,
  });
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as GenerateReplyRequest;
    const mode = body.mode ?? "generate_reply";
    const apiKey = getApiKey();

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
          const parsed = await callGeminiJson<ParsedNoticeResult>(
            apiKey,
            `당신은 1인 PT·필라테스 매장 공지문 구조화 파서입니다.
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
            parsed: {
              ...parsed,
              programs: normalizedPrograms,
            },
          });
        } catch (err) {
          return NextResponse.json({
            usedLiveApi: false,
            fallbackReason:
              err instanceof Error ? err.message : "Gemini 파싱 호출 실패",
            parsed: heuristicParseNotice(rawNotice),
          });
        }
      }

      return NextResponse.json({
        usedLiveApi: false,
        fallbackReason:
          ".env.local에 GEMINI_API_KEY가 미설정되어 규칙 기반 파서를 사용했습니다.",
        parsed: heuristicParseNotice(rawNotice),
      });
    }

    // mode === "generate_reply"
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
    const stage: ConsultationStage =
      !body.stage || body.stage === "auto"
        ? inferConsultationStage(piiResult.maskedText)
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
    let fallbackReason: string | undefined;

    if (apiKey) {
      try {
        const systemInstruction = `당신은 1인 PT 스튜디오 대표 트레이너의 "PT 맞춤형 AI 운영 비서"입니다.
${buildGuardrailPromptSection(storeProfile, inspection, stage, tonePreset)}

반드시 아래 JSON 형식으로만 응답하세요:
{
  "reply": "카카오톡으로 바로 복사해 보낼 수 있는 완성된 답변 (모바일에서 읽기 편한 줄바꿈 포함)",
  "shortReply": "수업 사이 10초 만에 보낼 수 있는 2~3문장 핵심 요약 답변",
  "checkPoints": ["이 답변에 적용된 핵심 가드레일 및 안내 포인트 2~3개"]
}`;

        const userPrompt = `[상담 단계] ${stage}
[유입 채널] ${channel}
[비식별화된 고객 문의]
${piiResult.maskedText}

[트레이너 추가 메모]
${trainerMemo || "(없음)"}`;

        const aiResult = await callGeminiJson<{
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
      } catch (err) {
        fallbackReason =
          err instanceof Error ? err.message : "Gemini API 호출 중 오류";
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
      fallbackReason =
        "데모/스마트 Fallback 모드: 등록된 매장 데이터를 기반으로 안전 가드레일 초안을 생성했습니다.";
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
      model: GEMINI_MODEL,
      detectedStage: stage,
      fallbackReason,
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

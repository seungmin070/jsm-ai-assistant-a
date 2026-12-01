export type PiiCategory =
  | "phone"
  | "residentId"
  | "email"
  | "accountOrCard"
  | "name"
  | "address"
  | "snsId";

export interface PiiMatch {
  category: PiiCategory;
  label: string;
  placeholder: string;
  /** 마스킹 처리된 일부 힌트 (원본 전체는 로그에 남기지 않음) */
  redactedHint: string;
}

export interface PiiMaskResult {
  maskedText: string;
  matches: PiiMatch[];
  totalCount: number;
  byCategory: Partial<Record<PiiCategory, number>>;
}

const COMMON_NON_NAME_WORDS = new Set([
  "회원",
  "고객",
  "트레이너",
  "선생",
  "선생님",
  "코치",
  "원장",
  "대표",
  "상담",
  "문의",
  "체험",
  "예약",
  "수업",
  "필라테스",
  "피티",
  "다이어트",
  "재활",
  "체형",
  "교정",
  "디스크",
  "통증",
  "위고비",
  "근손실",
  "안녕",
  "감사",
  "오늘",
  "내일",
  "이번주",
  "다음주",
  "오전",
  "오후",
  "저녁",
  "카카오",
  "네이버",
  "인스타",
]);

function hintValue(raw: string): string {
  const trimmed = raw.trim();
  if (trimmed.length <= 2) return "*".repeat(trimmed.length);
  return `${trimmed[0]}${"*".repeat(Math.min(4, trimmed.length - 2))}${trimmed[trimmed.length - 1]}`;
}

/**
 * 고객 문의 원문에서 이름·전화번호·계좌·주소 등 개인정보를 탐지하여
 * 외부 LLM 전송 전 비식별화 토큰([연락처 제외], [성명 제외] 등)으로 치환합니다.
 */
export function maskPII(input: string): PiiMaskResult {
  if (!input) {
    return { maskedText: "", matches: [], totalCount: 0, byCategory: {} };
  }

  let text = input;
  const matches: PiiMatch[] = [];
  const byCategory: Partial<Record<PiiCategory, number>> = {};

  const record = (
    category: PiiCategory,
    label: string,
    placeholder: string,
    original: string
  ) => {
    matches.push({
      category,
      label,
      placeholder,
      redactedHint: hintValue(original),
    });
    byCategory[category] = (byCategory[category] ?? 0) + 1;
  };

  // 1. 주민등록번호 / 외국인등록번호
  text = text.replace(/\b\d{6}[-\s]?[1-4]\d{6}\b/g, (m) => {
    record("residentId", "주민번호", "[주민번호 제외]", m);
    return "[주민번호 제외]";
  });

  // 2. 이메일
  text = text.replace(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, (m) => {
    record("email", "이메일", "[이메일 제외]", m);
    return "[이메일 제외]";
  });

  // 3. 한국 휴대폰 및 일반 전화번호 (+82 포함)
  text = text.replace(
    /(?:\+82[-\s]?10|01[016789])[-\s.]?\d{3,4}[-\s.]?\d{4}\b/g,
    (m) => {
      record("phone", "연락처", "[연락처 제외]", m);
      return "[연락처 제외]";
    }
  );
  text = text.replace(
    /\b0(?:2|[3-6][1-5])[-\s.]?\d{3,4}[-\s.]?\d{4}\b/g,
    (m) => {
      record("phone", "전화번호", "[연락처 제외]", m);
      return "[연락처 제외]";
    }
  );

  // 4. 카드번호 / 계좌번호 형태
  text = text.replace(/\b\d{4}[-\s]\d{4}[-\s]\d{4}[-\s]\d{4}\b/g, (m) => {
    record("accountOrCard", "카드번호", "[계좌/카드 제외]", m);
    return "[계좌/카드 제외]";
  });
  text = text.replace(/\b\d{3,4}-\d{2,6}-\d{4,7}\b/g, (m) => {
    record("accountOrCard", "계좌번호", "[계좌/카드 제외]", m);
    return "[계좌/카드 제외]";
  });

  // 5. SNS / 카톡 ID 명시 패턴
  text = text.replace(
    /(?:카톡\s*(?:id|아이디)|카카오톡\s*(?:id|아이디)|인스타\s*(?:id|아이디|계정))\s*[:：]?\s*@?([A-Za-z0-9._-]{3,30})/gi,
    (full, idPart: string) => {
      record("snsId", "SNS/카톡 ID", "[SNS계정 제외]", idPart);
      return full.replace(idPart, "[SNS계정 제외]");
    }
  );

  // 6. 상세 주소 패턴
  text = text.replace(
    /(?:[가-힣]{2,6}(?:시|도)\s+)?[가-힣]{1,6}(?:구|군|시)\s+[가-힣0-9]{1,10}(?:동|읍|면|로|길)\s+\d{1,5}(?:-\d{1,4})?(?:\s+[가-힣0-9A-Za-z-]{1,15}(?:아파트|빌라|오피스텔|타워|동|호))?/g,
    (m) => {
      record("address", "주소", "[주소 제외]", m);
      return "[주소 제외]";
    }
  );

  // 7. 고객 실명 문맥 패턴
  text = text.replace(
    /((?:이름|성함|신청자|예약자)\s*(?:은|는|:|：)?\s*)([가-힣]{2,4})(?=\s|$|[,.!?()/~])/g,
    (full, prefix: string, name: string) => {
      if (COMMON_NON_NAME_WORDS.has(name)) return full;
      record("name", "성명", "[성명 제외]", name);
      return `${prefix}[성명 제외]`;
    }
  );

  text = text.replace(
    /(저는\s+|제가\s+)([가-힣]{2,4})(?=(?:입니다|이에요|예요|라고\s*합니다|이라고\s*합니다|이구요|이고요))/g,
    (full, prefix: string, name: string) => {
      if (COMMON_NON_NAME_WORDS.has(name)) return full;
      record("name", "성명", "[성명 제외]", name);
      return `${prefix}[성명 제외]`;
    }
  );

  text = text.replace(
    /\b([가-힣]{2,4})(?=\s*(?:회원님|회원|님\s*문의|\(\d{2}\s*세?\)|\(\d{2}\)))/g,
    (full, name: string) => {
      if (COMMON_NON_NAME_WORDS.has(name)) return full;
      record("name", "성명", "[성명 제외]", name);
      return "[성명 제외]";
    }
  );

  return {
    maskedText: text,
    matches,
    totalCount: matches.length,
    byCategory,
  };
}

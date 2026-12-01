export type IndustryMode = "pt" | "restaurant";

export type ShopType =
  | "1인 PT샵"
  | "1:1 필라테스"
  | "PT·필라테스 복합"
  | "음식점·주점";

export type TonePreset = "warm_pro" | "concise_polite" | "energetic";

export type ConsultationStage =
  | "첫 문의"
  | "체험 상담 조율"
  | "체험 후 미등록 팔로업"
  | "만료·재등록 안내"
  | "기존 회원 · 일정/변경 안내"
  | "내용 확인 필요"
  | "예약·이용 안내";

export type InquiryChannel = "카카오톡" | "네이버 톡톡" | "인스타 DM" | "문자/전화";

export type TrafficLightLevel = "green" | "yellow" | "red";

export interface ProgramPrice {
  id: string;
  name: string;
  sessionsOrDuration: string;
  priceText: string;
  notes?: string;
}

export interface StoreProfile {
  id: string;
  shopName: string;
  shopType: ShopType;
  trainerName: string;
  location: string;
  operatingHours: string;
  parkingInfo: string;
  trialSessionInfo: string;
  bookingPolicy: string;
  refundPolicy: string;
  tonePreset: TonePreset;
  programs: ProgramPrice[];
  rawNotice: string;
  updatedAt: string;
}

export interface QueueItem {
  id: string;
  channel: InquiryChannel;
  customerLabel: string;
  stage?: ConsultationStage;
  rawInquiry: string;
  receivedAt: string;
  status: "pending" | "drafted" | "completed";
  priority: "normal" | "urgent";
}

export interface QaLogEntry {
  id: string;
  createdAt: string;
  channel: InquiryChannel;
  stage?: ConsultationStage;
  inquiryPreview: string;
  aiDraft: string;
  finalReply: string;
  editRatePercent: number;
  baselineSeconds: number;
  actualSeconds: number;
  timeSavedSeconds: number;
  guardrailFlags: string[];
  trafficLight?: TrafficLightLevel;
  piiMaskedCount: number;
  usedLiveApi: boolean;
}

export interface StoreRepository {
  getStoreProfile(): StoreProfile;
  saveStoreProfile(profile: StoreProfile): void;
  getQueue(): QueueItem[];
  saveQueue(items: QueueItem[]): void;
  getQaLogs(): QaLogEntry[];
  addQaLog(entry: QaLogEntry): QaLogEntry[];
  deleteQaLog(id: string): QaLogEntry[];
  clearQaLogs(): void;
  getSavedMinutes(): number;
  addSavedMinutes(minutes: number): number;
  setSavedMinutes(minutes: number): number;
}

const KEYS = {
  STORE_PROFILE: "pt_ai_secretary_store_profile_v1",
  QUEUE_ITEMS: "pt_ai_secretary_queue_items_v1",
  QA_LOGS: "pt_ai_secretary_qa_logs_v1",
  SAVED_MINUTES: "jsm_saved_minutes_v1",
} as const;

export const DEFAULT_BASELINE_MANUAL_SECONDS = 240;

export const CONSULTATION_STAGES: ConsultationStage[] = [
  "첫 문의",
  "체험 상담 조율",
  "체험 후 미등록 팔로업",
  "만료·재등록 안내",
  "기존 회원 · 일정/변경 안내",
];

export const TONE_LABELS: Record<TonePreset, string> = {
  warm_pro: "정중·친절형",
  concise_polite: "간결·핵심형",
  energetic: "동기부여·코치형",
};

export const SAMPLE_NOTICE_TEXT = `[핏밸런스 PT 스튜디오 운영 및 가격 안내]
안녕하세요, 1:1 체형·근력 전문 핏밸런스 PT 스튜디오입니다.
📍 위치: 서울 마포구 양화로 88, 3층 (합정역 3번 출구 도보 3분 / 건물 뒤편 2시간 무료 주차)
🕒 운영시간: 평일 06:30~22:30 / 토요일 09:00~18:00 (일요일·공휴일 휴무)
💪 체험수업 구성: 1:1 체험 PT 50분 (인바디 측정 + 체형평가 + 맞춤 본운동) 30,000원 (당일 정규 등록 시 체험비 전액 면제)
📋 PT 가격표
- 1:1 집중 PT 10회 (회당 50분): 660,000원 (회당 66,000원, 유효기간 3개월)
- 1:1 바디리셋 PT 20회 (회당 50분): 1,200,000원 (회당 60,000원, 식단 피드백 포함)
- 1:1 체형교정·코어 10회 (회당 50분): 700,000원
📌 예약 변경·취소 규정: 수업 시작 24시간 전까지 1회 무료 변경 가능하며, 당일 취소 및 노쇼 시 1회 차감됩니다.
📌 환불 규정: 공정위 소비자분쟁해결기준에 따라 잔여 횟수 정산(이용분 및 위약금 10% 공제) 진행됩니다.`;

export function createDefaultStoreProfile(): StoreProfile {
  return {
    id: "default-store",
    shopName: "모두의 바디 스튜디오",
    shopType: "1인 PT샵",
    trainerName: "김지훈 대표 트레이너",
    location: "서울 강남구 역삼로 123, 2층 (역삼역 3번 출구 도보 5분)",
    operatingHours: "평일 07:00~22:00 / 토요일 09:00~17:00 (일요일·공휴일 휴무)",
    parkingInfo: "건물 내 기계식/자주식 1시간 30분 무료 주차 지원",
    trialSessionInfo:
      "1:1 체험 PT 50분 (체형평가 + 맞춤 운동) 30,000원 / 당일 등록 시 체험비 면제",
    bookingPolicy: "수업 24시간 전까지 변경 가능, 당일 취소·노쇼 시 1회 차감",
    refundPolicy: "공정위 표준약관 기준 잔여 횟수 정산 (위약금 10% 및 이용 횟수 공제)",
    tonePreset: "warm_pro",
    programs: [
      {
        id: "prog-trial",
        name: "1:1 체험 PT (체형평가 포함)",
        sessionsOrDuration: "1회 / 50분",
        priceText: "30,000원",
        notes: "당일 정규 등록 시 체험비 전액 면제",
      },
      {
        id: "prog-pt10",
        name: "1:1 집중 PT 10회",
        sessionsOrDuration: "10회 / 회당 50분",
        priceText: "660,000원 (회당 66,000원)",
        notes: "유효기간 3개월",
      },
      {
        id: "prog-pt20",
        name: "1:1 바디체인지 PT 20회",
        sessionsOrDuration: "20회 / 회당 50분",
        priceText: "1,200,000원 (회당 60,000원)",
        notes: "식단 피드백 포함 / 유효기간 5개월",
      },
    ],
    rawNotice: "",
    updatedAt: new Date().toISOString(),
  };
}

export function createRestaurantDemoProfile(): StoreProfile {
  return {
    id: "demo-restaurant",
    shopName: "신동 야시장 포차 & 이자카야",
    shopType: "음식점·주점",
    trainerName: "사장님",
    location: "전북 익산시 신동 대학로 인근",
    operatingHours: "매일 17:00~04:00 (라스트오더 03:00)",
    parkingInfo: "매장 앞 골목 및 인근 공영주차장 이용 가능",
    trialSessionInfo: "전 메뉴 1~3만 원대 합리적 구성 (안주·꼬치·전골류)",
    bookingPolicy:
      "8인 이상 단체석 예약 가능 / 당일 예약 변경·취소는 최소 2시간 전 연락 부탁드립니다. 전원 실물 신분증 지참 필수(미성년자 출입 제한). 외부 케이크는 사전 문의 시 허용됩니다.",
    refundPolicy: "예약금 결제 시 매장 기준 및 공정위 약관에 따라 환불 안내",
    tonePreset: "warm_pro",
    programs: [
      {
        id: "rest-menu",
        name: "대표 안주·이자카야 메뉴",
        sessionsOrDuration: "전 메뉴",
        priceText: "10,000원 ~ 30,000원대",
        notes: "모듬꼬치, 얼큰 어묵전골, 육회 등",
      },
      {
        id: "rest-group",
        name: "8인 이상 단체석 예약",
        sessionsOrDuration: "영업시간 내",
        priceText: "별도 좌석비 없음",
        notes: "전원 신분증 지참 필수",
      },
    ],
    rawNotice:
      "영업 17:00~04:00, 전 메뉴 1~3만 원대(10,000원~30,000원), 신분증 지참 필수(미성년자 출입 제한), 외부 케이크 사전 문의 시 허용, 8인 이상 단체석 예약 가능",
    updatedAt: new Date().toISOString(),
  };
}

export function createSampleQueueItems(): QueueItem[] {
  const now = Date.now();
  return [
    {
      id: `q-${now}-1`,
      channel: "카카오톡",
      customerLabel: "14:15 수업 중 도착",
      stage: "첫 문의",
      rawInquiry:
        "안녕하세요 저는 박민수입니다. 010-9876-5432로 연락 가능해요. 직장인인데 저녁 8시쯤 1:1 PT 체험 받아보고 싶습니다. 비용이랑 주차 되는지 궁금합니다!",
      receivedAt: new Date(now - 22 * 60 * 1000).toISOString(),
      status: "pending",
      priority: "urgent",
    },
    {
      id: `q-${now}-2`,
      channel: "네이버 톡톡",
      customerLabel: "14:40 수업 중 도착",
      stage: "첫 문의",
      rawInquiry:
        "친구 소개로 연락드렸는데 지인할인이나 2인 동반 등록 할인 적용되나요? 30회 등록 시 얼마인지 알려주세요.",
      receivedAt: new Date(now - 11 * 60 * 1000).toISOString(),
      status: "pending",
      priority: "normal",
    },
    {
      id: `q-${now}-3`,
      channel: "인스타 DM",
      customerLabel: "15:02 수업 중 도착",
      stage: "체험 상담 조율",
      rawInquiry:
        "허리 디스크랑 좌골신경통이 있는데 어떤 스트레칭이랑 운동을 해야 낫나요? 재활 운동 처방 부탁드립니다.",
      receivedAt: new Date(now - 4 * 60 * 1000).toISOString(),
      status: "pending",
      priority: "normal",
    },
  ];
}

function isBrowser(): boolean {
  return typeof window !== "undefined" && typeof window.localStorage !== "undefined";
}

function safeParse<T>(raw: string | null, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

class LocalStoreRepository implements StoreRepository {
  getStoreProfile(): StoreProfile {
    if (!isBrowser()) return createDefaultStoreProfile();
    const raw = window.localStorage.getItem(KEYS.STORE_PROFILE);
    if (!raw) {
      const initial = createDefaultStoreProfile();
      window.localStorage.setItem(KEYS.STORE_PROFILE, JSON.stringify(initial));
      return initial;
    }
    return safeParse(raw, createDefaultStoreProfile());
  }

  saveStoreProfile(profile: StoreProfile): void {
    if (!isBrowser()) return;
    const next: StoreProfile = {
      ...profile,
      updatedAt: new Date().toISOString(),
    };
    window.localStorage.setItem(KEYS.STORE_PROFILE, JSON.stringify(next));
  }

  getQueue(): QueueItem[] {
    if (!isBrowser()) return [];
    const raw = window.localStorage.getItem(KEYS.QUEUE_ITEMS);
    if (!raw) {
      const sample = createSampleQueueItems();
      window.localStorage.setItem(KEYS.QUEUE_ITEMS, JSON.stringify(sample));
      return sample;
    }
    return safeParse<QueueItem[]>(raw, []);
  }

  saveQueue(items: QueueItem[]): void {
    if (!isBrowser()) return;
    window.localStorage.setItem(KEYS.QUEUE_ITEMS, JSON.stringify(items));
  }

  getQaLogs(): QaLogEntry[] {
    if (!isBrowser()) return [];
    const raw = window.localStorage.getItem(KEYS.QA_LOGS);
    return safeParse<QaLogEntry[]>(raw, []);
  }

  addQaLog(entry: QaLogEntry): QaLogEntry[] {
    const existing = this.getQaLogs();
    const updated = [entry, ...existing].slice(0, 200);
    if (isBrowser()) {
      window.localStorage.setItem(KEYS.QA_LOGS, JSON.stringify(updated));
    }
    return updated;
  }

  deleteQaLog(id: string): QaLogEntry[] {
    const existing = this.getQaLogs();
    const updated = existing.filter((item) => item.id !== id);
    if (isBrowser()) {
      window.localStorage.setItem(KEYS.QA_LOGS, JSON.stringify(updated));
    }
    return updated;
  }

  clearQaLogs(): void {
    if (!isBrowser()) return;
    window.localStorage.setItem(KEYS.QA_LOGS, JSON.stringify([]));
  }

  getSavedMinutes(): number {
    if (!isBrowser()) return 0;
    const raw = window.localStorage.getItem(KEYS.SAVED_MINUTES);
    const num = Number(raw ?? 0);
    return Number.isFinite(num) && num >= 0 ? num : 0;
  }

  addSavedMinutes(minutes: number): number {
    const next = this.getSavedMinutes() + minutes;
    if (isBrowser()) {
      window.localStorage.setItem(KEYS.SAVED_MINUTES, String(next));
    }
    return next;
  }

  setSavedMinutes(minutes: number): number {
    const safe = Math.max(0, Math.round(minutes));
    if (isBrowser()) {
      window.localStorage.setItem(KEYS.SAVED_MINUTES, String(safe));
    }
    return safe;
  }
}

export const storeRepository: StoreRepository = new LocalStoreRepository();

/**
 * AI 초안과 최종 복사본 사이의 편집률(수정률 %)을 Levenshtein 거리 기반으로 계산합니다.
 */
export function calculateEditRatePercent(aiDraft: string, finalReply: string): number {
  const a = aiDraft.trim();
  const b = finalReply.trim();
  if (!a && !b) return 0;
  if (!a || !b) return 100;
  if (a === b) return 0;

  const maxLen = Math.max(a.length, b.length);
  let prev = new Array<number>(b.length + 1);
  let curr = new Array<number>(b.length + 1);

  for (let j = 0; j <= b.length; j++) prev[j] = j;

  for (let i = 1; i <= a.length; i++) {
    curr[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      curr[j] = Math.min(prev[j] + 1, curr[j - 1] + 1, prev[j - 1] + cost);
    }
    [prev, curr] = [curr, prev];
  }

  const distance = prev[b.length];
  return Math.min(100, Math.round((distance / maxLen) * 100));
}

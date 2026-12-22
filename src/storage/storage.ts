import type { AppData, BoxNumber, Deck, Flashcard, Settings, StudySession, StudyHistoryEntry,  } from '../types';

const STORAGE_KEY = 'leitner_app_data_v1';

export const DEFAULT_APP_DATA: AppData = {
  decks: [],
  cards: [],
  activeSession: null,
  settings: {
    testModeMinutes: false,
  },
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isValidBox(value: unknown): value is BoxNumber {
  return value === 1 || value === 2 || value === 3 || value === 4 || value === 5;
}

export function isValidDeck(value: unknown): value is Deck {
  if (!isRecord(value)) return false;
  return (
    typeof value.id === 'string' &&
    typeof value.name === 'string' &&
    value.name.trim().length > 0 &&
    typeof value.createdAt === 'number'
  );
}

export function isValidFlashcard(value: unknown): value is Flashcard {
  if (!isRecord(value)) return false;
  return (
    typeof value.id === 'string' &&
    typeof value.deckId === 'string' &&
    typeof value.question === 'string' &&
    typeof value.answer === 'string' &&
    isValidBox(value.box) &&
    typeof value.nextReviewAt === 'number'
  );
}

function isValidSettings(value: unknown): value is Settings {
  if (!isRecord(value)) return false;
  return typeof value.testModeMinutes === 'boolean';
}

function isValidHistoryEntry(value: unknown): value is StudyHistoryEntry {
  if (typeof value !== 'object' || value === null) return false;
  const e = value as Record<string, unknown>;
  return (
    typeof e.cardId === 'string' &&
    typeof e.isCorrect === 'boolean' &&
    typeof e.boxChanged === 'boolean' &&
    isBoxNumber(e.prevBox) &&
    typeof e.prevNextReviewAt === 'number' &&
    Number.isFinite(e.prevNextReviewAt) &&
    isBoxNumber(e.nextBox) &&
    typeof e.nextNextReviewAt === 'number' &&
    Number.isFinite(e.nextNextReviewAt)
  );
}

function normalizeHistoryStack(value: unknown): StudyHistoryEntry[] {
  if (!Array.isArray(value)) return [];
  return value.filter(isValidHistoryEntry);
}

function isValidSession(value: unknown): value is StudySession {
  if (!isRecord(value)) return false;
  return (
    typeof value.deckId === 'string' &&
    Array.isArray(value.cardIds) &&
    value.cardIds.every((id) => typeof id === 'string') &&
    typeof value.currentIndex === 'number' &&
    typeof value.correctCount === 'number' &&
    typeof value.wrongCount === 'number' &&
    typeof value.timedOutCount === 'number' &&
    typeof value.boxChangedCount === 'number' &&
    typeof value.isTimed === 'boolean' &&
    typeof value.startedAt === 'number'
  );
}

export function loadAppData(): { data: AppData; hadError: boolean } {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return { data: DEFAULT_APP_DATA, hadError: false };
    }

    const parsed: unknown = JSON.parse(raw);
    if (!isRecord(parsed)) {
      return { data: DEFAULT_APP_DATA, hadError: true };
    }

    const decks = Array.isArray(parsed.decks)
      ? parsed.decks.filter(isValidDeck)
      : [];
    const deckIds = new Set(decks.map((d) => d.id));

    const cards = Array.isArray(parsed.cards)
      ? parsed.cards.filter(
          (c): c is Flashcard => isValidFlashcard(c) && deckIds.has(c.deckId)
        )
      : [];

    const settings = isValidSettings(parsed.settings)
      ? parsed.settings
      : DEFAULT_APP_DATA.settings;

    const cardIds = new Set(cards.map((c) => c.id));
    const rawSession = parsed.activeSession;
    const activeSession: StudySession | null =
      isValidSession(rawSession) &&
      deckIds.has(rawSession.deckId) &&
      rawSession.currentIndex >= 0 &&
      rawSession.currentIndex < rawSession.cardIds.length &&
      cardIds.has(rawSession.cardIds[rawSession.currentIndex])
        ? {
            ...rawSession,
            history: rawSession.isTimed
              ? []
              : normalizeHistoryStack(
                  (rawSession as unknown as Record<string, unknown>).history
                ),
            redoStack: rawSession.isTimed
              ? []
              : normalizeHistoryStack(
                  (rawSession as unknown as Record<string, unknown>).redoStack
                ),
          }
        : null;

    return {
      data: { decks, cards, activeSession, settings },
      hadError: false,
    };
  } catch {
    return { data: DEFAULT_APP_DATA, hadError: true };
  }
}

export function saveAppData(data: AppData): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // در صورت پر بودن حافظه مرورگر، از کرش کردن جلوگیری می‌شود
  }
}

export type ImportValidationResult =
  | { ok: true; data: AppData }
  | { ok: false; error: string };

function isBoxNumber(value: unknown): value is BoxNumber {
  return value === 1 || value === 2 || value === 3 || value === 4 || value === 5;
}

export function validateImportedJson(rawText: string): ImportValidationResult {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    return { ok: false, error: 'فایل انتخاب‌شده فرمت JSON معتبر ندارد.' };
  }

  if (typeof parsed !== 'object' || parsed === null) {
    return { ok: false, error: 'ساختار فایل JSON نامعتبر است.' };
  }

  const candidate = parsed as Record<string, unknown>;
  if (!Array.isArray(candidate.decks) || !Array.isArray(candidate.cards)) {
    return {
      ok: false,
      error: 'فایل باید شامل فهرست مجموعه‌ها (decks) و کارت‌ها (cards) باشد.',
    };
  }

  const decks: Deck[] = [];
  const deckIds = new Set<string>();

  for (const item of candidate.decks) {
    if (typeof item !== 'object' || item === null) {
      return { ok: false, error: 'یکی از مجموعه‌ها ساختار نامعتبر دارد.' };
    }
    const d = item as Record<string, unknown>;
    if (
      typeof d.id !== 'string' ||
      !d.id.trim() ||
      typeof d.name !== 'string' ||
      !d.name.trim() ||
      typeof d.createdAt !== 'number' ||
      !Number.isFinite(d.createdAt)
    ) {
      return { ok: false, error: 'اطلاعات یکی از مجموعه‌ها ناقص یا نامعتبر است.' };
    }
    if (deckIds.has(d.id)) {
      return { ok: false, error: 'شناسه تکراری در مجموعه‌ها وجود دارد.' };
    }
    deckIds.add(d.id);
    decks.push({
      id: d.id,
      name: d.name.trim(),
      createdAt: d.createdAt,
    });
  }

  const cards: Flashcard[] = [];
  const cardIds = new Set<string>();

  for (const item of candidate.cards) {
    if (typeof item !== 'object' || item === null) {
      return { ok: false, error: 'یکی از کارت‌ها ساختار نامعتبر دارد.' };
    }
    const c = item as Record<string, unknown>;
    if (
      typeof c.id !== 'string' ||
      !c.id.trim() ||
      typeof c.deckId !== 'string' ||
      !deckIds.has(c.deckId) ||
      typeof c.question !== 'string' ||
      !c.question.trim() ||
      typeof c.answer !== 'string' ||
      !c.answer.trim() ||
      !isBoxNumber(c.box) ||
      typeof c.nextReviewAt !== 'number' ||
      !Number.isFinite(c.nextReviewAt)
    ) {
      return {
        ok: false,
        error: 'اطلاعات یکی از کارت‌ها ناقص است یا به مجموعه نامعتبر اشاره دارد.',
      };
    }
    if (cardIds.has(c.id)) {
      return { ok: false, error: 'شناسه تکراری در کارت‌ها وجود دارد.' };
    }
    cardIds.add(c.id);

    const card: Flashcard = {
      id: c.id,
      deckId: c.deckId,
      question: c.question,
      answer: c.answer,
      box: c.box,
      nextReviewAt: c.nextReviewAt,
    };

    if (typeof c.clozeGroupId === 'string' && c.clozeGroupId.trim()) {
      card.clozeGroupId = c.clozeGroupId;
    }
    if (typeof c.clozeSourceText === 'string') {
      card.clozeSourceText = c.clozeSourceText;
    }
    if (typeof c.clozeIndex === 'number' && Number.isFinite(c.clozeIndex)) {
      card.clozeIndex = c.clozeIndex;
    }

    cards.push(card);
  }

  let testModeMinutes = false;
  if (typeof candidate.settings === 'object' && candidate.settings !== null) {
    const s = candidate.settings as Record<string, unknown>;
    if (typeof s.testModeMinutes === 'boolean') {
      testModeMinutes = s.testModeMinutes;
    }
  }

  return {
    ok: true,
    data: {
      decks,
      cards,
      activeSession: null,
      settings: { testModeMinutes },
    },
  };
}
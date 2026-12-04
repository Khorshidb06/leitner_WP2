import type { AppData, BoxNumber, Deck, Flashcard, Settings, StudySession } from '../types';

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

    const activeSession =
      isValidSession(parsed.activeSession) && deckIds.has(parsed.activeSession.deckId)
        ? parsed.activeSession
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
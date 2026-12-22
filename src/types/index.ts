export type BoxNumber = 1 | 2 | 3 | 4 | 5;

export interface Deck {
  id: string;
  name: string;
  createdAt: number;
}

export interface StudyHistoryEntry {
  cardId: string;
  isCorrect: boolean;
  boxChanged: boolean;
  prevBox: BoxNumber;
  prevNextReviewAt: number;
  nextBox: BoxNumber;
  nextNextReviewAt: number;
}

export interface StudySession {
  deckId: string;
  cardIds: string[];
  currentIndex: number;
  correctCount: number;
  wrongCount: number;
  timedOutCount: number;
  boxChangedCount: number;
  isTimed: boolean;
  startedAt: number;
  history: StudyHistoryEntry[];
  redoStack: StudyHistoryEntry[];
}

export interface Flashcard {
  id: string;
  deckId: string;
  question: string;
  answer: string;
  box: BoxNumber;
  nextReviewAt: number; // timestamp به میلی‌ثانیه
  // برای کارت‌های جای خالی (Cloze)
  clozeGroupId?: string;
  clozeSourceText?: string;
  clozeIndex?: number;
}

export interface StudySession {
  deckId: string;
  cardIds: string[];       // ترتیب کارت‌های سررسید شده در این جلسه
  currentIndex: number;
  correctCount: number;
  wrongCount: number;
  timedOutCount: number;
  boxChangedCount: number;
  isTimed: boolean;
  startedAt: number;
}

export interface Settings {
  testModeMinutes: boolean; // اگر true باشد فاصله‌ها به جای روز، دقیقه حساب می‌شوند
}

export interface AppData {
  decks: Deck[];
  cards: Flashcard[];
  activeSession: StudySession | null;
  settings: Settings;
}
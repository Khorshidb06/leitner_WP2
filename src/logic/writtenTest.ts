import type { Flashcard } from '../types';

export interface WrittenTestItem {
  cardId: string;
  question: string;
  expectedAnswer: string;
  userAnswer: string;
  isCorrect: boolean;
}

export function normalizeAnswer(text: string): string {
  return text
    .trim()
    .toLowerCase()
    .replace(/ي/g, 'ی')
    .replace(/ك/g, 'ک')
    .replace(/\u200c/g, ' ')
    .replace(/\s+/g, ' ');
}

export function isWrittenAnswerMatch(
  userAnswer: string,
  expectedAnswer: string
): boolean {
  const normalizedUser = normalizeAnswer(userAnswer);
  const normalizedExpected = normalizeAnswer(expectedAnswer);
  if (!normalizedUser || !normalizedExpected) return false;
  return normalizedUser === normalizedExpected;
}

export function selectTestCards(
  cards: Flashcard[],
  deckId: string,
  limit: number | 'all',
  shuffle: boolean
): Flashcard[] {
  const filtered =
    deckId === 'all' ? [...cards] : cards.filter((c) => c.deckId === deckId);

  if (shuffle) {
    for (let i = filtered.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      const temp = filtered[i];
      filtered[i] = filtered[j];
      filtered[j] = temp;
    }
  }

  if (limit === 'all' || limit >= filtered.length) {
    return filtered;
  }

  return filtered.slice(0, limit);
}
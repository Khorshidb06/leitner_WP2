import type { BoxNumber, Flashcard } from '../types';

const BOX_INTERVALS: Record<BoxNumber, number> = {
  1: 1,
  2: 2,
  3: 4,
  4: 8,
  5: 16,
};

const MS_PER_MINUTE = 60 * 1000;
const MS_PER_DAY = 24 * 60 * 60 * 1000;

export function getNextBox(currentBox: BoxNumber, isCorrect: boolean): BoxNumber {
  if (!isCorrect) return 1;
  if (currentBox === 5) return 5;
  return (currentBox + 1) as BoxNumber;
}

export function calculateNextReviewAt(
  newBox: BoxNumber,
  testModeMinutes: boolean,
  now: number = Date.now()
): number {
  const interval = BOX_INTERVALS[newBox];
  const unitMs = testModeMinutes ? MS_PER_MINUTE : MS_PER_DAY;
  return now + interval * unitMs;
}

export function reviewCard(
  card: Flashcard,
  isCorrect: boolean,
  testModeMinutes: boolean,
  now: number = Date.now()
): { updatedCard: Flashcard; boxChanged: boolean } {
  const nextBox = getNextBox(card.box, isCorrect);
  const nextReviewAt = calculateNextReviewAt(nextBox, testModeMinutes, now);

  return {
    updatedCard: {
      ...card,
      box: nextBox,
      nextReviewAt,
    },
    boxChanged: nextBox !== card.box,
  };
}

export function isCardDue(card: Flashcard, now: number = Date.now()): boolean {
  return card.nextReviewAt <= now;
}

export function getDueCardsForDeck(
  cards: Flashcard[],
  deckId: string,
  now: number = Date.now()
): Flashcard[] {
  return cards
    .filter((card) => card.deckId === deckId && isCardDue(card, now))
    .sort((a, b) => a.nextReviewAt - b.nextReviewAt); // قدیمی‌ترین اول
}
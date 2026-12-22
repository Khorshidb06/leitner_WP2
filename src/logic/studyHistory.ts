import type { Flashcard, StudyHistoryEntry, StudySession } from '../types';

export interface UndoRedoResult {
  cards: Flashcard[];
  session: StudySession;
  finishedSession: StudySession | null;
}

export function createHistoryEntry(
  prevCard: Flashcard,
  updatedCard: Flashcard,
  isCorrect: boolean,
  boxChanged: boolean
): StudyHistoryEntry {
  return {
    cardId: prevCard.id,
    isCorrect,
    boxChanged,
    prevBox: prevCard.box,
    prevNextReviewAt: prevCard.nextReviewAt,
    nextBox: updatedCard.box,
    nextNextReviewAt: updatedCard.nextReviewAt,
  };
}

export function applyStudyUndo(
  cards: Flashcard[],
  session: StudySession
): UndoRedoResult | null {
  if (session.isTimed || session.history.length === 0) {
    return null;
  }

  const lastEntry = session.history[session.history.length - 1];
  const remainingHistory = session.history.slice(0, -1);

  const nextCards = cards.map((card) =>
    card.id === lastEntry.cardId
      ? {
          ...card,
          box: lastEntry.prevBox,
          nextReviewAt: lastEntry.prevNextReviewAt,
        }
      : card
  );

  const nextSession: StudySession = {
    ...session,
    currentIndex: Math.max(0, session.currentIndex - 1),
    correctCount: Math.max(
      0,
      session.correctCount - (lastEntry.isCorrect ? 1 : 0)
    ),
    wrongCount: Math.max(
      0,
      session.wrongCount - (lastEntry.isCorrect ? 0 : 1)
    ),
    boxChangedCount: Math.max(
      0,
      session.boxChangedCount - (lastEntry.boxChanged ? 1 : 0)
    ),
    history: remainingHistory,
    redoStack: [...session.redoStack, lastEntry],
  };

  return {
    cards: nextCards,
    session: nextSession,
    finishedSession: null,
  };
}

export function applyStudyRedo(
  cards: Flashcard[],
  session: StudySession
): UndoRedoResult | null {
  if (session.isTimed || session.redoStack.length === 0) {
    return null;
  }

  const nextEntry = session.redoStack[session.redoStack.length - 1];
  const remainingRedo = session.redoStack.slice(0, -1);

  const nextCards = cards.map((card) =>
    card.id === nextEntry.cardId
      ? {
          ...card,
          box: nextEntry.nextBox,
          nextReviewAt: nextEntry.nextNextReviewAt,
        }
      : card
  );

  const nextSession: StudySession = {
    ...session,
    currentIndex: session.currentIndex + 1,
    correctCount: session.correctCount + (nextEntry.isCorrect ? 1 : 0),
    wrongCount: session.wrongCount + (nextEntry.isCorrect ? 0 : 1),
    boxChangedCount: session.boxChangedCount + (nextEntry.boxChanged ? 1 : 0),
    history: [...session.history, nextEntry],
    redoStack: remainingRedo,
  };

  const isFinished = nextSession.currentIndex >= nextSession.cardIds.length;

  return {
    cards: nextCards,
    session: nextSession,
    finishedSession: isFinished ? nextSession : null,
  };
}
import { useCallback, useEffect, useRef, useState } from 'react';
import type { Deck, Flashcard, StudySession } from '../types';
import { getDueCardsForDeck } from '../logic/leitner';


interface StudySessionPageProps {
  decks: Deck[];
  cards: Flashcard[];
  activeSession: StudySession | null;
  onStartSession: (deckId: string, cardIds: string[], isTimed: boolean) => void;
  onAnswerCard: (
    cardId: string,
    isCorrect: boolean,
    isTimedOut: boolean
  ) => StudySession | null;
  onEndSession: () => StudySession | null;
  onUndoAnswer: () => void;
  onRedoAnswer: () => StudySession | null;
}

interface SessionSummary {
  deckName: string;
  correctCount: number;
  wrongCount: number;
  timedOutCount: number;
  boxChangedCount: number;
  isTimed: boolean;
  durationSeconds: number;
}

const CARD_TIME_LIMIT_MS = 15_000;

function formatDuration(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return mins > 0 ? `${mins} دقیقه و ${secs} ثانیه` : `${secs} ثانیه`;
}

export function StudySessionPage({
  decks,
  cards,
  activeSession,
  onStartSession,
  onAnswerCard,
  onEndSession,
  onUndoAnswer,
  onRedoAnswer,

}: StudySessionPageProps) {
  const [selectedDeckId, setSelectedDeckId] = useState<string>(
    decks[0]?.id ?? ''
  );
  const [isTimedChoice, setIsTimedChoice] = useState<boolean>(false);
  const [showAnswer, setShowAnswer] = useState<boolean>(false);
  const [remainingMs, setRemainingMs] = useState<number>(CARD_TIME_LIMIT_MS);
  const [summary, setSummary] = useState<SessionSummary | null>(null);

  // قفل برای جلوگیری از ثبت تکراری روی یک کارت (دبل‌کلیک یا هم‌زمانی با تایمر)
  const submittedIndexRef = useRef<number | null>(null);

  const currentDeckId = selectedDeckId || decks[0]?.id || '';
  const currentCardId = activeSession
    ? activeSession.cardIds[activeSession.currentIndex]
    : undefined;
  const currentCard = currentCardId
    ? cards.find((c) => c.id === currentCardId)
    : undefined;

  const buildSummary = useCallback(
    (finishedSession: StudySession): SessionSummary => {
      const deck = decks.find((d) => d.id === finishedSession.deckId);
      const durationSeconds = Math.max(
        1,
        Math.round((Date.now() - finishedSession.startedAt) / 1000)
      );
      return {
        deckName: deck?.name ?? 'مجموعه',
        correctCount: finishedSession.correctCount,
        wrongCount: finishedSession.wrongCount,
        timedOutCount: finishedSession.timedOutCount,
        boxChangedCount: finishedSession.boxChangedCount,
        isTimed: finishedSession.isTimed,
        durationSeconds,
      };
    },
    [decks]
  );

  const submitAnswer = useCallback(
    (isCorrect: boolean, isTimedOut: boolean) => {
      if (!activeSession || !currentCard) return;
      if (submittedIndexRef.current === activeSession.currentIndex) return;

      submittedIndexRef.current = activeSession.currentIndex;
      setShowAnswer(false);

      const finished = onAnswerCard(currentCard.id, isCorrect, isTimedOut);
      if (finished) {
        setSummary(buildSummary(finished));
      }
    },
    [activeSession, currentCard, onAnswerCard, buildSummary]
  );

  const handleRedo = useCallback(() => {
    const finished = onRedoAnswer();
    if (finished) {
      setSummary(buildSummary(finished));
    }
  }, [onRedoAnswer, buildSummary]);

  useEffect(() => {
    if (!activeSession || activeSession.isTimed) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey)) return;
      const key = e.key.toLowerCase();

      if (key === 'z' && !e.shiftKey) {
        if (activeSession.history.length > 0) {
          e.preventDefault();
          onUndoAnswer();
        }
      } else if (key === 'y' || (key === 'z' && e.shiftKey)) {
        if (activeSession.redoStack.length > 0) {
          e.preventDefault();
          handleRedo();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activeSession, onUndoAnswer, handleRedo]);

  // ریست کردن وضعیت نمایش پاسخ و قفل هنگام رفتن به کارت بعدی
  useEffect(() => {
    submittedIndexRef.current = null;
    setShowAnswer(false);
    setRemainingMs(CARD_TIME_LIMIT_MS);
  }, [activeSession?.currentIndex, activeSession?.deckId]);

  // تایمر ۱۵ ثانیه‌ای مقاوم در برابر تغییر تب مرورگر
  useEffect(() => {
    if (!activeSession || !activeSession.isTimed || !currentCard) return;

    const deadline = Date.now() + CARD_TIME_LIMIT_MS;
    setRemainingMs(CARD_TIME_LIMIT_MS);

    const intervalId = window.setInterval(() => {
      const left = Math.max(0, deadline - Date.now());
      setRemainingMs(left);

      if (left === 0) {
        window.clearInterval(intervalId);
        submitAnswer(false, true);
      }
    }, 100);

    return () => {
      window.clearInterval(intervalId);
    };
  }, [activeSession?.currentIndex, activeSession?.isTimed, currentCard, submitAnswer]);

  // ۱. نمایش خلاصه پایان جلسه
  if (summary) {
    const totalAnswered = summary.correctCount + summary.wrongCount;
    const accuracy =
      totalAnswered > 0
        ? Math.round((summary.correctCount / totalAnswered) * 100)
        : 0;

    return (
      <section className="study-wrapper">
        <div className="card-box study-card">
          <h2>پایان جلسه مطالعه — {summary.deckName}</h2>
          <div className="summary-grid">
            <div className="stat-item">
              <span className="meta">پاسخ درست</span>
              <strong>{summary.correctCount}</strong>
            </div>
            <div className="stat-item">
              <span className="meta">پاسخ غلط</span>
              <strong>{summary.wrongCount}</strong>
            </div>
            <div className="stat-item">
              <span className="meta">درصد موفقیت</span>
              <strong>{accuracy}%</strong>
            </div>
            <div className="stat-item">
              <span className="meta">مدت جلسه</span>
              <strong>{formatDuration(summary.durationSeconds)}</strong>
            </div>
            <div className="stat-item">
              <span className="meta">تغییر جعبه</span>
              <strong>{summary.boxChangedCount} کارت</strong>
            </div>
            {summary.isTimed && (
              <div className="stat-item">
                <span className="meta">پایان زمان</span>
                <strong>{summary.timedOutCount} کارت</strong>
              </div>
            )}
          </div>
          <div className="actions">
            <button onClick={() => setSummary(null)}>شروع جلسه جدید</button>
          </div>
        </div>
      </section>
    );
  }

  // ۲. نمایش جلسه فعال (یا ادامه جلسه پس از رفرش)
  if (activeSession && currentCard) {
    const deck = decks.find((d) => d.id === activeSession.deckId);
    const remainingSeconds = Math.ceil(remainingMs / 1000);
    const isWarning = activeSession.isTimed && remainingSeconds <= 5;

    return (
      <section className="study-wrapper">
        <div className="study-header">
          <div>
            <h2>{deck?.name ?? 'جلسه مطالعه'}</h2>
            <p className="meta">
              کارت {activeSession.currentIndex + 1} از{' '}
              {activeSession.cardIds.length} | درست:{' '}
              {activeSession.correctCount} | غلط: {activeSession.wrongCount}
            </p>
          </div>

          <div className="actions" style={{ marginTop: 0 }}>
            {activeSession.isTimed && (
              <span className={`timer-badge ${isWarning ? 'warning' : ''}`}>
                ⏱ {remainingSeconds} ثانیه
              </span>
            )}
            <button
              className="secondary"
              onClick={() => {
                const finished = onEndSession();
                if (finished) setSummary(buildSummary(finished));
              }}
            >
              پایان زودهنگام
            </button>
          </div>
        </div>

        {!activeSession.isTimed && (
          <div className="undo-redo-bar">
            <button
              className="secondary"
              disabled={activeSession.history.length === 0}
              onClick={onUndoAnswer}
              title="بازگردانی آخرین پاسخ (Ctrl+Z)"
            >
              ↩ بازگردانی ({activeSession.history.length})
            </button>
            <button
              className="secondary"
              disabled={activeSession.redoStack.length === 0}
              onClick={handleRedo}
              title="انجام دوباره پاسخ (Ctrl+Y)"
            >
              ↪ انجام دوباره ({activeSession.redoStack.length})
            </button>
          </div>
        )}

        <div className="card-box study-card">
          <p className="meta">جعبه {currentCard.box}</p>
          <div className="study-question">{currentCard.question}</div>

          {showAnswer ? (
            <>
              <div className="study-answer">
                <strong>پاسخ:</strong> {currentCard.answer}
              </div>
              <div className="actions">
                <button onClick={() => submitAnswer(true, false)}>
                  بلد بودم
                </button>
                <button
                  className="danger"
                  onClick={() => submitAnswer(false, false)}
                >
                  بلد نبودم
                </button>
              </div>
            </>
          ) : (
            <div className="actions">
              <button onClick={() => setShowAnswer(true)}>نمایش پاسخ</button>
            </div>
          )}
        </div>
      </section>
    );
  }

  // ۳. صفحه انتخاب مجموعه برای شروع جلسه جدید
  const dueCards = currentDeckId
    ? getDueCardsForDeck(cards, currentDeckId)
    : [];
  const deckAllCards = cards.filter((c) => c.deckId === currentDeckId);
  const nearestNextReview =
    dueCards.length === 0 && deckAllCards.length > 0
      ? Math.min(...deckAllCards.map((c) => c.nextReviewAt))
      : null;

  return (
    <section className="study-wrapper">
      <h2>شروع جلسه مطالعه</h2>

      {decks.length === 0 ? (
        <p className="empty-state">
          ابتدا از صفحه «مجموعه‌ها» یک مجموعه و چند کارت بسازید.
        </p>
      ) : (
        <div className="card-box study-setup">
          <div className="form-group">
            <label htmlFor="deck-select" className="field-label">
              انتخاب مجموعه
            </label>
            <select
              id="deck-select"
              value={currentDeckId}
              onChange={(e) => setSelectedDeckId(e.target.value)}
              className="select-input"
            >
              {decks.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>
          </div>

          <label className="toggle-card">
            <div>
              <div className="toggle-title">حالت زمان‌دار</div>
              <div className="meta">۱۵ ثانیه زمان برای پاسخ به هر کارت</div>
            </div>
            <span className="switch">
              <input
                type="checkbox"
                checked={isTimedChoice}
                onChange={(e) => setIsTimedChoice(e.target.checked)}
              />
              <span className="slider" />
            </span>
          </label>

          {dueCards.length > 0 ? (
            <div className="setup-footer">
              <p className="meta">
                تعداد کارت‌های آماده مرور: <strong>{dueCards.length}</strong>
              </p>
              <button
                className="start-btn"
                onClick={() =>
                  onStartSession(
                    currentDeckId,
                    dueCards.map((c) => c.id),
                    isTimedChoice
                  )
                }
              >
                شروع جلسه مطالعه
              </button>
            </div>
          ) : (
            <p className="empty-state">
              {deckAllCards.length === 0
                ? 'این مجموعه هنوز هیچ کارتی ندارد.'
                : `کارت سررسید شده‌ای وجود ندارد. نزدیک‌ترین مرور بعدی: ${new Date(
                    nearestNextReview!
                  ).toLocaleString('fa-IR')}`}
            </p>
          )}
        </div>
      )}
    </section>
  );
}
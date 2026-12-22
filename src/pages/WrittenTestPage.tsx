import { useEffect, useRef, useState } from 'react';
import type { Deck, Flashcard } from '../types';
import { isWrittenAnswerMatch, selectTestCards } from '../logic/writtenTest';
import type { WrittenTestItem } from '../logic/writtenTest';

interface WrittenTestPageProps {
  decks: Deck[];
  cards: Flashcard[];
}

type TestPhase = 'setup' | 'active' | 'summary';
type QuestionLimit = 'all' | '5' | '10' | '20';

function formatDuration(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return mins > 0 ? `${mins} دقیقه و ${secs} ثانیه` : `${secs} ثانیه`;
}

export function WrittenTestPage({ decks, cards }: WrittenTestPageProps) {
  const [phase, setPhase] = useState<TestPhase>('setup');
  const [selectedDeckId, setSelectedDeckId] = useState<string>('all');
  const [questionLimit, setQuestionLimit] = useState<QuestionLimit>('all');
  const [shuffleCards, setShuffleCards] = useState<boolean>(true);

  const [testCards, setTestCards] = useState<Flashcard[]>([]);
  const [currentIndex, setCurrentIndex] = useState<number>(0);
  const [userInput, setUserInput] = useState<string>('');
  const [currentFeedback, setCurrentFeedback] =
    useState<WrittenTestItem | null>(null);
  const [results, setResults] = useState<WrittenTestItem[]>([]);
  const [startedAt, setStartedAt] = useState<number>(0);
  const [durationSeconds, setDurationSeconds] = useState<number>(0);

  const inputRef = useRef<HTMLInputElement | null>(null);

  const effectiveDeckId =
    selectedDeckId === 'all' || decks.some((d) => d.id === selectedDeckId)
      ? selectedDeckId
      : 'all';

  const availableCards =
    effectiveDeckId === 'all'
      ? cards
      : cards.filter((c) => c.deckId === effectiveDeckId);

  const currentCard = testCards[currentIndex];

  useEffect(() => {
    if (phase === 'active' && !currentFeedback) {
      inputRef.current?.focus();
    }
  }, [phase, currentIndex, currentFeedback]);

  const handleStartTest = () => {
    const limit = questionLimit === 'all' ? 'all' : Number(questionLimit);
    const chosen = selectTestCards(cards, effectiveDeckId, limit, shuffleCards);
    if (chosen.length === 0) return;

    setTestCards(chosen);
    setCurrentIndex(0);
    setUserInput('');
    setCurrentFeedback(null);
    setResults([]);
    setStartedAt(Date.now());
    setDurationSeconds(0);
    setPhase('active');
  };

  const handleCheckAnswer = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentCard || currentFeedback) return;

    const trimmed = userInput.trim();
    if (!trimmed) return;

    const matched = isWrittenAnswerMatch(trimmed, currentCard.answer);
    setCurrentFeedback({
      cardId: currentCard.id,
      question: currentCard.question,
      expectedAnswer: currentCard.answer,
      userAnswer: trimmed,
      isCorrect: matched,
    });
  };

  const handleSkipQuestion = () => {
    if (!currentCard || currentFeedback) return;

    setCurrentFeedback({
      cardId: currentCard.id,
      question: currentCard.question,
      expectedAnswer: currentCard.answer,
      userAnswer: '',
      isCorrect: false,
    });
  };

  const finishTest = (finalResults: WrittenTestItem[]) => {
    setResults(finalResults);
    setDurationSeconds(Math.max(1, Math.round((Date.now() - startedAt) / 1000)));
    setCurrentFeedback(null);
    setPhase('summary');
  };

  const handleNextQuestion = () => {
    if (!currentFeedback) return;
    const nextResults = [...results, currentFeedback];

    if (currentIndex + 1 >= testCards.length) {
      finishTest(nextResults);
      return;
    }

    setResults(nextResults);
    setCurrentIndex((prev) => prev + 1);
    setUserInput('');
    setCurrentFeedback(null);
  };

  const handleFinishEarly = () => {
    const finalResults = currentFeedback
      ? [...results, currentFeedback]
      : results;
    finishTest(finalResults);
  };

  // ۱. صفحه کارنامه پایان آزمون
  if (phase === 'summary') {
    const totalAnswered = results.length;
    const correctCount = results.filter((r) => r.isCorrect).length;
    const wrongCount = totalAnswered - correctCount;
    const accuracy =
      totalAnswered > 0 ? Math.round((correctCount / totalAnswered) * 100) : 0;

    return (
      <section className="study-wrapper">
        <div className="card-box study-card">
          <h2>کارنامه آزمون نوشتاری</h2>
          <p className="meta">
            این آزمون مستقل از سیستم لایتنر است و جعبه هیچ کارتی تغییر نکرده است.
          </p>

          <div className="summary-grid">
            <div className="stat-item">
              <span className="meta">پاسخ درست</span>
              <strong>{correctCount}</strong>
            </div>
            <div className="stat-item">
              <span className="meta">پاسخ غلط / ردشده</span>
              <strong>{wrongCount}</strong>
            </div>
            <div className="stat-item">
              <span className="meta">درصد نمره</span>
              <strong>{accuracy}%</strong>
            </div>
            <div className="stat-item">
              <span className="meta">مدت آزمون</span>
              <strong>{formatDuration(durationSeconds)}</strong>
            </div>
          </div>

          {results.length > 0 && (
            <div className="review-list">
              <h3>مرور پاسخ‌ها</h3>
              {results.map((item, idx) => (
                <div
                  key={`${item.cardId}-${idx}`}
                  className={`review-item ${
                    item.isCorrect ? 'is-correct' : 'is-wrong'
                  }`}
                >
                  <div className="badge-row">
                    <span className="badge badge-neutral">سوال {idx + 1}</span>
                    <span
                      className={`badge ${
                        item.isCorrect ? 'badge-primary' : 'badge-danger'
                      }`}
                    >
                      {item.isCorrect
                        ? 'درست'
                        : item.userAnswer
                          ? 'نادرست'
                          : 'ردشده'}
                    </span>
                  </div>
                  <p>
                    <strong>سوال:</strong> {item.question}
                  </p>
                  <p>
                    <strong>پاسخ شما:</strong>{' '}
                    {item.userAnswer || '— (پاسخی ثبت نشد)'}
                  </p>
                  {!item.isCorrect && (
                    <p>
                      <strong>پاسخ صحیح:</strong> {item.expectedAnswer}
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}

          <div className="actions">
            <button onClick={() => setPhase('setup')}>شروع آزمون جدید</button>
          </div>
        </div>
      </section>
    );
  }

  // ۲. صفحه اجرای آزمون نوشتاری
  if (phase === 'active' && currentCard) {
    const correctSoFar =
      results.filter((r) => r.isCorrect).length +
      (currentFeedback?.isCorrect ? 1 : 0);

    return (
      <section className="study-wrapper">
        <div className="study-header">
          <div>
            <h2>آزمون نوشتاری</h2>
            <p className="meta">
              سوال {currentIndex + 1} از {testCards.length} | درست:{' '}
              {correctSoFar}
            </p>
          </div>
          <button className="secondary" onClick={handleFinishEarly}>
            پایان آزمون
          </button>
        </div>

        <div className="card-box study-card">
          <div className="study-question">{currentCard.question}</div>

          {!currentFeedback ? (
            <form onSubmit={handleCheckAnswer} className="written-form">
              <input
                ref={inputRef}
                type="text"
                value={userInput}
                onChange={(e) => setUserInput(e.target.value)}
                placeholder="پاسخ خود را اینجا بنویسید..."
                className="text-input"
              />
              <div className="actions">
                <button type="submit" disabled={!userInput.trim()}>
                  بررسی پاسخ
                </button>
                <button
                  type="button"
                  className="secondary"
                  onClick={handleSkipQuestion}
                >
                  نمی‌دانم (نمایش پاسخ)
                </button>
              </div>
            </form>
          ) : (
            <div className="written-feedback-block">
              <div
                className={`written-feedback ${
                  currentFeedback.isCorrect ? 'is-correct' : 'is-wrong'
                }`}
              >
                <p>
                  <strong>
                    {currentFeedback.isCorrect
                      ? 'آفرین! پاسخ درست است.'
                      : 'پاسخ با جواب اصلی مطابقت نداشت.'}
                  </strong>
                </p>
                <p>
                  <strong>پاسخ شما:</strong>{' '}
                  {currentFeedback.userAnswer || '— (پاسخی ثبت نشد)'}
                </p>
                <p>
                  <strong>پاسخ صحیح:</strong> {currentFeedback.expectedAnswer}
                </p>
              </div>

              <div className="actions">
                <button onClick={handleNextQuestion}>
                  {currentIndex + 1 >= testCards.length
                    ? 'مشاهده کارنامه'
                    : 'سوال بعدی'}
                </button>
              </div>
            </div>
          )}
        </div>
      </section>
    );
  }

  // ۳. صفحه تنظیمات و شروع آزمون
  return (
    <section className="study-wrapper">
      <h2>آزمون نوشتاری مستقل</h2>

      {cards.length === 0 ? (
        <p className="empty-state">
          برای شروع آزمون نوشتاری ابتدا از صفحه «مجموعه‌ها» چند فلش‌کارت بسازید.
        </p>
      ) : (
        <div className="card-box study-setup">
          <p className="meta">
            در این بخش می‌توانید دانش خود را با تایپ پاسخ بسنجید. نتایج این
            آزمون تاثیری روی جعبه‌ها و زمان‌بندی مرور لایتنر ندارد.
          </p>

          <div className="form-group">
            <label htmlFor="written-deck-select" className="field-label">
              انتخاب مجموعه
            </label>
            <select
              id="written-deck-select"
              value={effectiveDeckId}
              onChange={(e) => setSelectedDeckId(e.target.value)}
              className="select-input"
            >
              <option value="all">همه مجموعه‌ها ({cards.length} کارت)</option>
              {decks.map((d) => {
                const count = cards.filter((c) => c.deckId === d.id).length;
                return (
                  <option key={d.id} value={d.id}>
                    {d.name} ({count} کارت)
                  </option>
                );
              })}
            </select>
          </div>

          <div className="form-group">
            <label htmlFor="written-limit-select" className="field-label">
              تعداد سوالات
            </label>
            <select
              id="written-limit-select"
              value={questionLimit}
              onChange={(e) =>
                setQuestionLimit(e.target.value as QuestionLimit)
              }
              className="select-input"
            >
              <option value="all">همه کارت‌های انتخاب‌شده</option>
              <option value="5">۵ سوال</option>
              <option value="10">۱۰ سوال</option>
              <option value="20">۲۰ سوال</option>
            </select>
          </div>

          <label className="toggle-card">
            <div>
              <div className="toggle-title">ترتیب تصادفی سوالات</div>
              <div className="meta">
                سوالات در هر بار شروع آزمون به‌صورت تصادفی چیده می‌شوند
              </div>
            </div>
            <span className="switch">
              <input
                type="checkbox"
                checked={shuffleCards}
                onChange={(e) => setShuffleCards(e.target.checked)}
              />
              <span className="slider" />
            </span>
          </label>

          {availableCards.length > 0 ? (
            <div className="setup-footer">
              <span className="meta">
                کارت‌های موجود برای آزمون:{' '}
                <strong>{availableCards.length}</strong>
              </span>
              <button className="start-btn" onClick={handleStartTest}>
                شروع آزمون نوشتاری
              </button>
            </div>
          ) : (
            <p className="empty-state">
              مجموعه انتخاب‌شده هنوز هیچ کارتی ندارد.
            </p>
          )}
        </div>
      )}
    </section>
  );
}
import { useEffect, useState } from 'react';
import { WrittenTestPage } from './pages/WrittenTestPage';
import {
  Navigate,
  NavLink,
  Route,
  Routes,
  useNavigate,
  useParams,
} from 'react-router-dom';
import type { AppData, Deck, Flashcard, StudySession } from './types';
import { loadAppData, saveAppData, DEFAULT_APP_DATA } from './storage/storage';
import { reviewCard } from './logic/leitner';
import { createClozeCards, syncClozeGroupCards } from './logic/cloze';
import type { ParsedClozeItem } from './logic/cloze';
import { DecksPage } from './pages/DecksPage';
import { AllCardsPage } from './pages/AllCardsPage';
import { SettingsPage } from './pages/SettingsPage';
import { DeckDetailPage } from './pages/DeckDetailPage';
import { StudySessionPage } from './pages/StudySessionPage';
import {
  applyStudyRedo,
  applyStudyUndo,
  createHistoryEntry,
} from './logic/studyHistory';
import './App.css';

interface DeckDetailRouteProps {
  decks: Deck[];
  cards: Flashcard[];
  onBack: () => void;
  onAddStandardCard: (deckId: string, question: string, answer: string) => void;
  onEditStandardCard: (cardId: string, question: string, answer: string) => void;
  onAddClozeCards: (
    deckId: string,
    sourceText: string,
    items: ParsedClozeItem[]
  ) => void;
  onEditClozeGroup: (
    deckId: string,
    groupId: string,
    sourceText: string,
    items: ParsedClozeItem[]
  ) => void;
  onDeleteCard: (cardId: string) => void;
}

function DeckDetailRoute({
  decks,
  cards,
  onBack,
  onAddStandardCard,
  onEditStandardCard,
  onAddClozeCards,
  onEditClozeGroup,
  onDeleteCard,
}: DeckDetailRouteProps) {
  const { deckId } = useParams<{ deckId: string }>();
  const selectedDeck = decks.find((d) => d.id === deckId);

  if (!selectedDeck) {
    return (
      <div className="empty-state">
        <p>مجموعه مورد نظر پیدا نشد.</p>
        <button className="secondary" onClick={onBack}>
          بازگشت به مجموعه‌ها
        </button>
      </div>
    );
  }

  const deckCards = cards.filter((c) => c.deckId === selectedDeck.id);

  return (
    <DeckDetailPage
      deck={selectedDeck}
      cards={deckCards}
      onBack={onBack}
      onAddStandardCard={onAddStandardCard}
      onEditStandardCard={onEditStandardCard}
      onAddClozeCards={onAddClozeCards}
      onEditClozeGroup={onEditClozeGroup}
      onDeleteCard={onDeleteCard}
    />
  );
}

function App() {
  const [initial] = useState(() => loadAppData());
  const [data, setData] = useState<AppData>(initial.data);
  const [storageWarning, setStorageWarning] = useState<boolean>(
    initial.hadError
  );
  const navigate = useNavigate();

  useEffect(() => {
    saveAppData(data);
  }, [data]);

  const handleAddDeck = (name: string) => {
    const newDeck: Deck = {
      id: crypto.randomUUID(),
      name,
      createdAt: Date.now(),
    };
    setData((prev) => ({ ...prev, decks: [...prev.decks, newDeck] }));
  };

  const handleEditDeck = (id: string, newName: string) => {
    setData((prev) => ({
      ...prev,
      decks: prev.decks.map((d) => (d.id === id ? { ...d, name: newName } : d)),
    }));
  };

  const handleDeleteDeck = (id: string) => {
    setData((prev) => ({
      ...prev,
      decks: prev.decks.filter((d) => d.id !== id),
      cards: prev.cards.filter((c) => c.deckId !== id),
      activeSession:
        prev.activeSession?.deckId === id ? null : prev.activeSession,
    }));
  };

  const handleAddStandardCard = (
    deckId: string,
    question: string,
    answer: string
  ) => {
    const newCard: Flashcard = {
      id: crypto.randomUUID(),
      deckId,
      question,
      answer,
      box: 1,
      nextReviewAt: Date.now(),
    };
    setData((prev) => ({ ...prev, cards: [...prev.cards, newCard] }));
  };

  const handleEditStandardCard = (
    cardId: string,
    question: string,
    answer: string
  ) => {
    setData((prev) => ({
      ...prev,
      cards: prev.cards.map((c) =>
        c.id === cardId ? { ...c, question, answer } : c
      ),
    }));
  };

  const handleAddClozeCards = (
    deckId: string,
    sourceText: string,
    items: ParsedClozeItem[]
  ) => {
    const newCards = createClozeCards(deckId, sourceText, items);
    setData((prev) => ({ ...prev, cards: [...prev.cards, ...newCards] }));
  };

  const handleEditClozeGroup = (
    deckId: string,
    groupId: string,
    sourceText: string,
    items: ParsedClozeItem[]
  ) => {
    setData((prev) => {
      const existingGroup = prev.cards.filter(
        (c) => c.clozeGroupId === groupId
      );
      const otherCards = prev.cards.filter((c) => c.clozeGroupId !== groupId);
      const synced = syncClozeGroupCards(
        existingGroup,
        deckId,
        groupId,
        sourceText,
        items
      );
      return { ...prev, cards: [...otherCards, ...synced] };
    });
  };

  const handleDeleteCard = (cardId: string) => {
    setData((prev) => {
      const remainingCards = prev.cards.filter((c) => c.id !== cardId);
      let nextSession = prev.activeSession;

      if (nextSession) {
        const removedIdx = nextSession.cardIds.indexOf(cardId);
        const filteredIds = nextSession.cardIds.filter((id) => id !== cardId);
        const adjustedIndex =
          removedIdx !== -1 && removedIdx < nextSession.currentIndex
            ? Math.max(0, nextSession.currentIndex - 1)
            : nextSession.currentIndex;

        if (filteredIds.length === 0 || adjustedIndex >= filteredIds.length) {
          nextSession = null;
        } else {
          nextSession = {
            ...nextSession,
            cardIds: filteredIds,
            currentIndex: adjustedIndex,
            history: nextSession.history.filter((e) => e.cardId !== cardId),
            redoStack: nextSession.redoStack.filter((e) => e.cardId !== cardId),
          };
        }
      }

      return {
        ...prev,
        cards: remainingCards,
        activeSession: nextSession,
      };
    });
  };

  const handleStartSession = (
    deckId: string,
    cardIds: string[],
    isTimed: boolean
  ) => {
    const newSession: StudySession = {
      deckId,
      cardIds,
      currentIndex: 0,
      correctCount: 0,
      wrongCount: 0,
      timedOutCount: 0,
      boxChangedCount: 0,
      isTimed,
      startedAt: Date.now(),
      history: [],
      redoStack: [],
    };
    setData((prev) => ({ ...prev, activeSession: newSession }));
  };

  const handleAnswerCard = (
    cardId: string,
    isCorrect: boolean,
    isTimedOut: boolean
  ): StudySession | null => {
    const session = data.activeSession;
    const card = data.cards.find((c) => c.id === cardId);
    if (!session || !card) return null;

    const { updatedCard, boxChanged } = reviewCard(
      card,
      isCorrect,
      data.settings.testModeMinutes
    );

    const historyEntry = session.isTimed
      ? null
      : createHistoryEntry(card, updatedCard, isCorrect, boxChanged);

    const nextSession: StudySession = {
      ...session,
      currentIndex: session.currentIndex + 1,
      correctCount: session.correctCount + (isCorrect ? 1 : 0),
      wrongCount: session.wrongCount + (isCorrect ? 0 : 1),
      timedOutCount: session.timedOutCount + (isTimedOut ? 1 : 0),
      boxChangedCount: session.boxChangedCount + (boxChanged ? 1 : 0),
      history: historyEntry
        ? [...session.history, historyEntry]
        : session.history,
      redoStack: [],
    };

    const isFinished = nextSession.currentIndex >= nextSession.cardIds.length;

    setData((prev) => ({
      ...prev,
      cards: prev.cards.map((c) => (c.id === cardId ? updatedCard : c)),
      activeSession: isFinished ? null : nextSession,
    }));

    return isFinished ? nextSession : null;
  };

  const handleEndSession = (): StudySession | null => {
    const current = data.activeSession;
    setData((prev) => ({ ...prev, activeSession: null }));
    return current;
  };

  const handleUndoAnswer = () => {
    setData((prev) => {
      if (!prev.activeSession) return prev;
      const result = applyStudyUndo(prev.cards, prev.activeSession);
      if (!result) return prev;
      return {
        ...prev,
        cards: result.cards,
        activeSession: result.session,
      };
    });
  };

  const handleRedoAnswer = (): StudySession | null => {
    if (!data.activeSession) return null;
    const result = applyStudyRedo(data.cards, data.activeSession);
    if (!result) return null;

    setData((prev) => ({
      ...prev,
      cards: result.cards,
      activeSession: result.finishedSession ? null : result.session,
    }));

    return result.finishedSession;
  };

  const handleToggleTestMode = (enabled: boolean) => {
    setData((prev) => ({
      ...prev,
      settings: { ...prev.settings, testModeMinutes: enabled },
    }));
  };

  const handleImportData = (imported: AppData) => {
    setData(imported);
  };

  const handleResetAllData = () => {
    setData(DEFAULT_APP_DATA);
  };



  return (
    <div className="app-shell" dir="rtl">
      <header className="navbar">
        <h1>جعبه لایتنر</h1>
        <nav className="nav-links">
          <NavLink to="/decks">مجموعه‌ها</NavLink>
          <NavLink to="/study">
            جلسه مطالعه {data.activeSession ? '(نیمه‌تمام)' : ''}
          </NavLink>
          <NavLink to="/all-cards">همه کارت‌ها</NavLink>
          <NavLink to="/written-test">آزمون نوشتاری</NavLink>
          <NavLink to="/settings">تنظیمات</NavLink>
        </nav>
      </header>

      {storageWarning && (
        <div className="error-banner">
          داده‌های قبلی در حافظه مرورگر خراب بودند و با مقدار پیش‌فرض بازنشانی شدند.
          <button onClick={() => setStorageWarning(false)}>بستن</button>
        </div>
      )}

      <main className="main-content">
        <Routes>
          <Route
            path="/"
            element={
              <Navigate
                to={initial.data.activeSession ? '/study' : '/decks'}
                replace
              />
            }
          />
          <Route
            path="/written-test"
            element={<WrittenTestPage decks={data.decks} cards={data.cards} />}
          />
          <Route
            path="/decks"
            element={
              <DecksPage
                decks={data.decks}
                cards={data.cards}
                onAddDeck={handleAddDeck}
                onEditDeck={handleEditDeck}
                onDeleteDeck={handleDeleteDeck}
                onOpenDeck={(id) => navigate(`/deck/${id}`)}
              />
            }
          />
          <Route
            path="/deck/:deckId"
            element={
              <DeckDetailRoute
                decks={data.decks}
                cards={data.cards}
                onBack={() => navigate('/decks')}
                onAddStandardCard={handleAddStandardCard}
                onEditStandardCard={handleEditStandardCard}
                onAddClozeCards={handleAddClozeCards}
                onEditClozeGroup={handleEditClozeGroup}
                onDeleteCard={handleDeleteCard}
              />
            }
          />
          <Route
            path="/study"
            element={
              <StudySessionPage
                decks={data.decks}
                cards={data.cards}
                activeSession={data.activeSession}
                onStartSession={handleStartSession}
                onAnswerCard={handleAnswerCard}
                onEndSession={handleEndSession}
                onUndoAnswer={handleUndoAnswer}
                onRedoAnswer={handleRedoAnswer}
              />
            }
          />
          <Route
            path="/all-cards"
            element={
              <AllCardsPage
                decks={data.decks}
                cards={data.cards}
                onOpenDeck={(id) => navigate(`/deck/${id}`)}
                onDeleteCard={handleDeleteCard}
              />
            }
          />
          <Route
            path="/settings"
            element={
              <SettingsPage
                data={data}
                onToggleTestMode={handleToggleTestMode}
                onImportData={handleImportData}
                onResetAllData={handleResetAllData}
              />
            }
          />
          <Route path="*" element={<Navigate to="/decks" replace />} />
        </Routes>
      </main>
    </div>
  );
}

export default App;
import { useEffect, useState } from 'react';
import type { AppData, Deck, Flashcard } from './types';
import { loadAppData, saveAppData } from './storage/storage';
import { DecksPage } from './pages/DecksPage';
import './App.css';
import { DeckDetailPage } from './pages/DeckDetailPage';
import { createClozeCards, syncClozeGroupCards } from './logic/cloze';
import type { ParsedClozeItem } from './logic/cloze';

type Page = 'decks' | 'deck-detail' | 'study' | 'all-cards' | 'settings';

function App() {
  const [initial] = useState(() => loadAppData());
  const [data, setData] = useState<AppData>(initial.data);
  const [storageWarning, setStorageWarning] = useState<boolean>(initial.hadError);
  const [activePage, setActivePage] = useState<Page>('decks');
  const [selectedDeckId, setSelectedDeckId] = useState<string | null>(null);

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
    if (selectedDeckId === id) {
      setSelectedDeckId(null);
      setActivePage('decks');
    }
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
    setData((prev) => ({
      ...prev,
      cards: prev.cards.filter((c) => c.id !== cardId),
    }));
  };

  return (
    <div className="app-shell" dir="rtl">
      <header className="navbar">
        <h1>جعبه لایتنر</h1>
        <nav className="nav-links">
          <button
            className={activePage === 'decks' ? 'active' : ''}
            onClick={() => setActivePage('decks')}
          >
            مجموعه‌ها
          </button>
          <button
            className={activePage === 'study' ? 'active' : ''}
            onClick={() => setActivePage('study')}
          >
            جلسه مطالعه
          </button>
          <button
            className={activePage === 'all-cards' ? 'active' : ''}
            onClick={() => setActivePage('all-cards')}
          >
            همه کارت‌ها
          </button>
          <button
            className={activePage === 'settings' ? 'active' : ''}
            onClick={() => setActivePage('settings')}
          >
            تنظیمات
          </button>
        </nav>
      </header>

      {storageWarning && (
        <div className="error-banner">
          داده‌های قبلی در حافظه مرورگر خراب بودند و با مقدار پیش‌فرض بازنشانی شدند.
          <button onClick={() => setStorageWarning(false)}>بستن</button>
        </div>
      )}

      <main className="main-content">
        {activePage === 'decks' && (
          <DecksPage
            decks={data.decks}
            cards={data.cards}
            onAddDeck={handleAddDeck}
            onEditDeck={handleEditDeck}
            onDeleteDeck={handleDeleteDeck}
            onOpenDeck={(id) => {
              setSelectedDeckId(id);
              setActivePage('deck-detail');
            }}
          />
        )}

        {activePage === 'deck-detail' && (() => {
          const selectedDeck = data.decks.find((d) => d.id === selectedDeckId);
          if (!selectedDeck) return <p>مجموعه‌ای انتخاب نشده است.</p>;
          const deckCards = data.cards.filter((c) => c.deckId === selectedDeck.id);
          return (
            <DeckDetailPage
              deck={selectedDeck}
              cards={deckCards}
              onBack={() => setActivePage('decks')}
              onAddStandardCard={handleAddStandardCard}
              onEditStandardCard={handleEditStandardCard}
              onAddClozeCards={handleAddClozeCards}
              onEditClozeGroup={handleEditClozeGroup}
              onDeleteCard={handleDeleteCard}
            />
          );
        })()}
        
        {activePage === 'study' && <p>صفحه جلسه مطالعه (در مرحله بعد)</p>}
        {activePage === 'all-cards' && <p>صفحه همه کارت‌ها (در مرحله بعد)</p>}
        {activePage === 'settings' && <p>صفحه تنظیمات (در مرحله بعد)</p>}
      </main>
    </div>
  );
}

export default App;
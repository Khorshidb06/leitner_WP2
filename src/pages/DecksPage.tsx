import { useState } from 'react';
import type { Deck, Flashcard } from '../types';
import { isCardDue } from '../logic/leitner';

interface DecksPageProps {
  decks: Deck[];
  cards: Flashcard[];
  onAddDeck: (name: string) => void;
  onEditDeck: (id: string, newName: string) => void;
  onDeleteDeck: (id: string) => void;
  onOpenDeck: (id: string) => void;
}

export function DecksPage({
  decks,
  cards,
  onAddDeck,
  onEditDeck,
  onDeleteDeck,
  onOpenDeck,
}: DecksPageProps) {
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');

  const isDuplicate = (candidate: string, ignoreId?: string) => {
    const normalized = candidate.trim().toLowerCase();
    return decks.some(
      (d) => d.id !== ignoreId && d.name.trim().toLowerCase() === normalized
    );
  };

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      setError('نام مجموعه نمی‌تواند خالی باشد.');
      return;
    }
    if (isDuplicate(trimmed)) {
      setError('مجموعه‌ای با این نام قبلاً وجود دارد.');
      return;
    }
    onAddDeck(trimmed);
    setName('');
    setError('');
  };

  const handleSaveEdit = (id: string) => {
    const trimmed = editName.trim();
    if (!trimmed) {
      setError('نام مجموعه نمی‌تواند خالی باشد.');
      return;
    }
    if (isDuplicate(trimmed, id)) {
      setError('مجموعه‌ای با این نام قبلاً وجود دارد.');
      return;
    }
    onEditDeck(id, trimmed);
    setEditingId(null);
    setError('');
  };

  const handleDelete = (deck: Deck) => {
    const confirmed = window.confirm(
      `آیا از حذف مجموعه «${deck.name}» و تمام کارت‌های آن مطمئن هستید؟`
    );
    if (confirmed) {
      onDeleteDeck(deck.id);
    }
  };

  return (
    <section>
      <h2>مجموعه‌ها</h2>

      <form onSubmit={handleCreate} className="inline-form">
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="نام مجموعه جدید..."
        />
        <button type="submit">ساخت مجموعه</button>
      </form>

      {error && <p className="error-msg">{error}</p>}

      {decks.length === 0 ? (
        <p className="empty-state">هنوز هیچ مجموعه‌ای نساخته‌اید.</p>
      ) : (
        <div className="deck-grid">
          {decks.map((deck) => {
            const deckCards = cards.filter((c) => c.deckId === deck.id);
            const dueCount = deckCards.filter((c) => isCardDue(c)).length;

            return (
              <div key={deck.id} className="card-box">
                {editingId === deck.id ? (
                  <div className="inline-form">
                    <input
                      type="text"
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                    />
                    <button onClick={() => handleSaveEdit(deck.id)}>ذخیره</button>
                    <button
                      className="secondary"
                      onClick={() => setEditingId(null)}
                    >
                      انصراف
                    </button>
                  </div>
                ) : (
                  <>
                    <h3>{deck.name}</h3>
                    <p className="meta">
                      کل کارت‌ها: {deckCards.length} | آماده مرور: {dueCount}
                    </p>
                    <div className="actions">
                      <button onClick={() => onOpenDeck(deck.id)}>
                        باز کردن
                      </button>
                      <button
                        className="secondary"
                        onClick={() => {
                          setEditingId(deck.id);
                          setEditName(deck.name);
                          setError('');
                        }}
                      >
                        ویرایش
                      </button>
                      <button
                        className="danger"
                        onClick={() => handleDelete(deck)}
                      >
                        حذف
                      </button>
                    </div>
                  </>
                )}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
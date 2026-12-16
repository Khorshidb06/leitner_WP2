import { useState } from 'react';
import type { Deck, Flashcard } from '../types';
import { isCardDue } from '../logic/leitner';

interface AllCardsPageProps {
  decks: Deck[];
  cards: Flashcard[];
  onOpenDeck: (deckId: string) => void;
  onDeleteCard: (cardId: string) => void;
}

type DueFilter = 'all' | 'due' | 'not-due';

export function AllCardsPage({
  decks,
  cards,
  onOpenDeck,
  onDeleteCard,
}: AllCardsPageProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [deckFilter, setDeckFilter] = useState('all');
  const [boxFilter, setBoxFilter] = useState('all');
  const [dueFilter, setDueFilter] = useState<DueFilter>('all');

  const deckNameMap = new Map(decks.map((d) => [d.id, d.name]));
  const normalizedQuery = searchQuery.trim().toLowerCase();

  const filteredCards = cards.filter((card) => {
    if (deckFilter !== 'all' && card.deckId !== deckFilter) return false;
    if (boxFilter !== 'all' && String(card.box) !== boxFilter) return false;

    const due = isCardDue(card);
    if (dueFilter === 'due' && !due) return false;
    if (dueFilter === 'not-due' && due) return false;

    if (normalizedQuery) {
      const inQuestion = card.question.toLowerCase().includes(normalizedQuery);
      const inAnswer = card.answer.toLowerCase().includes(normalizedQuery);
      if (!inQuestion && !inAnswer) return false;
    }

    return true;
  });

  const hasActiveFilters =
    normalizedQuery !== '' ||
    deckFilter !== 'all' ||
    boxFilter !== 'all' ||
    dueFilter !== 'all';

  const resetFilters = () => {
    setSearchQuery('');
    setDeckFilter('all');
    setBoxFilter('all');
    setDueFilter('all');
  };

  return (
    <section>
      <h2>همه کارت‌ها</h2>

      <div className="card-box filter-panel">
        <div className="filter-grid">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="جست‌وجو در سوال یا پاسخ..."
            className="text-input"
          />

          <select
            value={deckFilter}
            onChange={(e) => setDeckFilter(e.target.value)}
            className="select-input"
          >
            <option value="all">همه مجموعه‌ها</option>
            {decks.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </select>

          <select
            value={boxFilter}
            onChange={(e) => setBoxFilter(e.target.value)}
            className="select-input"
          >
            <option value="all">همه جعبه‌ها</option>
            <option value="1">جعبه ۱</option>
            <option value="2">جعبه ۲</option>
            <option value="3">جعبه ۳</option>
            <option value="4">جعبه ۴</option>
            <option value="5">جعبه ۵</option>
          </select>

          <select
            value={dueFilter}
            onChange={(e) => setDueFilter(e.target.value as DueFilter)}
            className="select-input"
          >
            <option value="all">همه وضعیت‌ها</option>
            <option value="due">آماده مرور</option>
            <option value="not-due">سررسید نشده</option>
          </select>
        </div>

        <div className="filter-footer">
          <span className="meta">
            نمایش <strong>{filteredCards.length}</strong> کارت از مجموع{' '}
            <strong>{cards.length}</strong> کارت
          </span>
          {hasActiveFilters && (
            <button className="secondary" onClick={resetFilters}>
              پاک کردن فیلترها
            </button>
          )}
        </div>
      </div>

      {cards.length === 0 ? (
        <p className="empty-state">هنوز هیچ کارتی در برنامه ثبت نشده است.</p>
      ) : filteredCards.length === 0 ? (
        <p className="empty-state">
          هیچ کارتی با فیلترها یا عبارت جست‌وجوشده مطابقت ندارد.
        </p>
      ) : (
        <div className="deck-grid">
          {filteredCards.map((card) => {
            const due = isCardDue(card);
            return (
              <div key={card.id} className="card-box">
                <div className="badge-row">
                  <span className="badge badge-neutral">
                    {deckNameMap.get(card.deckId) ?? 'مجموعه حذف‌شده'}
                  </span>
                  <span className="badge badge-neutral">جعبه {card.box}</span>
                  <span
                    className={`badge ${
                      due ? 'badge-primary' : 'badge-neutral'
                    }`}
                  >
                    {due ? 'آماده مرور' : 'سررسید نشده'}
                  </span>
                  {card.clozeGroupId && (
                    <span className="badge badge-neutral">جای خالی</span>
                  )}
                </div>

                <p>
                  <strong>سوال:</strong> {card.question}
                </p>
                <p>
                  <strong>پاسخ:</strong> {card.answer}
                </p>

                <div className="actions">
                  <button
                    className="secondary"
                    onClick={() => onOpenDeck(card.deckId)}
                  >
                    باز کردن مجموعه
                  </button>
                  <button
                    className="danger"
                    onClick={() => {
                      if (window.confirm('آیا از حذف این کارت مطمئن هستید؟')) {
                        onDeleteCard(card.id);
                      }
                    }}
                  >
                    حذف
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
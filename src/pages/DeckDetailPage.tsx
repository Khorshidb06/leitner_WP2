import { useState } from 'react';
import type { Deck, Flashcard } from '../types';
import { isCardDue } from '../logic/leitner';
import { parseClozeText } from '../logic/cloze';
import type { ParsedClozeItem } from '../logic/cloze';

interface DeckDetailPageProps {
  deck: Deck;
  cards: Flashcard[];
  onBack: () => void;
  onAddStandardCard: (deckId: string, question: string, answer: string) => void;
  onEditStandardCard: (cardId: string, question: string, answer: string) => void;
  onAddClozeCards: (deckId: string, sourceText: string, items: ParsedClozeItem[]) => void;
  onEditClozeGroup: (
    deckId: string,
    groupId: string,
    sourceText: string,
    items: ParsedClozeItem[]
  ) => void;
  onDeleteCard: (cardId: string) => void;
}

type CardMode = 'standard' | 'cloze';

export function DeckDetailPage({
  deck,
  cards,
  onBack,
  onAddStandardCard,
  onEditStandardCard,
  onAddClozeCards,
  onEditClozeGroup,
  onDeleteCard,
}: DeckDetailPageProps) {
  const [mode, setMode] = useState<CardMode>('standard');
  const [question, setQuestion] = useState('');
  const [answer, setAnswer] = useState('');
  const [clozeText, setClozeText] = useState('');
  const [error, setError] = useState('');

  // وضعیت ویرایش کارت عادی
  const [editingCardId, setEditingCardId] = useState<string | null>(null);
  const [editQuestion, setEditQuestion] = useState('');
  const [editAnswer, setEditAnswer] = useState('');

  // وضعیت ویرایش گروه جای خالی
  const [editingClozeGroupId, setEditingClozeGroupId] = useState<string | null>(null);
  const [editClozeText, setEditClozeText] = useState('');

  const handleCreateStandard = (e: React.FormEvent) => {
    e.preventDefault();
    const q = question.trim();
    const a = answer.trim();
    if (!q || !a) {
      setError('سوال و پاسخ کارت نمی‌توانند خالی باشند.');
      return;
    }
    onAddStandardCard(deck.id, q, a);
    setQuestion('');
    setAnswer('');
    setError('');
  };

  const handleCreateCloze = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = parseClozeText(clozeText);
    if (!parsed.ok) {
      setError(parsed.error);
      return;
    }
    onAddClozeCards(deck.id, clozeText, parsed.items);
    setClozeText('');
    setError('');
  };

  const handleSaveStandardEdit = (cardId: string) => {
    const q = editQuestion.trim();
    const a = editAnswer.trim();
    if (!q || !a) {
      setError('سوال و پاسخ کارت نمی‌توانند خالی باشند.');
      return;
    }
    onEditStandardCard(cardId, q, a);
    setEditingCardId(null);
    setError('');
  };

  const handleSaveClozeEdit = (groupId: string) => {
    const parsed = parseClozeText(editClozeText);
    if (!parsed.ok) {
      setError(parsed.error);
      return;
    }
    onEditClozeGroup(deck.id, groupId, editClozeText, parsed.items);
    setEditingClozeGroupId(null);
    setError('');
  };

  return (
    <section>
      <div className="actions" style={{ marginTop: 0, marginBottom: '16px' }}>
        <button className="secondary" onClick={onBack}>
          ← بازگشت به مجموعه‌ها
        </button>
      </div>

      <h2>مجموعه: {deck.name}</h2>
      <p className="meta">تعداد کارت‌ها: {cards.length}</p>

      <div className="actions" style={{ marginBottom: '12px' }}>
        <button
          className={mode === 'standard' ? '' : 'secondary'}
          onClick={() => {
            setMode('standard');
            setError('');
          }}
        >
          کارت عادی
        </button>
        <button
          className={mode === 'cloze' ? '' : 'secondary'}
          onClick={() => {
            setMode('cloze');
            setError('');
          }}
        >
          کارت جای خالی ([[...]])
        </button>
      </div>

      {mode === 'standard' ? (
        <form onSubmit={handleCreateStandard} className="inline-form">
          <input
            type="text"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="سوال..."
          />
          <input
            type="text"
            value={answer}
            onChange={(e) => setAnswer(e.target.value)}
            placeholder="پاسخ..."
          />
          <button type="submit">افزودن کارت</button>
        </form>
      ) : (
        <form onSubmit={handleCreateCloze} className="inline-form">
          <input
            type="text"
            value={clozeText}
            onChange={(e) => setClozeText(e.target.value)}
            placeholder="مثال: پایتخت ایران [[تهران]] است"
          />
          <button type="submit">ساخت کارت‌های جای خالی</button>
        </form>
      )}

      {error && <p className="error-msg">{error}</p>}

      {cards.length === 0 ? (
        <p className="empty-state">هنوز کارتی در این مجموعه وجود ندارد.</p>
      ) : (
        <div className="deck-grid">
          {cards.map((card) => {
            const due = isCardDue(card);
            const isEditingStandard = editingCardId === card.id;
            const isEditingCloze =
              Boolean(card.clozeGroupId) &&
              editingClozeGroupId === card.clozeGroupId;

            return (
              <div key={card.id} className="card-box">
                {isEditingStandard ? (
                  <div className="inline-form">
                    <input
                      type="text"
                      value={editQuestion}
                      onChange={(e) => setEditQuestion(e.target.value)}
                      placeholder="سوال"
                    />
                    <input
                      type="text"
                      value={editAnswer}
                      onChange={(e) => setEditAnswer(e.target.value)}
                      placeholder="پاسخ"
                    />
                    <button onClick={() => handleSaveStandardEdit(card.id)}>
                      ذخیره
                    </button>
                    <button
                      className="secondary"
                      onClick={() => setEditingCardId(null)}
                    >
                      انصراف
                    </button>
                  </div>
                ) : isEditingCloze && card.clozeGroupId ? (
                  <div className="inline-form">
                    <input
                      type="text"
                      value={editClozeText}
                      onChange={(e) => setEditClozeText(e.target.value)}
                    />
                    <button
                      onClick={() => handleSaveClozeEdit(card.clozeGroupId!)}
                    >
                      ذخیره گروه جای خالی
                    </button>
                    <button
                      className="secondary"
                      onClick={() => setEditingClozeGroupId(null)}
                    >
                      انصراف
                    </button>
                  </div>
                ) : (
                  <>
                    <p>
                      <strong>سوال:</strong> {card.question}
                    </p>
                    <p>
                      <strong>پاسخ:</strong> {card.answer}
                    </p>
                    <p className="meta">
                      جعبه {card.box} | {due ? 'آماده مرور' : 'سررسید نشده'}
                      {card.clozeGroupId ? ' | جای خالی' : ''}
                    </p>
                    <div className="actions">
                      {card.clozeGroupId ? (
                        <button
                          className="secondary"
                          onClick={() => {
                            setEditingCardId(null);
                            setEditingClozeGroupId(card.clozeGroupId ?? null);
                            setEditClozeText(card.clozeSourceText ?? '');
                            setError('');
                          }}
                        >
                          ویرایش متن جای خالی
                        </button>
                      ) : (
                        <button
                          className="secondary"
                          onClick={() => {
                            setEditingClozeGroupId(null);
                            setEditingCardId(card.id);
                            setEditQuestion(card.question);
                            setEditAnswer(card.answer);
                            setError('');
                          }}
                        >
                          ویرایش
                        </button>
                      )}
                      <button
                        className="danger"
                        onClick={() => onDeleteCard(card.id)}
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
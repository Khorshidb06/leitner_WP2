import type { Flashcard } from '../types';

export interface ParsedClozeItem {
  clozeIndex: number;
  question: string;
  answer: string;
}

export type ClozeParseResult =
  | { ok: true; items: ParsedClozeItem[] }
  | { ok: false; error: string };

export function parseClozeText(rawText: string): ClozeParseResult {
  const text = rawText.trim();
  if (!text) {
    return { ok: false, error: 'متن کارت جای خالی نمی‌تواند خالی باشد.' };
  }

  const matches: { start: number; end: number; answer: string }[] = [];
  let i = 0;

  while (i < text.length) {
    if (text[i] === '[' && text[i + 1] === '[') {
      const closeIdx = text.indexOf(']]', i + 2);
      if (closeIdx === -1) {
        return { ok: false, error: 'جای خالی بسته نشده است (]] پیدا نشد).' };
      }

      const inner = text.slice(i + 2, closeIdx);
      if (inner.includes('[[') || inner.includes(']]')) {
        return { ok: false, error: 'براکت‌های تودرتو یا نامعتبر در متن وجود دارد.' };
      }

      const answer = inner.trim();
      if (!answer) {
        return { ok: false, error: 'متن داخل [[ ]] نمی‌تواند خالی باشد.' };
      }

      matches.push({ start: i, end: closeIdx + 2, answer });
      i = closeIdx + 2;
    } else if (text[i] === ']' && text[i + 1] === ']') {
      return { ok: false, error: 'براکت بسته ]] بدون باز شدن [[ وجود دارد.' };
    } else {
      i += 1;
    }
  }

  if (matches.length === 0) {
    return {
      ok: false,
      error: 'حداقل یک جای خالی با فرمت [[پاسخ]] باید در متن باشد.',
    };
  }

  const items: ParsedClozeItem[] = matches.map((target, targetIdx) => {
    let question = '';
    let cursor = 0;

    matches.forEach((m, idx) => {
      question += text.slice(cursor, m.start);
      question += idx === targetIdx ? '[...]' : m.answer;
      cursor = m.end;
    });
    question += text.slice(cursor);

    return {
      clozeIndex: targetIdx,
      question,
      answer: target.answer,
    };
  });

  return { ok: true, items };
}

export function createClozeCards(
  deckId: string,
  sourceText: string,
  items: ParsedClozeItem[],
  now: number = Date.now()
): Flashcard[] {
  const groupId = crypto.randomUUID();
  return items.map((item) => ({
    id: crypto.randomUUID(),
    deckId,
    question: item.question,
    answer: item.answer,
    box: 1,
    nextReviewAt: now,
    clozeGroupId: groupId,
    clozeSourceText: sourceText.trim(),
    clozeIndex: item.clozeIndex,
  }));
}

export function syncClozeGroupCards(
  existingGroupCards: Flashcard[],
  deckId: string,
  groupId: string,
  newSourceText: string,
  newItems: ParsedClozeItem[],
  now: number = Date.now()
): Flashcard[] {
  const remainingOld = [...existingGroupCards];

  return newItems.map((item) => {
    const matchIdx = remainingOld.findIndex(
      (oldCard) => oldCard.answer.trim() === item.answer.trim()
    );

    if (matchIdx !== -1) {
      const [matched] = remainingOld.splice(matchIdx, 1);
      return {
        ...matched,
        question: item.question,
        answer: item.answer,
        clozeSourceText: newSourceText.trim(),
        clozeIndex: item.clozeIndex,
      };
    }

    return {
      id: crypto.randomUUID(),
      deckId,
      question: item.question,
      answer: item.answer,
      box: 1,
      nextReviewAt: now,
      clozeGroupId: groupId,
      clozeSourceText: newSourceText.trim(),
      clozeIndex: item.clozeIndex,
    };
  });
}
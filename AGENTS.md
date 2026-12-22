# AGENTS.md — Development Guidelines

## 1. Commands
- **Run dev server:** `npm run dev`
- **Typecheck:** `npx tsc --noEmit`
- **Production build:** `npm run build`

Always run `npx tsc --noEmit` and `npm run build` before committing changes to check for errors.

---

## 2. Tech Stack & Constraints
- **Allowed stack:** React, TypeScript, Vite, plain CSS, and `react-router-dom`.
- **No backend:** The app is 100% client-side; app data and `activeSession` persist in `localStorage` (excluding Undo/Redo history, remaining card timer, and written test state).
- **No unnecessary dependencies:** Do not install UI frameworks, state-management libraries, or animation libraries unless strictly justified.
- **Strict typing:** Never use `as any` or `@ts-ignore`. Validate unknown data (from `localStorage` or JSON imports) using TypeScript type guards.

---

## 3. Architecture Rules
- Keep domain logic fully decoupled from React components:
  - `src/types/index.ts` — Shared interfaces and types.
  - `src/logic/leitner.ts` — Pure functions for box transitions, intervals, and due-card filtering.
  - `src/logic/cloze.ts` — Pure functions for parsing `[[cloze]]` syntax and syncing edits without resetting unchanged cards.
  - `src/logic/studyHistory.ts` — Pure functions for Undo/Redo in non-timed study sessions.
  - `src/logic/writtenTest.ts` — Pure functions for answer normalization, matching, and card selection in written tests.
  - `src/storage/storage.ts` — Safe `localStorage` read/write and JSON validation.
- Keep component files focused and modular under `src/pages/`.

---

## 4. Common Pitfalls & Guardrails
- **`verbatimModuleSyntax` error (`ts(1484)`):** Always use `import type { ... }` when importing interfaces or types; otherwise typecheck fails and Vite/browser may throw a runtime `SyntaxError`.
- **No state mutation:** Never mutate arrays or objects in React state directly; always return new copies using `map`, `filter`, or spread syntax.
- **Derived state for search/filter:** Never overwrite the main `cards` state with filtered/search results; compute filtered results during render.
- **Timers & `useEffect` cleanup:** In timed study mode (15s), calculate remaining time from timestamps (`Date.now()`) so tab switching does not drift, always clean up intervals in `useEffect`, and guard against duplicate submissions on rapid clicks.
- **Corrupted storage resilience:** Never assume `JSON.parse` succeeds or returns valid shapes; always wrap in `try/catch` and validate fields before loading into state.
- **Undo/Redo history:** Disabled in timed mode; clear `redoStack` on a new answer after Undo, and do not persist `history` or `redoStack` in `localStorage`.
- **Written test isolation:** Keep written tests independent from Leitner state; never modify a card's `box` or `nextReviewAt`.
- **CSS hygiene:** Apply `box-sizing: border-box` to `*, *::before, *::after`, stick to `:root` variables (palette, spacing, and font scales), avoid duplicate selectors, and respect `prefers-reduced-motion`.
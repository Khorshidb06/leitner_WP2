# Product Requirements Document — Leitner Box

## 1. Product Goal
Build a fully client-side web application for spaced-repetition learning using the **Leitner Box** method, implemented with **React** and **TypeScript**. All application data is persisted in browser `localStorage` with zero backend dependency.

---

## 2. Core Pages & Navigation
Users must be able to navigate seamlessly between five main views:
1. **Decks:** List of all decks showing total cards and due cards per deck.
2. **Flashcards (Deck Detail):** Create, view, edit, and delete standard and cloze cards within a deck.
3. **Study Session:** Review due cards (standard or timed mode) and view the end-of-session summary.
4. **All Cards:** Search and filter across all flashcards in the app.
5. **Settings:** Toggle test mode (minutes instead of days) and import/export JSON data.

---

## 3. Features & Definition of Done

### A. Decks & Flashcards Management
* Full CRUD for decks and flashcards.
* **Done when:**
  * Empty or duplicate deck names are rejected.
  * Empty card questions or answers are rejected.
  * Deleting a deck requires user confirmation and also removes its cards and any unfinished study session.
  * Newly created cards start in Box 1 and are immediately due for review.

### B. Cloze Deletion Cards
* Support creating cloze cards using `[[hidden text]]` syntax, generating an independent flashcard (with its own box and next review time) for each cloze deletion.
* **Done when:**
  * Text with no cloze deletions or unclosed brackets is rejected.
  * Editing cloze source text only creates newly added cloze cards and deletes removed ones, preserving the box and review schedule of unchanged cards.

### C. Leitner Box Logic & Test Mode
* Five boxes with review intervals of 1, 2, 4, 8, and 16 days. Correct answers advance the card one box (Box 5 stays in Box 5); incorrect answers reset the card to Box 1.
* **Done when:**
  * Leitner logic is completely decoupled from UI components.
  * Enabling test mode in Settings calculates intervals in minutes instead of days.

### D. Study Session & Timed Mode
* Start a session with a deck's due cards ordered from oldest due date first. Show the question, reveal the answer, and let the user mark "I knew it" or "I didn't know it".
* **Done when:**
  * If no cards are due, the session does not start and the nearest upcoming review time is displayed.
  * Only one unfinished session is allowed at a time; reloading the page resumes the session from the exact card with recorded stats intact.
  * Early exit is supported without modifying unanswered cards.
  * **Timed Mode (15s per card):** Shows a visual warning in the final 5 seconds, auto-submits an incorrect answer on timeout, remains accurate across browser tab switches, prevents duplicate submissions on rapid clicks, and resets the current card's timer on page reload.
  * **Session Summary:** Displays correct/wrong counts, accuracy percentage, session duration, number of cards that changed boxes, and (in timed mode) number of timed-out cards.

### E. Search, Filter & JSON Import/Export
* Real-time search across questions and answers (case-insensitive for English) combined with review status filters (All, Due, Not Due).
* Export decks and flashcards to JSON and import them back.
* **Done when:**
  * Search and filter work together without mutating or losing the underlying card list.
  * Invalid JSON files are rejected without altering existing data.

### F. Persistence & UI/UX
* Automatic persistence of decks, cards, review states, unfinished sessions, and settings in `localStorage`.
* **Done when:**
  * The app handles empty or corrupted `localStorage` data gracefully without crashing.
  * The UI is responsive, uses CSS variables with a consistent palette/spacing scale, handles empty/error states clearly, and respects `prefers-reduced-motion`.

---

## 4. Out of Scope
* Backend servers, remote databases, or cloud sync.
* User authentication or accounts.

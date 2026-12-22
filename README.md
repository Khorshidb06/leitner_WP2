# Leitner Box

A simple and practical app for learning and reviewing lessons, vocabulary, and exam notes using the **Leitner Box** method. Everything is stored directly inside your browser—no account is required, and you don't need an internet connection once the app is open.

## What Can This App Do?

* **Organize Lessons into Decks:** Create a deck for each subject or chapter (like "English Vocabulary", "Biology Chapter 3", or "History") and keep all related cards in one place.

* **Create Regular and Cloze Cards:**
  * For a **regular card**, just write the question and the answer.
  * For a **cloze (fill-in-the-blank) card**, wrap the key part of the sentence in `[[ ]]` (e.g., `The capital of Iran is [[Tehran]].`). The app automatically creates a separate card for each blank.

* **Automatic Review Scheduling (5-Box Leitner System):**
  * Every new card starts in **Box 1**.
  * If you mark a card as **"Knew it"**, it moves up to the next box and will appear again later.
  * If you mark it as **"Didn't know"**, it goes back to **Box 1** so you can practice it sooner.
  * Review intervals for Boxes 1 through 5 are **1, 2, 4, 8, and 16 days**.

* **Normal and Timed Study Modes (15 Seconds):**
  * In **normal mode**, you can review at your own pace. If you click the wrong button by mistake, use **Undo** and **Redo** (or `Ctrl+Z` / `Ctrl+Y`) to fix your choice.
  * In **timed mode**, you have 15 seconds per card, with a red warning during the last 5 seconds to help you prepare for exam pressure.

* **Pick Up Where You Left Off:** If you close or refresh the page in the middle of a study session, your progress is saved so you can continue right where you stopped.

* **Fast Search and Filtering:** On the **All Cards** page, you can search across all questions and answers or filter cards by deck, box number, and due status.

* **Written Test Mode:** A separate practice mode where you type the answer and receive a summary report at the end. This test does not affect your Leitner boxes or review schedule.

* **Backup and Transfer:** Export all your decks and cards as a `JSON` file anytime and import them back on another browser or computer.

## How to Use the App

1. **Create a Deck:** Go to the **Decks** page, enter the name of your subject, and add it.
2. **Add Cards:** Open the deck and add regular flashcards or cloze cards (`[[...]]`).
3. **Start Studying:** Go to the **Study Session** page, select a deck, and click Start. Read the question, recall the answer, reveal it, and choose **"Knew it"** or **"Didn't know"**.
4. **Test Yourself by Typing:** Before an exam, open **Written Test** from the menu to take a quick quiz.
5. **Back Up Your Data:** On the **Settings** page, you can export a backup file, import a previous one, or turn on **minute-based test mode** to try out the scheduling quickly.

## How to Run the App

To run the app on your computer, make sure **Node.js** is installed. Then open a terminal in the project folder and run:

1. Install dependencies:
   ```bash
   npm install
   ```

2. Start the app:
   ```bash
   npm run dev
   ```

After running the second command, open the URL shown in the terminal (usually `http://localhost:5173`) in your browser.

To build the final production version, run `npm run build`, and to preview it locally, run `npm run preview`.

## Technologies Used

This project is built to be simple, lightweight, and completely client-side:

* **React** and **TypeScript** for building the user interface and managing data safely
* **Vite** for fast development and production builds
* **`react-router-dom`** (`HashRouter`) for navigating between pages
* **Plain CSS** for a clean, responsive layout on mobile and desktop (no extra UI libraries)
* **Browser `localStorage`** for automatic local data persistence with no server needed
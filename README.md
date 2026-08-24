# To-Do

A simple, mobile-first to-do app. No build step, no account — your tasks are stored locally in your browser.

## Features

- **Today** — your task list with a checkbox to mark tasks done (soft color + strikethrough when complete) and a **+** button to add new tasks.
- **Statistics** — total tasks, completed count, day streak, an overall completion ring, and a 7-day bar chart.

## Usage

It's plain HTML/CSS/JS — just open `index.html` in any browser, or host the folder on any static host.

### On your phone

Open the hosted URL on your phone, then use your browser's **Add to Home Screen** to launch it full-screen like a native app.

## Files

| File | Purpose |
|------|---------|
| `index.html` | App structure (2 views + bottom tab bar) |
| `styles.css` | Mobile-first styling |
| `app.js` | App logic (tasks, statistics) |

## Data & storage

All data is kept in your browser's `localStorage` on the device you use.

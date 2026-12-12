# 🐾 Mochi's Kawaii AI Planner (`mochi-sync`)

A cozy, bilingual (**EN / ES**) all-in-one daily work desk built for **Netlify Unwrapped (Week 2 — Work Tools)**, powered by **Netlify Database (PostgreSQL)** and **Netlify AI Gateway**.

> **Zero signup wall:** Works instantly in Free Local Mode on your device (`localStorage`), with optional 2-field cross-device sync (**`mochi-sync`**: unique Personal ID + SHA-256 Secret PIN) backed by **Netlify Database**.

---

## ✨ What Makes Mochi Different

- **📅 Smart Monthly Calendar & Daily Workspace**
  - Clear visual orientation in time: highlights **TODAY**, softly dims past days, includes a 1-click **📍 Today** jump button, and reacts playfully to global holidays (**New Year's Day**, **Valentine's Day 💖**, **Halloween**, and **Christmas Dec 25**).
  - **Proactive AI Magic Input:** Write your day naturally (e.g. *"10am urgent client pitch, biology report due on the 30th"*). Mochi creates timed tasks with semantic **Smart Stickers** and **automatically cross-schedules future dates** onto your calendar.
  - **Full Inline Task CRUD:** Create, edit text/time inline (`✏️`), toggle completion, focus in Pomodoro (`🍅`), export 1-click to Google Calendar (`📅`), or delete.
  - **Draggable Smart Stickers + Instagram-Style Trash (`🗑️`):** Place stickers anywhere on the page with persistent `(x, y)` coordinates, drag to the floating bottom trash zone (or hover `×`) to remove.
  - **Daily Cozy Habits:** Animated **2L Water Glasses** (8/8 celebration dance) + **Smart Meal Tracker** with editable daily meal hours, local-time nudges, and localized micro-confetti.
- **🔔 Mochi Smart Alerts ("Notificación Michi") & Deliverable Starter Kit**
  - Monitors Today globally across all views with device-local countdowns, soft meow chimes every 5 min (or silent visual mode), and native browser notifications.
  - Detects reports/deliverables and generates an **AI Starter Kit** (3 action steps, suggested references, and starter outline) appendable to your notes in 1 click.
- **🍅 Eye-Tracking Focus Pomodoro**
  - Circular timer where Mochi's eyes track the progress dot, digital clock controls, background ticking across views with a live header pill, confetti completion celebration, and 1-click task focus from your agenda.
- **📐 Practical Work Calculators**
  - 4 real-world templates (**Costs & Quote**, **Boxes mm ↔ cm**, **Print & Sheets**, **Hours & Rate**) with 1-click saving directly into Today's planner notes.
- **🎵 Synthesized Web Audio & Vibe Visualizer**
  - Zero external MP3s: procedural Rhodes Lo-Fi music + Cookie Crunch / Meow SFX in Web Audio API, plus a sound-reactive canvas visualizer (Built-in Lo-Fi + Desktop Browser Tab audio with a compact floating mini-player).

---

## 🏗️ Technical Architecture (Netlify Primitives)

| Layer | Implementation |
| --- | --- |
| **Frontend** | React 18 + TypeScript + Tailwind CSS (Light / Midnight Dark) + Framer Motion + Vite |
| **Database** | **Netlify Database (PostgreSQL)** via `@netlify/database` (`getDatabase()` + `db.sql`), auto-applied SQL migration in `netlify/database/migrations/20261211000000_init.sql` |
| **AI Backend** | **Netlify AI Gateway** via `@google/genai` (`new GoogleGenAI({})` + `gemini-flash-lite-latest`) in `netlify/functions/ai-cat-brain.ts` |
| **Functions v2 & Rate Limits** | `/api/planner-db` (`60 req / 60s`) & `/api/ai-cat-brain` (`10 req / 60s`) using native `config.rateLimit` |
| **Security & Privacy** | Zero frontend API keys or `VITE_` secrets; SHA-256 PIN hashing (`x-mochi-pin` auth on GET/POST); local-first privacy & in-app Privacy & Terms modal |

---

## 🛡️ Privacy & Independence

- Independent project built for Netlify Unwrapped (not affiliated with or operated by Netlify, Inc.).
- No server storage unless you explicitly opt into **`mochi-sync`**.
- User data is never sold or used to train custom AI models; Vibe Mode audio stays 100% local in the browser.
- All SVG artwork, stickers, and Web Audio sounds are 100% original.

---

## 🚀 Local Development

```bash
npm install
npm run dev          # Frontend dev server (local storage mode)
npx netlify dev      # Full stack with Netlify Functions + Local Postgres + AI Gateway
```

# 🐾 Mochi's Kawaii AI Planner

A cozy, bilingual (**EN / ES**) daily work planner and productivity workspace featuring **Mochi**, an animated orange cat companion, **Smart Stickers**, **Proactive Smart Alerts**, **Eye-Tracking Focus Pomodoro**, **Work Calculators**, and a **Sound-Reactive Vibe Visualizer**.

Built for **Netlify Unwrapped (Week 2 — Work Tools)** using **Netlify Database (PostgreSQL)** and **Netlify AI Gateway** with code-based rate limiting.

## ✨ Key Features

- **📅 Annual / Monthly Calendar & Daily Workspace**
  - Holiday detection with playful Mochi reactions (try **Dec 25 Christmas**!).
  - **AI Magic Input**: Type your day naturally (e.g. *"10am urgent client pitch, 3pm dentist, chill organize inbox"*) and Mochi converts it into structured tasks with times and Smart Stickers.
  - **Draggable Smart Stickers** with persistent `(x, y)` coordinates, Focus Mode filtering, Google Calendar 1-click links, debounced work notes, and animated **2L Water Glasses** that dance at 8/8!
- **🔔 Mochi Smart Alerts ("Notificación Michi")**
  - Dual-channel alerts (in-app badge + soft meow chime + native browser notifications) with 5-minute reminders, individual dismiss, and mute controls.
  - Automatically detects deliverables/reports and offers an **AI Deliverable Starter Kit** (steps, sources, and quick outline you can append to your daily notes in 1 click).
- **🍅 Eye-Tracking Focus Pomodoro**
  - Circular timer with Mochi tracking the progress dot with his eyes, interactive digital clock, background ticking across views with a live header pill, confetti celebration, and instant Break / New Pomodoro actions.
- **📐 Work Calculators**
  - 4 practical templates (**Costs & Quote**, **Boxes mm ↔ cm**, **Print & Sheets**, **Hours & Rate**) with 1-click saving directly into today's planner notes.
- **🎵 Cozy Lo-Fi & Vibe Visualizer**
  - Synthesized Web Audio Rhodes Lo-Fi music + Cookie Crunch SFX + sound-reactive canvas visualizer (Built-in Lo-Fi + Desktop Browser Tab audio with a YouTube-style floating mini-player).
- **☁️ Free Local Mode + Cloud Sync (Netlify Database)**
  - Instant zero-friction use locally on one device, OR claim a **unique Personal ID + Secret PIN** (SHA-256 hashed in PostgreSQL) to sync across all devices.
  - **Interactive Demo Profile:** `ID: mochi-demo` / `PIN: 1234` (1-click button inside **Cloud Sync ☁️**).

## 🛡️ Security & Credit Protection
- Zero API keys or `VITE_` secrets exposed in frontend code.
- Serverless AI endpoint (`netlify/functions/ai-cat-brain.ts`) uses **Netlify AI Gateway** with `gemini-flash-lite-latest`, strict token limits, client-side caching, and Netlify's native `config.rateLimit` (`10 requests / 60s` per IP).
- Debounced diary persistence (`1.2s`) to minimize database compute.

## 🚀 Local Development

```bash
npm install
npm run dev          # Frontend only (local fallback)
npx netlify dev      # Full stack with Netlify Functions + Database + AI Gateway
```

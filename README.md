# The Learning Labs — Pixel Town

A cozy, functional pixel-art science learning web app for Physics, Chemistry, and Biology—zero build step, zero npm bloat, pure Node.js backend + handcrafted pixel canvas frontend.

## Features
- **Pixel Town & Accounts (`#gate`, `#town`):** Real email/password sign-up & sign-in (salted `scrypt` + `HttpOnly` session cookies), guest mode, and full character customization saved to your profile. Walk with `A`/`D`, jump with `W`/`Space`, click buildings or press `E` at doors.
- **The Classroom + Quizroom (`#classroom`, `#lesson`):** Search any science topic at Middle School, High School, or AP / Honors level. Generates an AI explanation sheet + 3 starter exam-style questions (cached server-side so repeated topics cost $0), plus an **8-question Practice Pack** unlocked once you finish reading. Scores save to your desk and grow your study garden.
- **The Lab (`#lab`):** 10 interactive PhET chemistry/science simulations embedded directly in the cabinet, paired with persistent checkable experiment steps.
- **The Library (`#library`):** Curated OpenStax textbooks, Project Gutenberg classics, and built-in readable short science articles—plus live open-access web search across Project Gutenberg (Gutendex), Open Library, and Wikipedia with an in-app article reader.
- **The Campfire (`#campfire`):** Synced Pomodoro/custom timer, Among Us-style multiplayer study group lobbies (public or private with 6-char invite codes, live SSE updates, real member pixel avatars around the fire), real **Study Garden** heatmap, and real **Friends** (add by friend code `TLL-XXXX` or display name).
- **Your House (`#profile`):** Edit display name, title, level, namecard theme, pixel wardrobe, copy your friend code, and track real weekly study time, streaks, and quiz count.

## Quick Start (Local)

1. *(Optional — unlocks live AI lesson & practice pack generation)* Copy `.env.example` to `.env` and paste **one** API key:
   - `DEEPSEEK_API_KEY` (`deepseek-chat`, same low-cost provider as MathTutor)
   - or `ANTHROPIC_API_KEY` (Claude Haiku 5.5 — `claude-haiku-5-5`)
2. Start the server:
   ```bash
   npm start
   ```
3. Open `http://localhost:3000`.

*(Works out of the box even without an API key using built-in science lessons and smart fallback packs.)*

## Deploying

- **Render (Recommended for persistent realtime Campfire lobbies & SQLite/JSON storage):**
  Connect the GitHub repo via **New → Blueprint** (`render.yaml` auto-configures a Node Web Service). Add `DEEPSEEK_API_KEY` (or `OPENAI_API_KEY` / `GEMINI_API_KEY`) in Environment Variables.
- **Vercel:**
  `vercel.json` serves `public/` and routes `/api/*` to `api/[...path].js`. Add your AI key in Vercel Project Settings → Environment Variables.

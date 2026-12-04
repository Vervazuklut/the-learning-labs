# The Learning Labs — 3D Chemistry Campus

An interactive 3D Chemistry campus paired with full-screen study rooms: structured 4-step lessons, embedded PhET virtual labs, a chemistry search index, community flashcards & mini-quizzes, and Pomodoro study rooms synced to a floating 3D skyboard.

Zero build step, zero backend dependencies—pure static HTML/CSS/JS + Three.js (`vendor/three.min.js`).

## Deploy to Vercel (recommended)

1. Push this folder to a GitHub repository.
2. Go to [vercel.com/new](https://vercel.com/new) and import the repo.
3. Leave **Framework Preset** as `Other`, **Build Command** empty, and **Output Directory** as `.` (preconfigured in `vercel.json`), then click **Deploy**.

Or deploy straight from your terminal without GitHub:

```bash
npx vercel --prod
```

## Deploy to Render

1. Push this folder to a GitHub repository.
2. On [dashboard.render.com](https://dashboard.render.com):
   - **Option A (Blueprint):** Click **New → Blueprint**, select the repo—`render.yaml` auto-configures everything.
   - **Option B (Static Site):** Click **New → Static Site**, select the repo, leave **Build Command** empty, set **Publish Directory** to `.`, and click **Create Static Site**.

## Run locally

```bash
npm run dev
```

Then open `http://localhost:8080`.

## Routes

- `/` — 3D Chemistry Campus with full-screen room entry (`index.html`)
- `/rooms` or `/prototypes/labs/` — Standalone 2D study rooms (Learn, Search, Virtual Lab, Quiz & Flashcards, Study Rooms)

## Controls

- `WASD` / Arrow keys to move · `Shift` to run · `Space` to hop · Drag to rotate camera
- `1`–`4` for emotes (Wave, Cheer, Dance, Spark) · `Enter` for ephemeral campus chat bubbles
- Click **Pip** (on campus or perched inside any room) to make him fly
- Press `E` at a building door (or click any building / floating Skyboard) to enter · `Esc` to step back outside

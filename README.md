# 🍔 Meme Machine 3000

A Bikini-Bottom arcade cabinet that runs **your own neural network** in the browser.

Participants train a facial-expression classifier on photos of their own face in a
Google Colab notebook, export it to TensorFlow.js, then drag the model straight into
this web app. The game shows you a meme, your webcam watches your face, and a Kelp Cola
meter fills as the model's confidence in the target expression climbs. Hit 90% and the
lid pops off. Five expressions, three game modes, and a live Supabase leaderboard the
whole room can watch update in real time.

It's a two-phase workshop: **Phase 1** is the notebook (train + export), **Phase 2** is
this website (play).

---

## Tech stack

| Layer | Choice |
| --- | --- |
| Framework | React 18 + Vite 5 |
| ML runtime | `@tensorflow/tfjs` 4.22 (WebGL backend) |
| State | Zustand 5 |
| Animation | Motion (Framer) 11 + GSAP 3 |
| Webcam | `react-webcam` 7 |
| Styling | Tailwind CSS 4 (via `@tailwindcss/postcss`) |
| Audio | Howler 2 |
| Effects | `canvas-confetti` |
| Backend | Supabase (Postgres + Realtime) |

The app degrades gracefully: **no Supabase** → leaderboard falls back to `localStorage`.
**No model** → "preview mode" simulates confidence so you can walk the whole flow.
**No sound files** → every sound is a silent no-op.

---

## Folder structure

```
mememachine/
├── src/
│   ├── main.jsx                  React entry
│   ├── App.jsx                   screen router + transitions
│   ├── store.js                  Zustand store (flow, selections, model, live confidence)
│   ├── index.css                 theme tokens, ocean/bubble/CRT CSS
│   ├── screens/
│   │   ├── Landing.jsx           arcade cabinet + START
│   │   ├── PackSelect.jsx        monkey / spongebob / wildcard
│   │   ├── Churner.jsx           model upload + GSAP "churning" machine
│   │   ├── ModeSelect.jsx        speedrun / accuracy / freeplay + name entry
│   │   ├── Game.jsx              the round screen (webcam | meter | slot)
│   │   ├── ScoreScreen.jsx       Krusty Krab receipt + submit
│   │   └── Leaderboard.jsx       Hall of Memes (realtime)
│   ├── components/
│   │   ├── OceanScene.jsx        gradient + caustics + fish + jellies + sand
│   │   ├── BubbleBackground.jsx  CSS-animated bubble field
│   │   ├── KelpColaMeter.jsx     the confidence cup
│   │   ├── SlotMachine.jsx       reel + pull lever + ConfidenceBar
│   │   ├── WebcamPanel.jsx       camera window
│   │   ├── TopBar.jsx            mode badge, progress dots, timer
│   │   └── Panel.jsx             rusted metal panel w/ bolts
│   ├── hooks/
│   │   ├── useGameLoop.js        round lifecycle + 100ms prediction loop
│   │   ├── useModel.js           file upload → tf model + warm-up
│   │   └── useWebcam.js          camera opt-in state
│   └── lib/
│       ├── tf.js                 model loading + predict() + warmupModel()
│       ├── supabase.js           submitScore / fetchScores / subscribeScores
│       ├── memes.js              meme image probing + emoji fallback
│       └── sounds.js             Howler wrappers (safe when files missing)
├── public/
│   ├── packs/{monkey,spongebob,wildcard}/   meme images
│   └── sounds/                              .mp3 sound effects
└── mood_to_meme_phase1_v3 (1).ipynb         the Colab notebook
```

---

## Run locally

```bash
npm install
npm run dev          # http://localhost:5173
```

Production build (**always test perf against this, not the dev server**):

```bash
npm run build
npm run preview      # http://localhost:4173
```

You do not need Supabase or a trained model to start it — use the
**👁 PREVIEW GAME (NO MODEL)** link on the landing screen to walk the whole flow.

---

## Supabase setup

Create a project at [supabase.com](https://supabase.com), then in the **SQL Editor**:

```sql
-- 1. the table
create table if not exists public.scores (
  id            uuid primary key default gen_random_uuid(),
  player_name   text    not null,
  total_score   integer not null,
  game_mode     text    not null,
  time_seconds  integer,
  pack          text,
  created_at    timestamp default now()
);

-- 2. row level security: anyone may read the board and post a score
alter table public.scores enable row level security;

create policy "anyone can read scores"
  on public.scores for select to anon using (true);

create policy "anyone can insert scores"
  on public.scores for insert to anon with check (true);

-- 3. REQUIRED for the live leaderboard
alter publication supabase_realtime add table public.scores;
```

> ⚠️ **Step 3 is easy to miss and fails silently.** Without it, inserts still succeed
> and the board still loads on refresh — but new scores never appear live. The channel
> reports `SUBSCRIBED` either way, so there is no error to see. If the leaderboard
> doesn't update by itself, this is almost always why.

Then grab **Settings → API** → *Project URL* and the *anon public* key.

---

## Environment variables

Create `.env` in the project root:

```ini
VITE_SUPABASE_URL=https://YOUR-PROJECT.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-public-key
```

- Both **must** carry the `VITE_` prefix — Vite only exposes prefixed vars to the client.
- **Vite reads `.env` only at startup.** After editing it, stop and restart the dev server.
- Leave them blank to use the built-in `localStorage` leaderboard instead.
- `.env` is gitignored. Commit a `.env.example` with empty values if you want a template.
- The anon key is designed to be public, but it is only safe alongside the RLS policies
  above — don't skip them.

---

## How participants use it

**Phase 1 — Colab** (`mood_to_meme_phase1_v3 (1).ipynb`)

1. Capture **30–40 webcam photos per expression** for all 5:
   `shocked`, `unimpressed`, `excited`, `angry`, `neutral`.
   *Never reorder that list* — the index order is the model's entire worldview.
2. Photos load at **96×96**, split 80/20, with augmentation.
3. Build the head on a frozen **MobileNetV2** backbone (participants pick dropout,
   hidden units, activation, optimizer).
4. Train with early stopping; read the accuracy curves and confusion matrix.
5. **Step 9** exports to TF.js and writes `class_names.json`.
6. **Step 10** downloads `tfjs_model.zip`.

**Phase 2 — this website**

1. Unzip `tfjs_model.zip` → `model.json`, 3 × `group1-shard*.bin`, `class_names.json`.
2. **START** → pick a sticker pack.
3. **Meme Churner**: drag all 5 files in at once (or click to browse). The machine
   grinds for ~5s, then says `MODEL LOADED ✓`.
4. Pick a mode and enter a name:
   - **⚡ Speed Run** — count-up timer, race through all 5.
   - **🎯 Accuracy** — one shot per meme; a 15s timeout locks in your reading.
   - **🐟 Free Play** — no pressure; misses just re-spin a new meme.
5. Enable the Meme-Cam, **pull the lever** to churn a meme, then make that face.
   The Kelp Cola meter tracks the model's live confidence; hold ≥90% for ~0.3s to pass.
   Each pass is +2, for a max of 10.
6. Get your Krusty Krab receipt → **Submit** → watch your name land on the Hall of Memes.

### The model contract

If you swap in a differently-trained model, it must match what `src/lib/tf.js` expects:

- **Format:** `tfjs_graph_model` (the notebook's Step 9). A `layers-model` export also
  works — the loader reads `model.json`'s `format` field and dispatches accordingly.
- **Input:** `[1, 96, 96, 3]` float32, values **0–255**.
  Do **not** normalise — a `Rescaling(1/127.5, offset=-1)` layer is baked into the model.
- **Output:** `[1, 5]` softmax, in `class_names.json` order.

---

## Meme packs

```
public/packs/{pack}/{expression}_{n}.{png|jpg|jpeg|webp}
```

- `{pack}` — `monkey`, `spongebob`, or `wildcard`
- `{expression}` — `shocked`, `unimpressed`, `excited`, `angry`, `neutral`
- `{n}` — `1` to `5`

Example:

```
public/packs/monkey/shocked_1.png
public/packs/monkey/shocked_2.jpg
public/packs/monkey/excited_1.jpeg
```

The app probes which files exist at runtime and caches the result, picking one at random
per round. **Any missing slot falls back to a big emoji**, so a half-filled pack is fine.

Sound effects follow the same drop-in pattern — see `public/sounds/README.md` for the
exact filenames.

---

## Deploy to Vercel

1. Push to GitHub, then **Add New → Project** in Vercel and import the repo.
2. Vercel auto-detects Vite. Confirm:
   - Build command: `npm run build`
   - Output directory: `dist`
3. **Settings → Environment Variables** — add `VITE_SUPABASE_URL` and
   `VITE_SUPABASE_ANON_KEY`.
4. **Redeploy after adding them.** Vite inlines env vars at build time, so a build that
   ran before you added them will ship without them.
5. Camera access requires a secure context — Vercel serves HTTPS, and `localhost` counts
   as secure for local testing.

---

## Known issues & pre-workshop checklist (before July 23)

- [ ] **Enable realtime** — run `alter publication supabase_realtime add table
      public.scores;`. As of the last check this was **not** enabled: inserts and reads
      worked, but no realtime event was ever delivered, so the leaderboard would not have
      live-updated during the session.
- [ ] **Delete the `__RT_TEST__` row** left in `scores` by the realtime verification
      (Table Editor → `scores` → delete). The anon key can't delete rows.
- [ ] **Clear the board before doors open** — `truncate public.scores;` in the SQL editor.
- [ ] **`public/sounds/` is empty**, so the game is currently **silent**. Every Howl is a
      safe no-op until real `.mp3`s are dropped in.
- [ ] **Only the `monkey` pack has images** (5 files). `spongebob` and `wildcard` are
      empty and will render emoji-only. That's a supported fallback, not a bug.
- [ ] **Repo clutter** worth removing: `tfjs_model 4/`, `demo.html`,
      `claude design screenshits/`, and the duplicate `stickers/stickers/` nesting.
- [ ] **Bundle is ~2.5 MB** (488 kB gzipped), almost entirely TensorFlow.js. Fine over
      good wifi; if the venue's network is weak, consider warning participants or
      pre-loading the page before the session starts.
- [ ] **Dev-mode only:** React StrictMode double-invokes effects, so locally you may see
      two camera prompts and two realtime subscriptions. This does not happen in the
      production build.
- [ ] **Backgrounded tabs stall the game.** Chrome throttles timers and pauses
      `requestAnimationFrame` in hidden tabs, which freezes both the prediction loop and
      the screen transitions. Keep the game tab in the foreground — worth telling
      participants who alt-tab back to Colab mid-round.

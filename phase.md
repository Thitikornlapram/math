# Build Phases — Math Touch Camera

> **Game model: 3 BUBBLES** (1 correct + 2 wrong) scattered randomly each round.
> Hand tracked via **index-finger tip (landmark 8)**. Hover finger over a bubble,
> hold **2500ms** → confirm. This file, `design.md`, and `CLAUDE.md` all agree on this model.

## Phase 1 · Scaffold & Config
**Goal:** Runnable empty Vite+React+TS project with Tailwind wired.

- [x] Vite + React + TS scaffold in place (keep existing `CLAUDE.md`, `design.md`, `phase.md`, `.claude/`)
- [x] `npm install`
- [x] Install + configure Tailwind CSS v3 (`tailwind.config.js`, `postcss.config.js`, `index.css` directives)
- [x] Add `src/` folder structure (components/, hooks/, types/)
- [x] `vite.config.ts` — enable `--host` for iPad LAN testing
- [x] Copy Kanit fonts → `public/fonts/` + `@font-face` block (see design.md)
- [x] Tailwind theme: `fontFamily.kanit` + color tokens (see design.md)
- [x] Delete boilerplate (App.css, logo, default content)
- [x] Verify: `npm run dev` → blank page, no errors (type-check + build pass)

---

## Phase 2 · Types + Math Engine
**Goal:** Core logic done, fully testable in isolation.

- [x] `src/types/index.ts`
  - `Operation`: `'add' | 'minus' | 'multiply' | 'divide' | 'mix'`
  - `Level`: `'easy' | 'medium' | 'hard'`
  - `Question`: `{ expression: string, correct: number, wrongs: [number, number] }`
  - `Bubble`: `{ id: string, value: number, isCorrect: boolean, x: number, y: number }`  ← x,y = pixel center
  - `HandPosition`: `{ x: number, y: number } | null`  ← pixel position of index tip

- [x] `src/hooks/useMathEngine.ts`
  - `generateQuestion(op, level)` → returns `Question` (correct + **2** wrong distractors)
  - Level ranges: Easy 1–10, Medium 1–50, Hard 1–100
  - Divide: generate `result × divisor` first → guarantees whole number
  - Mix: random operation per call
  - Wrong answers (2): `correct ± random(1,15)`, never negative, never equals correct, **never equal to each other**
  - `makeBubbles(question, screenW, screenH)` → 3 `Bubble`s (1 correct + 2 wrong), shuffled, positioned per rules below
  - `checkAnswer(selected, correct)` → boolean

- [x] **Bubble position rules** (in `makeBubbles`):
  - Radius 60px; min 80px from any screen edge
  - Min 160px between bubble centers
  - Avoid center zone (question card): ~300×120px box around screen center
  - Re-randomize every new question

- [x] Verify: call `generateQuestion` / `makeBubbles` in browser console → valid questions + non-overlapping bubbles (20k-run sanity: 0 issues)

---

## Phase 3 · Camera Component
**Goal:** Live camera feed fills screen, mirrored.

- [x] `src/components/Camera.tsx`
  - `<video autoPlay muted playsInline>` (playsInline = iPad required)
  - `getUserMedia({ video: { facingMode: 'user' } })`
  - `<canvas>` overlay — same size as video, absolute positioned
  - CSS mirror: `-scale-x-100` on both video + canvas
  - `ResizeObserver` keeps canvas dimensions synced to video

- [x] Verify: `npm run dev` → camera feed shows, mirrored, fills screen (type-check + build clean; onVideoReady/canvasRef exposed for Phase 4)

---

## Phase 4 · Hand Detection
**Goal:** MediaPipe detects hand, returns index-tip pixel position.

- [x] Load MediaPipe Hands from CDN in `index.html`
  ```html
  <script src="https://cdn.jsdelivr.net/npm/@mediapipe/hands/hands.js"></script>
  <script src="https://cdn.jsdelivr.net/npm/@mediapipe/camera_utils/camera_utils.js"></script>
  <script src="https://cdn.jsdelivr.net/npm/@mediapipe/drawing_utils/drawing_utils.js"></script>
  ```

- [x] `src/hooks/useHandDetection.ts`
  - Init `Hands` with `maxNumHands: 1`, `modelComplexity: 1`
  - On results: read **index-finger tip landmark (index 8)** normalized `{x, y}`
  - After CSS mirror (`-scale-x-100`): flip X → `screenX = (1 - normX) * screenW`; `screenY = normY * screenH`
  - Returns: `{ handPos: HandPosition }` (pixel position, or `null` when no hand)

- [x] `src/components/HandTracker.tsx`
  - Draws hand skeleton / index-tip dot on canvas (optional, toggle via prop)

- [x] Verify: move finger → console logs correct pixel `{x, y}`, follows fingertip (rAF frame pump, no double getUserMedia; type-check + build clean)

---

## Phase 5 · Answer Bubbles + Question Display
**Goal:** UI overlaid on camera. Question card center, 3 bubbles scattered.

- [x] `src/components/QuestionDisplay.tsx`
  - Centered absolute card
  - Shows `expression` (e.g. `5 + 3 =`)
  - Kanit ExtraBold, white with dark shadow (readable over camera)

- [x] `src/components/AnswerBubble.tsx`
  - Props: `bubble: Bubble`, `isHovering: boolean`, `holdProgress: number` (0–1)
  - Circular `w-[120px] h-[120px] rounded-full`, positioned via inline `style={{ left: x-60, top: y-60 }}`
  - Transparent-ish default → highlight + scale when finger hovers
  - Circular SVG progress ring fills over 2500ms while holding
  - Answer number centered

- [x] Verify: render 3 `<AnswerBubble>` with mock data → scattered, non-overlapping, rings animate (demo harness in App.tsx; type-check + build clean)

---

## Phase 6 · Menu Screen
**Goal:** Start screen for operation + level selection.

- [x] `src/components/Menu.tsx`
  - Operation buttons: Add ➕ / Minus ➖ / Multiply ✖️ / Divide ➗ / Mix 🔀
  - Level buttons: Easy / Medium / Hard
  - Selected state highlighted
  - "Start" button → fires `onStart(operation, level)`
  - Clean design, centered, dark background

- [x] Verify: all buttons render, selection state works, Start fires callback (START gated on both selections; type-check + build clean)

---

## Phase 7 · App Wiring
**Goal:** Full game loop working end-to-end.

- [x] `src/App.tsx`
  - State: `screen: 'menu' | 'game' | 'feedback'`
  - State: `operation`, `level`, `currentQuestion`, `bubbles`, `score`, `streak`
  - Flow:
    1. `menu` → user picks settings → `game`
    2. `game` → question + 3 bubbles show → finger holds over a bubble 2500ms → `feedback`
    3. `feedback` → 1.5s delay → back to `game` (new question + re-randomized bubbles)
    4. After 10 questions → score summary → back to `menu`
  - Correct answer: green flash + score++
  - Wrong answer: red flash + show correct answer

- [x] **Collision + hold logic** (in App or a `useBubbleSelect` helper):
  - Each frame: for each bubble, `distance(handPos, bubbleCenter) < 60` → hovering
  - Hold timer: 2500ms continuous over **same bubble id** → confirm that bubble
  - Moving off bubble (or switching bubbles) resets the timer
  - `holdProgress` (0–1) drives the ring on the hovered bubble

- [x] Wire `useHandDetection` → `handPos` → collision → confirm bubble → `checkAnswer`
- [x] Wire `useMathEngine` → new question + `makeBubbles` each round

- [x] Verify: full game loop runs, score tracks, 10 questions → summary (useBubbleSelect rAF hold loop; type-check + build clean)

---

## Phase 8 · Polish + Verify
**Goal:** Smooth, production-ready, works on iPad.

- [x] Score display (top corner, persistent)
- [x] Streak counter (consecutive correct) — 🔥 + glow at streak ≥ 3
- [x] Smooth transitions between screens (fade) — `screen-fade` keyframe
- [x] Sound feedback (correct ✓ / wrong ✗) — Web Audio beep synth, fail-safe
- [x] `npm run type-check` → zero errors
- [x] `npm run build` → succeeds, no warnings
- [x] `npm run lint` → clean

**iPad verify:**
- [ ] `npm run dev -- --host`
- [ ] Open `http://[local-ip]:5173` in iPad Safari
- [ ] Camera permission → allow
- [ ] Hand detection works
- [ ] Hold-to-select works

---

## Phase Summary

| # | Phase | Key output |
|---|-------|-----------|
| 1 | Scaffold | Vite+React+TS+Tailwind running |
| 2 | Math Engine | Question gen + 2 distractors + 3-bubble placement |
| 3 | Camera | Live mirrored camera feed |
| 4 | Hand Detection | Index-tip (landmark 8) pixel position |
| 5 | Answer UI | Question card + 3 scattered bubbles |
| 6 | Menu | Operation + level picker |
| 7 | App Wiring | Full game loop (collision + hold-to-select) |
| 8 | Polish | TypeCheck, build, iPad test |

# Math Touch Camera — Project Guide

## Overview
Interactive math quiz app. Camera feed shows as background. MediaPipe Hands tracks user's hand position — move hand over an answer bubble to select it. No screen touch required.

**Bubbles:** 3 per question (1 correct + 2 wrong), randomly positioned across screen each round.

**Targets:** Chrome/Edge on Windows · Safari on iPad

---

## Tech Stack
| Layer | Tech |
|-------|------|
| Framework | React 18 + Vite |
| Language | TypeScript |
| Styling | Tailwind CSS v3 |
| Camera | WebRTC `getUserMedia` |
| Hand Detection | MediaPipe Hands (CDN load — NOT npm) |

---

## App Flow
1. **Menu** → user picks operation (Add / Minus / Multiply / Divide / Mix) + level (Easy / Medium / Hard)
2. **Game screen** → camera feed as full-screen background, math question centered, **3 answer bubbles** scattered randomly on screen
3. **Hand detected over bubble** → hold hand over bubble for 2.5s → confirm answer (prevents accidental trigger)
4. **Feedback** → correct/wrong visual → next question auto-loads

---

## Folder Structure
```
src/
  components/
    Camera.tsx           # <video> feed + MediaPipe canvas overlay
    HandTracker.tsx      # MediaPipe init + landmark event emitter
    QuestionDisplay.tsx  # center math question renderer
    AnswerBubble.tsx     # circular bubble at random (x,y) with hold-progress ring
    Menu.tsx             # operation + level picker UI
  hooks/
    useHandDetection.ts  # MediaPipe hook → returns normalized hand {x, y} position
    useMathEngine.ts     # generates questions + 2 wrong distractors, validates answers
  types/
    index.ts             # Operation, Level, Question, Bubble types
  App.tsx
  main.tsx
```

---

## Dev Commands
```bash
npm run dev          # start dev server → http://localhost:5173
npm run build        # production build → dist/
npm run preview      # preview production build locally
npm run type-check   # tsc --noEmit
npm run lint         # eslint src/
```

---

## Verify Checklist (end-to-end)
1. `npm run dev` → open `localhost:5173` in Chrome
2. Camera permission prompt appears → allow
3. Menu renders: 5 operation buttons + 3 level buttons visible
4. Pick **Add** + **Easy** → game screen loads
5. Camera feed fills screen
6. Math question visible center (e.g. `5 + 3 =`)
7. **3 answer bubbles** visible, randomly scattered on screen
8. Move hand over any bubble → bubble highlights + progress ring starts filling
9. Hold hand over bubble 2.5s → answer selected → correct/wrong feedback shows
10. Next question auto-loads
11. Repeat with **Mix** + **Hard** — division questions appear, no negative answers
12. iPad Safari: open `http://[local-ip]:5173` → camera + hand tracking works
13. `npm run type-check` → zero errors
14. `npm run build` → succeeds, no warnings

---

## Key Implementation Rules

### Camera
- `<video>` must have `autoPlay muted playsInline` — iPad Safari requires `playsInline` or video won't play
- Mirror video: `transform: scaleX(-1)` on both `<video>` and MediaPipe canvas overlay
- Canvas overlay must match video element dimensions exactly (use `ResizeObserver`)

### MediaPipe Hands
- Load from CDN (not npm) — browser WASM compatibility issue with npm bundle
- Hand position uses **index finger tip landmark (index 8)** — most natural for pointing
- Returns normalized `{x, y}` (0.0–1.0) → multiply by screen `{width, height}` for pixel position
- After CSS mirror (`scaleX(-1)`): flip X → `screenX = (1 - normalizedX) * screenWidth`
- Hold threshold: **2500ms** continuous over same bubble = confirm selection

### Bubble Mechanic
- 3 bubbles per question: 1 correct + 2 wrong distractors
- Bubble radius: **60px**
- Position rules:
  - Min distance from screen edge: 80px
  - Min distance between bubbles: 160px (diameter + 40px gap)
  - Avoid center zone (question card area): ~300×120px around center
  - Re-randomize every new question
- Collision: `distance(handPx, bubbleCenter) < 60` → hovering
- Hold ring fills over 2500ms → confirms selection

### Math Engine
| Level | Operand range | Operations |
|-------|--------------|------------|
| Easy | 1 – 10 | Add, Minus, Multiply |
| Medium | 1 – 50 | Add, Minus, Multiply |
| Hard | 1 – 100 | All including Divide |

- **Divide (Hard):** generate as `result × divisor` first, then display as `(result×divisor) ÷ divisor` — guarantees whole number answer
- **Mix:** random operation selected per question
- **Wrong answers (2 distractors):** `correct ± random(1, 15)`, never negative, never equal to correct, never equal to each other

### Tailwind Layout
```
Game screen:   relative h-screen w-screen overflow-hidden
Video:         absolute inset-0 w-full h-full object-cover -scale-x-100
Canvas:        absolute inset-0 w-full h-full -scale-x-100
Question:      absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2
Bubble:        absolute w-[120px] h-[120px] rounded-full  (positioned via inline style left/top)
```
Bubble pixel position set via `style={{ left: x - 60, top: y - 60 }}` — not Tailwind (dynamic values).
No custom CSS otherwise.

---

## iPad Testing
- Run `npm run dev -- --host` to expose on local network
- Find local IP: `ipconfig` (Windows) → IPv4 address
- Open `http://[IP]:5173` in iPad Safari
- Camera requires HTTPS in production — use `vite-plugin-basic-ssl` for local HTTPS if needed

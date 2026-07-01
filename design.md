# Design Spec — Math Touch Camera

## Font
**Kanit** — local files from `C:\Users\MSI\Documents\Front GG\Kanit\`
Copy to `public/fonts/` at project setup.

| Role | Weight | File |
|------|--------|------|
| Question expression | 800 ExtraBold | Kanit-ExtraBold.ttf |
| Answer numbers | 700 Bold | Kanit-Bold.ttf |
| Operation buttons | 600 SemiBold | Kanit-SemiBold.ttf |
| Level buttons / labels | 500 Medium | Kanit-Medium.ttf |
| Score / streak | 400 Regular | Kanit-Regular.ttf |

```css
/* src/index.css */
@font-face { font-family: 'Kanit'; src: url('/fonts/Kanit-Regular.ttf') format('truetype'); font-weight: 400; }
@font-face { font-family: 'Kanit'; src: url('/fonts/Kanit-Medium.ttf') format('truetype'); font-weight: 500; }
@font-face { font-family: 'Kanit'; src: url('/fonts/Kanit-SemiBold.ttf') format('truetype'); font-weight: 600; }
@font-face { font-family: 'Kanit'; src: url('/fonts/Kanit-Bold.ttf') format('truetype'); font-weight: 700; }
@font-face { font-family: 'Kanit'; src: url('/fonts/Kanit-ExtraBold.ttf') format('truetype'); font-weight: 800; }
```

---

## Color Palette

| Token | Hex | Use |
|-------|-----|-----|
| `bg` | `#0d0d1a` | Menu background |
| `surface` | `#1a1a2e` | Cards, panels |
| `bubble-a` | `#f7b731` | Bubble color slot A (yellow) + hold ring |
| `bubble-b` | `#4bcffa` | Bubble color slot B (cyan) + hold ring |
| `bubble-c` | `#a29bfe` | Bubble color slot C (purple) + hold ring |
| `correct` | `#0be881` | Correct feedback, Easy button |
| `wrong` | `#ff5e57` | Wrong feedback, Hard button |
| `medium` | `#f7b731` | Medium button |
| `op-add` | `#f7b731` | Add button |
| `op-minus` | `#ff5e57` | Minus button |
| `op-multiply` | `#a29bfe` | Multiply button |
| `op-divide` | `#4bcffa` | Divide button |
| `op-mix` | gradient | Mix button (yellow→cyan) |
| `text` | `#ffffff` | All text |
| `overlay` | `rgba(0,0,0,0.30)` | Camera overlay for readability |

---

## Tailwind Config

```js
// tailwind.config.js
theme: {
  extend: {
    fontFamily: {
      kanit: ['Kanit', 'sans-serif'],
    },
    colors: {
      bubble: { a: '#f7b731', b: '#4bcffa', c: '#a29bfe' },
      result: { correct: '#0be881', wrong: '#ff5e57' },
      op: {
        add: '#f7b731',
        minus: '#ff5e57',
        multiply: '#a29bfe',
        divide: '#4bcffa',
      },
    },
  },
}
```

---

## Screens

### Screen 1 — Menu

```
┌─────────────────────────────────┐
│  [bg: #0d0d1a + blur blobs]     │
│                                 │
│       Math Touch                │  ← Kanit-ExtraBold, 4xl, white
│      [colorful tagline]         │  ← Kanit-Medium, sm, muted
│                                 │
│  ── Choose Operation ──         │
│                                 │
│  [➕ Add] [➖ Minus] [✖️ Mul]  │  ← pill buttons, each colored
│  [➗ Div] [🔀 Mix]             │
│                                 │
│  ── Choose Level ──             │
│                                 │
│  [● Easy] [● Medium] [● Hard]  │  ← green / yellow / red
│                                 │
│  ┌─────────────────────────┐   │
│  │         START           │   │  ← gradient pill, Kanit-Bold
│  └─────────────────────────┘   │
└─────────────────────────────────┘
```

**Background blobs:** 3 large radial-gradient circles, blurred (`blur-3xl`), low opacity (0.15–0.25), positioned off-corners in yellow/cyan/purple.

**Operation buttons:**
- Default: `bg-[color]/20 border border-[color]/40 text-white`
- Selected: `bg-[color]/40 border-2 border-[color] scale-105 shadow-[0_0_20px_color]`

**Level buttons:**
- Easy: `bg-correct/20 border-correct`
- Medium: `bg-op-add/20 border-op-add`
- Hard: `bg-result-wrong/20 border-result-wrong`
- Selected: `bg-[color]/40 border-2 scale-105`

**START button:**
- `bg-gradient-to-r from-bubble-a to-bubble-b`
- `font-kanit font-bold text-xl text-white rounded-full py-4 px-12`
- `shadow-[0_0_30px_rgba(247,183,49,0.4)]`
- Disabled (nothing selected): `opacity-40 cursor-not-allowed`

---

### Screen 2 — Game

```
┌─────────────────────────────────┐
│  [CAMERA FEED — full screen]    │
│  [dark overlay rgba 0,0,0,0.3]  │
│                                 │
│  Score: 3    ●●●○○  Streak: 2  │  ← top corners
│                                 │
│      (65)                       │  ← 3 bubbles scattered
│               20+45=            │     randomly each round
│                        (55)     │
│    (110)                        │
│         ● index-tip cursor      │
└─────────────────────────────────┘
```
3 bubbles (1 correct + 2 wrong) placed at random `{x, y}` each round.
Index-finger tip (landmark 8) acts as cursor; hover over a bubble → hold ring fills.

**Camera video:**
- `absolute inset-0 w-full h-full object-cover -scale-x-100`
- `<video autoPlay muted playsInline>`

**Dark overlay:**
- `absolute inset-0 bg-black/30`

**Answer Bubble** (`absolute w-[120px] h-[120px] rounded-full`, positioned via inline `style={{ left: x-60, top: y-60 }}`):
- Default: `bg-black/40 border-2 border-white/40 backdrop-blur-sm`
- Hovering (finger inside, `dist < 60`): `border-[bubbleColor] bg-[bubbleColor]/25 scale-110 shadow-[0_0_24px_bubbleColor]`
- Transition: `transition-all duration-200`
- Bubble color = slot A/B/C (`bubble-a` yellow / `bubble-b` cyan / `bubble-c` purple), assigned per bubble
- Answer number centered: `font-kanit font-bold text-4xl text-white drop-shadow-[0_2px_8px_rgba(0,0,0,0.9)]`

**Hold Progress Ring** (SVG, wraps the hovered bubble, r=56):
- Circle r=56, strokeWidth=5
- `stroke-dasharray: 352` (2πr ≈ 351.9)
- `stroke-dashoffset` animates 352→0 over 2500ms while finger held inside
- Ring stroke = that bubble's slot color
- Background ring: `rgba(255,255,255,0.15)`
- Resets instantly when finger leaves the bubble

**Collision:** `distance(handTipPx, bubbleCenterPx) < 60` → hovering. Only one bubble can be hovered at a time.

**Question card** (absolute center):
- `bg-black/60 backdrop-blur-sm rounded-2xl px-8 py-4`
- `font-kanit font-extrabold text-5xl text-white`
- `drop-shadow-[0_4px_16px_rgba(0,0,0,1)]`

**Score / Streak** (top corners):
- `absolute top-4 left-4` / `absolute top-4 right-4`
- `font-kanit font-medium text-white bg-black/40 rounded-full px-3 py-1`

---

### Screen 3 — Feedback Overlay (1500ms)

**Correct:**
- Full-screen flash: `bg-result-correct/30 animate-ping` (single pulse)
- Center: ✓ icon (large, green) + "Correct!" — `font-kanit font-extrabold text-5xl`

**Wrong:**
- Full-screen flash: `bg-result-wrong/30`
- Center: ✗ icon (large, red) + correct answer shown below
- `font-kanit font-extrabold text-white`

---

## Animations

| Name | Behavior | Duration |
|------|----------|----------|
| `bubble-hover` | bubble border/bg fade in + scale 1→1.1 | 200ms |
| `hold-ring` | SVG stroke-dashoffset 352→0 | 2500ms linear |
| `feedback-flash` | bg opacity 0→0.3→0 | 400ms |
| `blob-float` | translateY ±20px loop | 6s ease-in-out infinite |
| `question-in` | scale 0.8→1 + fade | 300ms |

---

## Spacing / Radius

- Border radius buttons: `rounded-full`
- Border radius cards: `rounded-2xl`
- Bubble: `w-[120px] h-[120px] rounded-full border-2`
- Button padding: `py-3 px-6` (sm) / `py-4 px-12` (START)

---

## Responsive

- Base design: 1024px wide (iPad landscape / Windows browser)
- Question font: clamp `text-4xl` (small) → `text-7xl` (large)
- Answer font (in bubble): `text-3xl` (small) → `text-4xl` (large)
- Bubbles fixed `120px` diameter; `makeBubbles` reads live screen `{w, h}` so placement stays on-screen and non-overlapping at any size

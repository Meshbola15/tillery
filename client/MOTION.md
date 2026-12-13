# Motion: chart and data animations

The app-wide motion layer already exists. Read these first:
- `src/styles/motion.css`: tokens `--ease-out`, `--ease-in-out`, `--ease-drawer`, `--t-press`, `--t-fast`, `--t-med`; press feedback; sliding pill for `.navwrap/.seg/.segl`; card reveal; modal/menu/toast/tooltip enter; toggles.
- `src/lib/motion.ts`: `useMotion` (run by PageShell: card reveal `[data-rv]`/`[data-rv-in]`, count-up of `.big` numbers, sliding pills), `reducedMotion()`, `scrollToEl()`, Lenis smooth scroll.
Also read `client/ROUND2.md` (tokens, file ownership, build and screenshot workflow) and the skill notes below.

Do NOT re-implement any of that. Your job is the page-specific **data visualisation motion** on the pages you own.

## Principles (from the design-engineering guide we follow)
- Purpose first: charts grow in once when they first come into view (explains the data), and morph smoothly when the data changes (period switch, filters, selection). Hover/selection feedback is fast (120–180ms) or instant.
- Animate `transform`/`opacity` (use the individual `scale`/`translate` CSS properties so you don't clobber existing transforms). Height/width transitions are acceptable only for small numbers of chart bars when the value itself changes.
- Easing: `var(--ease-out)` for grow-in, `var(--ease-in-out)` for on-screen morphs. Grow-in 500–750ms with a short non-uniform stagger across bars (10–25ms per bar, capped at ~250ms total). Never from exactly nothing for UI; for chart bars growing from the baseline, `scale: 1 0.02` with `transform-origin: bottom` is right.
- Trigger grow-in when the chart scrolls into view: the card gets `data-rv-in` from the reveal layer, so CSS like `.pg-x [data-rv-in] .bar { animation: … }` works, or use your own IntersectionObserver. Use `animation-fill-mode: both` so bars start hidden only while waiting.
- `@keyframes` must be at the TOP LEVEL of the CSS file, never nested inside the `.pg-x { }` block (the build rejects nested keyframes).
- SVG lines: draw with `stroke-dasharray`/`stroke-dashoffset` (set `pathLength="1"` on the path to make it easy). Dots/points fade+scale in after the line.
- Numbers that change on interaction (period switch, selection) may tween with a tiny hook (requestAnimationFrame, 400ms ease-out); headline `.big` numbers already count up on page open.
- `prefers-reduced-motion: reduce`: no movement; at most a 150–200ms opacity fade.
- Never animate anything opened from the keyboard, never delay interaction, never loop forever (except a live "now" pulse, which must be subtle and stop under reduced motion).
- Check in the browser: build to your own outDir, serve it, and use the screenshot helper; to check motion mid-flight you can take a screenshot ~150ms after load, or temporarily slow durations.

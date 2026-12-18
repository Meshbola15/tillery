// The branded shutter. Its markup and loading loop live inline in index.html so
// they paint before this bundle arrives. Two uses:
//   introReady()  the preloader: the mark's four tiles open as windows onto the app
//   cover()       signing in or out: they close over one page and open on the next
import { reducedMotion } from './motion'

// One quarter turn of the mark; keep in step with the keyframes in index.html.
const STEP = 800
const OPEN = 1150, TILE_DELAY = 40, HOLE_LAG = 110
const TOTAL = OPEN + HOLE_LAG + 2.6 * TILE_DELAY
const CLOSE_MS = 760

let pre = document.getElementById('pre')
let revealed = !pre
let started = false
let hurry = false
const waiting = new Set<() => void>()

// A press or a key cuts the loop short. Listen from the start, so one that
// lands before the first page has rendered still counts.
const skip = () => { hurry = true }
const listen = () => {
  hurry = false
  window.addEventListener('pointerdown', skip)
  window.addEventListener('keydown', skip)
}
if (pre) listen()

/** Run `cb` when the app becomes visible: now, or as the shutter opens. Returns a cancel. */
export function onReveal(cb: () => void): () => void {
  if (revealed) {
    cb()
    return () => {}
  }
  waiting.add(cb)
  return () => { waiting.delete(cb) }
}

function reveal() {
  if (revealed) return
  revealed = true
  window.removeEventListener('pointerdown', skip)
  window.removeEventListener('keydown', skip)
  document.documentElement.classList.remove('pre')
  const run = [...waiting]
  waiting.clear()
  run.forEach((cb) => cb())
}

const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms))
const PAGE = '.app-page, .pg-login'
/** Resolves once `selector` is on the page (its code has loaded and rendered). */
async function arrives(selector: string) {
  const end = performance.now() + 8000
  while (!document.querySelector(selector) && performance.now() < end) await wait(30)
}

/** Full loop on the first visit of a session, just the assembly on reloads. */
function minSteps() {
  try {
    if (sessionStorage.getItem('tillery.intro')) return 0
    sessionStorage.setItem('tillery.intro', '1')
  } catch { /* storage blocked: play it in full */ }
  return 2
}

/** Resolves when the mark is at rest (a whole quarter turn), so the exit starts from the logo. */
async function atRest(mark: HTMLElement, steps: number) {
  const turn = mark.getAnimations()[0]
  const delay = Number(turn?.effect?.getTiming().delay ?? 0)
  const now = () => Number(turn?.currentTime ?? Infinity) - delay
  while (!hurry && now() < steps * STEP) await wait(40)
  const t = now()
  if (!isFinite(t)) return
  const past = ((t % STEP) + STEP) % STEP
  if (t < 0) await wait(-t)
  else if (past > STEP * 0.08) await wait(STEP - past)
}

/** Call once the app has mounted under the preloader. */
export async function introReady() {
  if (!pre || started) return
  started = true
  await Promise.all([arrives(PAGE), Promise.race([document.fonts?.ready, wait(2000)])])
  const s = reducedMotion() ? null : shutter(pre)
  if (!s) return fadeOut(pre)
  await atRest(s.mark, minSteps())
  open(pre, s)
}

/**
 * Close the shutter over the current page, run `swap` behind it, then open on
 * the page matching `selector`. `word` shows under the mark meanwhile.
 */
export async function cover(word: string, swap: () => void, selector: string) {
  if (pre) return
  const el = document.createElement('div')
  pre = el
  el.id = 'pre'
  el.className = 'out closing'
  el.setAttribute('aria-hidden', 'true')
  el.innerHTML = '<div class="pre-mark"><i></i><i></i><i></i><i></i></div><div class="pre-word"></div>'
  el.lastElementChild!.append(...[...word].map((c, i) => {
    const span = document.createElement('span')
    span.textContent = c
    span.style.setProperty('--i', String(i))
    return span
  }))
  listen()
  const arrive = async () => {
    revealed = false
    document.documentElement.classList.add('pre')
    swap()
    await arrives(selector)
  }

  const s = reducedMotion() ? null : shutter(el)
  if (!s) {
    el.className = 'cover'
    document.body.append(el)
    await el.animate({ opacity: [0, 1] }, { duration: 150 }).finished
    await arrive()
    return fadeOut(el)
  }
  document.body.append(el)
  s.size()
  s.draw(TOTAL)
  el.prepend(s.canvas)
  await play(CLOSE_MS, (p) => s.draw(TOTAL * (1 - p)))
  // Hand over from the canvas to the live mark, which can turn while we wait.
  el.className = 'cover'
  s.canvas.remove()
  await arrive()
  await atRest(s.mark, 1)
  open(el, s)
}

async function fadeOut(el: HTMLElement) {
  reveal()
  await el.animate({ opacity: [1, 0] }, { duration: 200, fill: 'forwards' }).finished
  el.remove()
  pre = null
}

/** Calls `frame` with 0 to 1 over `ms`. */
const play = (ms: number, frame: (p: number) => void) => new Promise<void>((done) => {
  let start = 0
  const tick = (now: number) => {
    if (!start) start = now
    const p = Math.min(1, (now - start) / ms)
    frame(p)
    if (p < 1) requestAnimationFrame(tick)
    else done()
  }
  requestAnimationFrame(tick)
})

// cubic ease-in-out, a little quicker to leave than to land
const ease = (t: number) => (t < 0.4 ? 6.25 * t * t * t : 1 - 0.6 * Math.pow((1 - t) / 0.6, 3))
const clamp = (t: number) => Math.max(0, Math.min(1, t))
const mix = (a: number, b: number, t: number) => a + (b - a) * t

// Seats of the mark: which way each tile opens, its start radius (as a share of
// its half size) and its place in the stagger.
const TILES = [
  { sx: -1, sy: -1, round: 2 / 3, order: 0 },
  { sx: 1, sy: -1, round: 1, order: 1 },
  { sx: -1, sy: 1, round: 1, order: 1.6 },
  { sx: 1, sy: 1, round: 2 / 3, order: 2.6 },
]

type Shutter = NonNullable<ReturnType<typeof shutter>>

/** The drawing: `draw(0)` is the closed logo, `draw(TOTAL)` is fully open. */
function shutter(el: HTMLElement) {
  const mark = el.querySelector<HTMLElement>('.pre-mark')
  const canvas = document.createElement('canvas')
  const ctx = canvas.getContext('2d')
  if (!mark || !ctx || typeof ctx.roundRect !== 'function') return null
  let w = 0, h = 0, dpr = 1, unit = 4, paper = '', ink = ''
  const size = () => {
    const css = getComputedStyle(document.documentElement)
    paper = css.getPropertyValue('--accent').trim() || '#faec5c'
    ink = css.getPropertyValue('--on-accent').trim() || '#141414'
    dpr = Math.min(2, window.devicePixelRatio || 1)
    unit = mark.offsetWidth / 26
    w = el.clientWidth
    h = el.clientHeight
    canvas.width = Math.round(w * dpr)
    canvas.height = Math.round(h * dpr)
  }
  /** One tile, `p` of the way from its seat to filling its quarter of the screen. */
  const tile = (t: (typeof TILES)[number], p: number, k = 1) => {
    const near = mix(unit, 0, p)
    const tw = mix(9 * unit, w / 2, p), th = mix(9 * unit, h / 2, p)
    const cx = w / 2 + t.sx * (near + tw / 2), cy = h / 2 + t.sy * (near + th / 2)
    const r = (Math.min(tw, th) / 2) * t.round * (1 - p * p) * k
    ctx.beginPath()
    ctx.roundRect(cx - (tw * k) / 2, cy - (th * k) / 2, tw * k, th * k, r)
    ctx.fill()
  }
  const draw = (t: number) => {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    ctx.globalCompositeOperation = 'source-over'
    ctx.fillStyle = paper
    ctx.fillRect(0, 0, w, h)
    ctx.fillStyle = ink
    for (const q of TILES) tile(q, ease(clamp((t - q.order * TILE_DELAY) / OPEN)))
    // The window: an iris inside the ink tile that then chases its edge outwards.
    ctx.globalCompositeOperation = 'destination-out'
    for (const q of TILES) {
      const at = t - q.order * TILE_DELAY - HOLE_LAG
      const iris = 1 - Math.pow(1 - clamp(at / 420), 3)
      if (iris > 0) tile(q, ease(clamp(at / OPEN)), iris)
    }
  }
  return { mark, canvas, size, draw }
}

async function open(el: HTMLElement, s: Shutter) {
  s.size()
  window.addEventListener('resize', s.size)
  // Paint the canvas before hiding the live mark, so the swap can't flash.
  s.draw(0)
  el.prepend(s.canvas)
  el.className = 'out'
  await play(TOTAL, (p) => {
    s.draw(p * TOTAL)
    if (p * TOTAL > 200) reveal()
  })
  window.removeEventListener('resize', s.size)
  el.remove()
  pre = null
}

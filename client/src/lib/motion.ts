// App-wide motion layer. Pages don't need to opt in: PageShell calls
// useMotion() on its root, which adds
//   • a sliding "pill" under the active item of every .navwrap / .seg / .segl
//   • reveal-on-scroll for cards (staggered for the ones already on screen)
//   • a count-up for the big KPI numbers when a page opens
// and main.tsx starts Lenis smooth scrolling. Everything respects
// prefers-reduced-motion: no movement, only short fades.
import Lenis from 'lenis'
import { useLayoutEffect, type RefObject } from 'react'
import { onReveal } from './intro'

export const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

/* ───────────────────────── Smooth scrolling ───────────────────────── */

let lenis: Lenis | null = null

/** Start Lenis wheel smoothing (desktop only; touch keeps native scrolling). */
export function initSmoothScroll() {
  if (lenis || reducedMotion()) return
  lenis = new Lenis({
    duration: 1.05,
    easing: (t) => 1 - Math.pow(1 - t, 4),
    // Let dialogs, menus and inner scrollers scroll natively.
    prevent: (node) => !!node.closest?.('.ov, [role="dialog"], [aria-modal="true"], .hdr-menu, [data-lenis-prevent]'),
  })
  const raf = (time: number) => {
    lenis?.raf(time)
    requestAnimationFrame(raf)
  }
  requestAnimationFrame(raf)
}

/** Jump to the top instantly (route changes). */
export function scrollTop() {
  if (lenis) lenis.scrollTo(0, { immediate: true, force: true })
  else window.scrollTo(0, 0)
}

/** Smoothly bring an element into view. block: where it should land. */
export function scrollToEl(el: Element | null | undefined, block: 'start' | 'center' = 'start') {
  if (!el) return
  if (lenis) {
    const r = el.getBoundingClientRect()
    // The header stays pinned from 901px up, so land below it.
    const hdr = window.matchMedia('(min-width: 901px)').matches ? document.querySelector<HTMLElement>('.app-hdr')?.offsetHeight ?? 0 : 0
    const offset = block === 'center' ? -(window.innerHeight - Math.min(r.height, window.innerHeight)) / 2 : -24 - hdr
    lenis.scrollTo(el as HTMLElement, { offset, duration: 0.9 })
  } else {
    el.scrollIntoView({ behavior: reducedMotion() ? 'auto' : 'smooth', block })
  }
}

/* ───────────────────────── Sliding indicator ───────────────────────── */

const IND = '.navwrap, .seg, .segl'

type Rect = { x: number; y: number; w: number; h: number; r: string }
// The header is re-rendered on every route, so remember where the main nav's
// pill was and slide it from there on the next page.
let lastNav: Rect | null = null

const setRect = (box: HTMLElement, r: Rect) => {
  box.style.setProperty('--ix', r.x + 'px')
  box.style.setProperty('--iy', r.y + 'px')
  box.style.setProperty('--iw', r.w + 'px')
  box.style.setProperty('--ih', r.h + 'px')
  box.style.setProperty('--ir', r.r)
  box.style.setProperty('--io', '1')
}

function placeIndicator(box: HTMLElement) {
  const on = box.querySelector<HTMLElement>(':scope > .on')
  if (!box.dataset.ind) box.dataset.ind = box.classList.contains('segl') ? 'light' : 'dark'
  if (!on) {
    box.style.setProperty('--io', '0')
    return
  }
  const rect: Rect = { x: on.offsetLeft, y: on.offsetTop, w: on.offsetWidth, h: on.offsetHeight, r: getComputedStyle(on).borderTopLeftRadius }
  const isNav = box.classList.contains('navwrap')
  if (!box.dataset.indReady) {
    const from = isNav && lastNav && !reducedMotion() ? lastNav : null
    setRect(box, from ?? rect)
    requestAnimationFrame(() => {
      box.dataset.indReady = '1'
      if (from) requestAnimationFrame(() => setRect(box, rect))
    })
  } else {
    setRect(box, rect)
  }
  if (isNav) lastNav = rect
}

/* ───────────────────────── Count-up ───────────────────────── */

const NUM = /-?\d[\d,]*(\.\d+)?/

/** Returns a stop that puts the real numbers back, so a re-run never starts from a half-counted one. */
function countUp(el: HTMLElement): () => void {
  const stops: (() => void)[] = []
  const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT)
  const nodes: Text[] = []
  while (walker.nextNode()) {
    const t = walker.currentNode as Text
    if (NUM.test(t.nodeValue ?? '')) nodes.push(t)
  }
  for (const node of nodes) {
    const final = node.nodeValue ?? ''
    const m = final.match(NUM)
    if (!m) continue
    const raw = m[0]
    const target = parseFloat(raw.replace(/,/g, ''))
    if (!isFinite(target) || target === 0) continue
    const decimals = m[1] ? m[1].length - 1 : 0
    const commas = raw.includes(',')
    const fmt = (v: number) => {
      const s = v.toFixed(decimals)
      if (!commas) return s
      const [i, d] = s.split('.')
      return i.replace(/\B(?=(\d{3})+(?!\d))/g, ',') + (d ? '.' + d : '')
    }
    const pre = final.slice(0, m.index), post = final.slice((m.index ?? 0) + raw.length)
    const start = performance.now(), dur = 900
    let last = final, raf = 0
    const frame = (now: number) => {
      // React re-rendered this text (live data): stop and leave its value.
      if (node.nodeValue !== last) return
      // A frame's timestamp can be slightly older than `start`.
      const p = Math.max(0, Math.min(1, (now - start) / dur))
      const e = 1 - Math.pow(1 - p, 4)
      last = p < 1 ? pre + fmt(target * e) + post : final
      node.nodeValue = last
      if (p < 1) raf = requestAnimationFrame(frame)
    }
    last = pre + fmt(0) + post
    node.nodeValue = last
    raf = requestAnimationFrame(frame)
    stops.push(() => {
      cancelAnimationFrame(raf)
      if (node.nodeValue === last) node.nodeValue = final
    })
  }
  return () => stops.forEach((s) => s())
}

/* ───────────────────────── The hook ───────────────────────── */

/** Wire the motion layer to a page root. Runs once per page mount. */
export function useMotion(rootRef: RefObject<HTMLElement | null>) {
  useLayoutEffect(() => {
    const root = rootRef.current
    if (!root) return
    const reduce = reducedMotion()

    // Sliding indicators: reposition on class changes, resizes and new nodes.
    let queued = false
    const placeAll = () => {
      queued = false
      root.querySelectorAll<HTMLElement>(IND).forEach(placeIndicator)
    }
    const schedule = () => {
      if (!queued) {
        queued = true
        requestAnimationFrame(placeAll)
      }
    }
    placeAll()
    const mo = new MutationObserver(schedule)
    mo.observe(root, { subtree: true, childList: true, attributes: true, attributeFilter: ['class'] })
    const ro = new ResizeObserver(schedule)
    ro.observe(root)
    window.addEventListener('resize', schedule)
    document.fonts?.ready.then(schedule)

    // Reveal cards. Those on screen now stagger in; the rest reveal on scroll.
    // Outermost cards, plus top-level sections that hold no card (page heads).
    const cards = [
      ...Array.from(root.querySelectorAll<HTMLElement>('.card')).filter((el) => !el.parentElement?.closest('.card')),
      ...Array.from(root.querySelectorAll<HTMLElement>('.app-wrap > section')).filter((el) => !el.querySelector('.card')),
    ].sort((a, b) => (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1))
    let i = 0
    const vh = window.innerHeight
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (!e.isIntersecting) continue
          const el = e.target as HTMLElement
          el.dataset.rvIn = '1'
          io.unobserve(el)
        }
      },
      { rootMargin: '0px 0px -6% 0px', threshold: 0.04 },
    )
    for (const el of cards) {
      el.dataset.rv = '1'
      const top = el.getBoundingClientRect().top
      if (top < vh) {
        // Non-uniform stagger, capped so the page never feels slow.
        el.style.setProperty('--rv-delay', Math.min(260, Math.round(40 * Math.pow(i++, 0.85))) + 'ms')
      }
    }

    // Start once the preloader opens (straight away on later pages): reveal the
    // cards and count the headline numbers up.
    const counts: (() => void)[] = []
    const cancelReveal = onReveal(() => {
      cards.forEach((el) => io.observe(el))
      if (!reduce) root.querySelectorAll<HTMLElement>('.big:not(:has(.roll))').forEach((el) => counts.push(countUp(el)))
    })

    return () => {
      cancelReveal()
      counts.forEach((stop) => stop())
      mo.disconnect()
      ro.disconnect()
      io.disconnect()
      window.removeEventListener('resize', schedule)
    }
  }, [rootRef])
}

import { useSyncExternalStore } from 'react'

export type CircleKey = 'fast' | 'cheap' | 'quality' | 'free'
export type RegionKind = 'named' | 'single' | 'collapse' | 'none'

export interface Circle {
  k: CircleKey
  n: string
  x: number
  y: number
  /** Label position. */
  lx: number
  ly: number
  dashed?: boolean
}

export interface Region {
  /** Sorted, comma-joined circle keys. */
  s: string
  n: string
  kind: RegionKind
  d: string
  /** Label position on the diagram (named regions only). */
  x?: number
  y?: number
  box?: boolean
  /** Label lines; one line when omitted. */
  lines?: string[]
}

/** Venn viewBox is 900 × 700; every circle has radius R. */
export const R = 205
export const ORDER: CircleKey[] = ['fast', 'cheap', 'quality', 'free']

export const CIRCLES: Circle[] = [
  { k: 'fast', n: 'Fast', x: 405, y: 262, lx: 360, ly: 180 },
  { k: 'cheap', n: 'Cheap', x: 668, y: 222, lx: 738, ly: 200 },
  { k: 'free', n: 'Free', x: 228, y: 478, lx: 160, ly: 500 },
  {
    k: 'quality',
    n: 'Quality',
    x: 508,
    y: 442,
    lx: 560,
    ly: 528,
    dashed: true,
  },
]

export const REGIONS: Region[] = [
  {
    s: 'cheap,fast',
    n: 'Rushed',
    kind: 'named',
    x: 527,
    y: 172,
    d: 'Short timeline and low budget. Quality absorbs the pressure, and rework usually follows.',
  },
  {
    s: 'fast,quality',
    n: 'Premium',
    kind: 'named',
    x: 482,
    y: 396,
    d: 'High quality on a short timeline requires added capacity: more people, overtime and faster materials. Budget rises accordingly.',
  },
  {
    s: 'cheap,quality',
    n: 'Queued',
    kind: 'named',
    x: 640,
    y: 366,
    d: 'High quality at a lower cost is achievable when delivery is scheduled around available capacity. Timeline extends.',
  },
  {
    s: 'cheap,fast,quality',
    n: 'Out of reach',
    kind: 'named',
    x: 548,
    y: 300,
    box: true,
    lines: ['Out of', 'reach'],
    d: 'All three at full scope. Commonly requested and rarely deliverable. Reducing scope is the only reliable route here.',
  },
  {
    s: 'fast,free',
    n: 'Subpar',
    kind: 'named',
    x: 272,
    y: 330,
    d: 'No budget and a short timeline. The output reflects the investment.',
  },
  {
    s: 'free,quality',
    n: 'In-house',
    kind: 'named',
    // Widest part of Free ∩ Quality, so the label fits at full size.
    x: 369,
    y: 478,
    d: 'Quality without external spend is possible when the work is done internally. The cost moves to your own team’s time.',
  },
  {
    s: 'fast,free,quality',
    n: 'Not viable',
    kind: 'named',
    x: 360,
    y: 398,
    lines: ['Not', 'viable'],
    d: 'No budget, short timeline and high quality together. No delivery model supports this.',
  },
  {
    s: 'fast',
    n: 'Expedited',
    kind: 'single',
    d: 'Speed is the only priority. Expect a premium for prioritisation and limited assurance on finish.',
  },
  {
    s: 'cheap',
    n: 'Budget',
    kind: 'single',
    d: 'Cost is the only priority. Expect longer timelines, basic specification and higher maintenance later.',
  },
  {
    s: 'quality',
    n: 'Specialist',
    kind: 'single',
    d: 'Quality is the only priority. Full rates, delivered on the specialist’s schedule.',
  },
  {
    s: 'free',
    n: 'Pro bono',
    kind: 'single',
    d: 'No budget. Timeline and standard are at the provider’s discretion, with limited recourse.',
  },
  {
    s: 'cheap,free',
    n: 'Redundant',
    kind: 'none',
    d: 'Free is the lower limit of Cheap, so the two never overlap as separate constraints.',
  },
  {
    s: 'cheap,fast,free',
    n: 'Subpar',
    kind: 'collapse',
    d: 'Low cost adds nothing once the budget is zero. Equivalent to Subpar.',
  },
  {
    s: 'cheap,free,quality',
    n: 'In-house',
    kind: 'collapse',
    d: 'Low cost adds nothing once the budget is zero. Equivalent to In-house.',
  },
  {
    s: 'cheap,fast,free,quality',
    n: 'Not credible',
    kind: 'none',
    d: 'Every constraint satisfied at no cost. Any offer claiming this warrants scrutiny.',
  },
]

export const REGION_BY_KEY: Record<string, Region> = Object.fromEntries(
  REGIONS.map((r) => [r.s, r]),
)

export const NAMED_REGIONS = REGIONS.filter((r) => r.kind === 'named')

export const STATUS: Record<RegionKind, string> = {
  named: 'On the diagram',
  single: 'One circle',
  collapse: 'Collapses',
  none: 'Off the diagram',
}

export const keyOf = (keys: readonly string[]) => [...keys].sort().join(',')

/** "cheap,fast" → "Fast + Cheap", in diagram order. */
export const nameOf = (s: string) =>
  s
    .split(',')
    .sort(
      (a, b) => ORDER.indexOf(a as CircleKey) - ORDER.indexOf(b as CircleKey),
    )
    .map((k) => CIRCLES.find((c) => c.k === k)?.n ?? k)
    .join(' + ')

/* Shared selection, so the Venn and the matrix (separate islands) stay in sync. */

const INITIAL: readonly CircleKey[] = ['fast', 'cheap', 'quality']
let selection = INITIAL
const listeners = new Set<() => void>()

const subscribe = (fn: () => void) => {
  listeners.add(fn)
  return () => listeners.delete(fn)
}
const snapshot = () => selection
// Islands hydrate at different times; hydrating from the server-rendered
// default lets React re-render to the live selection instead of keeping stale markup.
const serverSnapshot = () => INITIAL

export function setSelection(keys: Iterable<CircleKey>) {
  const picked = new Set(keys)
  selection = ORDER.filter((k) => picked.has(k))
  listeners.forEach((fn) => fn())
}

export function useSelection() {
  return useSyncExternalStore(subscribe, snapshot, serverSnapshot)
}

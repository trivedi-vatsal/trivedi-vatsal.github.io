import { useId, useRef, type MouseEvent, type ReactNode } from 'react'
import { cn } from '@/lib/utils'
import {
  CIRCLES,
  NAMED_REGIONS,
  R,
  REGION_BY_KEY,
  STATUS,
  keyOf,
  nameOf,
  setSelection,
  useSelection,
  type CircleKey,
} from './data'

const W = 900
const H = 700
/** One size and weight for every label in the diagram. */
const LABEL = 'text-[24px] font-semibold'

/** The four-circle Venn; tapping a spot selects every circle under it. */
export function VennDiagram() {
  const sel = useSelection()
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '')
  const svgRef = useRef<SVGSVGElement>(null)

  const key = keyOf(sel)
  const included = CIRCLES.filter((c) => sel.includes(c.k))
  const excluded = CIRCLES.filter((c) => !sel.includes(c.k))

  function onDiagramClick(e: MouseEvent<SVGSVGElement>) {
    const svg = svgRef.current
    const ctm = svg?.getScreenCTM()
    if (!svg || !ctm) return
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(ctm.inverse())
    const inside = CIRCLES.filter(
      (c) => Math.hypot(p.x - c.x, p.y - c.y) <= R,
    ).map((c) => c.k)
    if (inside.length) setSelection(inside)
  }

  // The chosen region: everything inside the selected circles and outside the rest.
  let highlight: ReactNode = (
    <rect
      width={W}
      height={H}
      className="fill-primary"
      mask={`url(#${uid}-mask)`}
    />
  )
  for (const c of included) {
    highlight = <g clipPath={`url(#${uid}-cp-${c.k})`}>{highlight}</g>
  }

  return (
    <svg
      ref={svgRef}
      viewBox={`0 0 ${W} ${H}`}
      role="img"
      aria-label="Venn diagram of Fast, Cheap, Quality and Free"
      className="block h-auto w-full cursor-pointer touch-manipulation select-none"
      onClick={onDiagramClick}
    >
      <defs>
        {CIRCLES.map((c) => (
          <clipPath key={c.k} id={`${uid}-cp-${c.k}`}>
            <circle cx={c.x} cy={c.y} r={R} />
          </clipPath>
        ))}
        <mask
          id={`${uid}-mask`}
          maskUnits="userSpaceOnUse"
          x={0}
          y={0}
          width={W}
          height={H}
        >
          <rect width={W} height={H} fill="#fff" />
          {excluded.map((c) => (
            <circle key={c.k} cx={c.x} cy={c.y} r={R} fill="#000" />
          ))}
        </mask>
      </defs>

      {CIRCLES.map((c) => (
        <circle
          key={c.k}
          cx={c.x}
          cy={c.y}
          r={R}
          className="fill-foreground/[0.06]"
        />
      ))}

      {included.length > 0 && <g opacity={0.9}>{highlight}</g>}

      {CIRCLES.map((c) => (
        <circle
          key={c.k}
          cx={c.x}
          cy={c.y}
          r={R}
          fill="none"
          strokeWidth={2.5}
          strokeDasharray={c.dashed ? '10 8' : undefined}
          className="stroke-foreground/45"
        />
      ))}

      <g className="pointer-events-none">
        {CIRCLES.map((c) => (
          <text
            key={c.k}
            x={c.lx}
            y={c.ly}
            textAnchor="middle"
            className={cn('fill-foreground font-sans', LABEL)}
          >
            {c.n}
          </text>
        ))}

        {NAMED_REGIONS.map((r) => {
          const on = r.s === key
          const x = r.x ?? 0
          const y = r.y ?? 0
          return (
            <g key={r.s}>
              {r.box && (
                <rect
                  x={x - 66}
                  y={y - 34}
                  width={132}
                  height={74}
                  rx={10}
                  strokeWidth={2}
                  className={cn(
                    'fill-background',
                    on ? 'stroke-primary' : 'stroke-foreground/25',
                  )}
                />
              )}
              <text
                x={x}
                y={y + (r.lines ? -4 : 9)}
                textAnchor="middle"
                className={cn(
                  'font-mono',
                  LABEL,
                  r.box
                    ? 'fill-foreground'
                    : on
                      ? 'fill-primary-foreground'
                      : 'fill-foreground/75',
                )}
              >
                {r.lines
                  ? r.lines.map((line, j) => (
                      <tspan key={j} x={x} dy={j ? 30 : 0}>
                        {line.toUpperCase()}
                      </tspan>
                    ))
                  : r.n.toUpperCase()}
              </text>
            </g>
          )
        })}
      </g>
    </svg>
  )
}

/** Constraint toggles and the verdict for the current selection. */
export function ConstraintPicker() {
  const sel = useSelection()
  const key = keyOf(sel)
  const hit = REGION_BY_KEY[key]

  function toggle(k: CircleKey) {
    setSelection(sel.includes(k) ? sel.filter((x) => x !== k) : [...sel, k])
  }

  return (
    <div>
      <div
        className="flex flex-wrap gap-2"
        role="group"
        aria-label="Constraints"
      >
        {CIRCLES.map((c) => {
          const pressed = sel.includes(c.k)
          return (
            <button
              key={c.k}
              type="button"
              aria-pressed={pressed}
              onClick={() => toggle(c.k)}
              className={cn(
                'focus-visible:outline-ring min-h-11 cursor-pointer rounded-full border px-4 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 md:min-h-9 md:px-3.5',
                pressed
                  ? 'border-primary bg-primary text-primary-foreground'
                  : 'border-foreground/25 text-foreground hover:border-foreground/60',
              )}
            >
              {c.n}
            </button>
          )
        })}
      </div>

      <div aria-live="polite" className="mt-4 min-h-36 border-t pt-3">
        <span className="text-muted-foreground block text-xs">
          {hit
            ? `${nameOf(key)} · ${hit.kind === 'collapse' ? 'collapses' : STATUS[hit.kind].toLowerCase()}`
            : ' '}
        </span>
        <b className="text-primary mt-1 mb-2 block font-mono text-2xl leading-tight font-semibold">
          {hit ? hit.n : 'Pick a circle'}
        </b>
        <p className="text-muted-foreground m-0 text-[15px] leading-relaxed">
          {hit ? hit.d : 'Tap the chips or anywhere on the diagram.'}
        </p>
        {sel.length > 0 && (
          <button
            type="button"
            onClick={() => setSelection([])}
            className="text-muted-foreground hover:text-foreground mt-3 cursor-pointer py-1.5 text-sm underline underline-offset-4"
          >
            Clear selection
          </button>
        )}
      </div>
    </div>
  )
}

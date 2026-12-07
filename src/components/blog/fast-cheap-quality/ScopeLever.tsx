import { useId, useMemo, useState } from 'react'
import { cn } from '@/lib/utils'

const SR = 150
const CX = 300
/** One size and weight for every label in the diagram. */
const LABEL = 'text-[28px] font-semibold'
const CY = 252 // fits the full spread at 100% scope (top 22, bottom 562)
const SPOKES = [
  { n: 'Fast', a: -150 },
  { n: 'Cheap', a: -30 },
  { n: 'Quality', a: 90, dashed: true },
]

function layout(scope: number) {
  const d = 62 + 98 * (scope / 100)
  const P = SPOKES.map((c) => {
    const r = (c.a * Math.PI) / 180
    const dx = Math.cos(r)
    const dy = Math.sin(r)
    return { ...c, x: CX + d * dx, y: CY + d * dy, dx, dy }
  })
  // Share of one circle's area that sits inside the other two (sampled on a grid).
  let total = 0
  let inner = 0
  for (let x = P[0].x - SR; x <= P[0].x + SR; x += 4)
    for (let y = P[0].y - SR; y <= P[0].y + SR; y += 4) {
      if (Math.hypot(x - P[0].x, y - P[0].y) > SR) continue
      total++
      if (
        Math.hypot(x - P[1].x, y - P[1].y) <= SR &&
        Math.hypot(x - P[2].x, y - P[2].y) <= SR
      )
        inner++
    }
  return { P, pct: Math.round((inner / total) * 100) }
}

function message(pct: number) {
  if (pct === 0)
    return 'No overlap. At this scope, speed, cost and quality cannot all be met. One constraint must give.'
  if (pct < 10)
    return 'A narrow overlap. Achievable with a precise brief and low delivery risk.'
  if (pct < 30)
    return 'Meaningful overlap. A smaller engagement can be fast, cost-effective and high quality.'
  return 'Largely aligned. At this scope the three constraints no longer compete.'
}

export function ScopeLever() {
  const [scope, setScope] = useState(100)
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '')
  const { P, pct } = useMemo(() => layout(scope), [scope])
  const feasible = pct > 0

  return (
    <figure className="not-prose my-8 rounded-lg border p-4 sm:p-5">
      <div className="grid gap-5 sm:grid-cols-[minmax(0,300px)_minmax(0,1fr)] sm:items-center sm:gap-8">
        <div className="mx-auto w-full max-w-[300px]">
          <svg
            viewBox="0 0 600 576"
            role="img"
            aria-label="Three circles that overlap more as scope shrinks"
            className="block h-auto w-full"
          >
            <defs>
              {P.map((c, i) => (
                <clipPath key={i} id={`${uid}-sc${i}`}>
                  <circle cx={c.x} cy={c.y} r={SR} />
                </clipPath>
              ))}
            </defs>
            {P.map((c, i) => (
              <circle
                key={i}
                cx={c.x}
                cy={c.y}
                r={SR}
                className="fill-foreground/[0.06]"
              />
            ))}
            <g clipPath={`url(#${uid}-sc0)`}>
              <g clipPath={`url(#${uid}-sc1)`}>
                <circle
                  cx={P[2].x}
                  cy={P[2].y}
                  r={SR}
                  opacity={0.9}
                  className="fill-primary"
                />
              </g>
            </g>
            {P.map((c, i) => (
              <circle
                key={i}
                cx={c.x}
                cy={c.y}
                r={SR}
                fill="none"
                strokeWidth={2.5}
                strokeDasharray={c.dashed ? '8 6' : undefined}
                className="stroke-foreground/45"
              />
            ))}
            {P.map((c, i) => (
              <text
                key={i}
                x={c.x + c.dx * 62}
                y={c.y + c.dy * 62 + 10}
                textAnchor="middle"
                className={cn('fill-foreground font-sans', LABEL)}
              >
                {c.n}
              </text>
            ))}
          </svg>
        </div>

        <div className="flex flex-col gap-4">
          <div>
            <label
              htmlFor={`${uid}-scope`}
              className="flex items-baseline justify-between gap-3 text-sm font-semibold"
            >
              Scope of the job
              <output
                htmlFor={`${uid}-scope`}
                className="font-mono text-base tabular-nums"
              >
                {scope}%
              </output>
            </label>
            <input
              id={`${uid}-scope`}
              type="range"
              min={30}
              max={100}
              step={1}
              value={scope}
              aria-valuetext={`${scope}% of the job, ${pct}% overlap`}
              onChange={(e) => setScope(Number(e.target.value))}
              className="accent-primary h-11 w-full cursor-pointer"
            />
            <div
              aria-hidden="true"
              className="text-muted-foreground -mt-2 flex justify-between text-xs"
            >
              <span>Smaller job</span>
              <span>Full scope</span>
            </div>
          </div>

          <div aria-live="polite" className="border-t pt-4">
            <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
              <span
                className={cn(
                  'font-mono text-2xl leading-none font-semibold tabular-nums',
                  feasible ? 'text-primary' : 'text-foreground',
                )}
              >
                {pct}%
              </span>
              <span className="text-muted-foreground text-xs">
                of each circle sits in fast + cheap + good
              </span>
              <span
                className={cn(
                  'ml-auto self-center rounded-full border px-2.5 py-0.5 font-mono text-xs font-semibold',
                  feasible
                    ? 'border-primary bg-primary text-primary-foreground'
                    : 'text-muted-foreground border-dashed',
                )}
              >
                {feasible ? 'Feasible' : 'Out of reach'}
              </span>
            </div>
            <p className="text-muted-foreground mt-2 mb-0 min-h-[3em] text-sm leading-relaxed">
              {message(pct)}
            </p>
          </div>
        </div>
      </div>
    </figure>
  )
}

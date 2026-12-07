import { cn } from '@/lib/utils'
import {
  ORDER,
  REGIONS,
  STATUS,
  keyOf,
  nameOf,
  setSelection,
  useSelection,
  type CircleKey,
  type RegionKind,
} from './data'

const KIND_ORDER: RegionKind[] = ['named', 'single', 'collapse', 'none']
const ROWS = [...REGIONS].sort(
  (a, b) => KIND_ORDER.indexOf(a.kind) - KIND_ORDER.indexOf(b.kind),
)
const TALLY: [RegionKind, string][] = [
  ['named', 'named on the diagram'],
  ['single', 'single circles, unlabelled'],
  ['collapse', 'collapse into another region'],
  ['none', 'left off entirely'],
]
const count = (k: RegionKind) => REGIONS.filter((r) => r.kind === k).length

/** Every combination of the four constraints; a row selects it on the diagram. */
export function ConstraintList({ onPick }: { onPick?: () => void }) {
  const key = keyOf(useSelection())

  function pick(s: string) {
    setSelection(s.split(',') as CircleKey[])
    onPick?.()
  }

  return (
    <div>
      <div className="mb-4 grid grid-cols-2 gap-x-5 gap-y-3 sm:grid-cols-4">
        {TALLY.map(([k, label]) => (
          <div key={k} className="text-muted-foreground text-xs leading-snug">
            <b className="text-foreground block text-2xl leading-tight font-bold">
              {count(k)}
            </b>
            {label}
          </div>
        ))}
      </div>

      <div className="border-t">
        {ROWS.map((r) => {
          const members = r.s.split(',')
          return (
            <button
              key={r.s}
              type="button"
              aria-label={nameOf(r.s)}
              aria-pressed={r.s === key}
              onClick={() => pick(r.s)}
              className={cn(
                'group grid w-full cursor-pointer items-start gap-x-4 gap-y-1.5 border-b px-1 py-3 text-left',
                'grid-cols-[62px_minmax(0,1fr)_auto] [grid-template-areas:"dots_name_st"_"dots_desc_desc"]',
                'focus-visible:outline-ring focus-visible:outline-2 focus-visible:-outline-offset-2',
                r.s === key ? 'bg-primary/15' : 'hover:bg-muted/60',
              )}
            >
              <span
                aria-hidden="true"
                className="flex gap-1 pt-1 pl-1 [grid-area:dots]"
              >
                {ORDER.map((k) => (
                  <span
                    key={k}
                    title={k}
                    className={cn(
                      'size-[13px] rounded-full border-[1.5px]',
                      members.includes(k)
                        ? 'border-foreground bg-foreground'
                        : 'border-muted-foreground',
                    )}
                  />
                ))}
              </span>
              <span className="font-mono text-[15px] font-semibold [grid-area:name] group-hover:underline">
                {r.kind === 'collapse' ? '—' : r.n}
                <small className="text-muted-foreground block font-sans text-[13px] font-normal">
                  {nameOf(r.s)}
                </small>
              </span>
              <span className="text-muted-foreground text-sm leading-relaxed [grid-area:desc]">
                {r.d}
              </span>
              <span
                className={cn(
                  'rounded-full border px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap [grid-area:st]',
                  r.kind === 'named' &&
                    'border-foreground bg-foreground text-background',
                  r.kind === 'single' && 'text-foreground',
                  (r.kind === 'collapse' || r.kind === 'none') &&
                    'text-muted-foreground border-dashed',
                )}
              >
                {r.kind === 'collapse'
                  ? `Collapses into ${r.n}`
                  : STATUS[r.kind]}
              </span>
            </button>
          )
        })}
      </div>
    </div>
  )
}

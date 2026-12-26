import { useEffect, useState } from 'react'
import { Snowflake } from 'lucide-react'

import { buttonVariants } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import {
  isFestiveSeason,
  isSnowEnabled,
  prefersReducedMotion,
  setSnowEnabled,
} from './festive'

function SnowToggleButton() {
  const [visible, setVisible] = useState(false)
  const [on, setOn] = useState(true)

  useEffect(() => {
    if (!isFestiveSeason() || prefersReducedMotion()) return
    setOn(isSnowEnabled())
    setVisible(true)
  }, [])

  if (!visible) return null

  return (
    <span className="group/snow relative inline-flex">
      <button
        type="button"
        onClick={() => {
          setSnowEnabled(!on)
          setOn(!on)
        }}
        aria-pressed={on}
        aria-label={on ? 'Turn snow off' : 'Turn snow on'}
        aria-describedby="snow-tip"
        className={cn(
          buttonVariants({ variant: 'ghost', size: 'icon-sm' }),
          'shrink-0',
          on ? 'text-sky-500 dark:text-sky-300' : 'text-muted-foreground',
        )}
      >
        <Snowflake
          className={cn(
            'size-4 transition-transform duration-500 motion-reduce:transition-none',
            on && 'group-hover/snow:rotate-60',
          )}
          aria-hidden="true"
        />
      </button>

      {/* Styled tooltip: shows on hover and on keyboard focus. */}
      <span
        id="snow-tip"
        role="tooltip"
        className={cn(
          'bg-foreground text-background pointer-events-none absolute top-full right-0 z-50 mt-2.5 w-max max-w-56 rounded-lg px-3 py-2 shadow-lg',
          'invisible translate-y-1 opacity-0 transition-[opacity,translate,visibility] duration-150',
          'group-hover/snow:visible group-hover/snow:translate-y-0 group-hover/snow:opacity-100 group-hover/snow:delay-200',
          'group-has-[:focus-visible]/snow:visible group-has-[:focus-visible]/snow:translate-y-0 group-has-[:focus-visible]/snow:opacity-100',
          'motion-reduce:translate-y-0 motion-reduce:transition-none',
        )}
      >
        <span
          aria-hidden="true"
          className="bg-foreground absolute -top-1 right-3 size-2 rotate-45 rounded-[1px]"
        />
        <span className="flex items-center gap-1.5 text-xs font-medium">
          <span aria-hidden="true">❄</span>
          {on ? 'Snow is on' : 'Let it snow'}
        </span>
        <span className="mt-0.5 block font-mono text-[11px] leading-snug opacity-70">
          {on
            ? 'Click to stop it. Click the page for a flurry.'
            : 'Click to bring the snow back.'}
        </span>
      </span>
    </span>
  )
}

// Astro calls an island's top-level component as a plain function to detect
// its renderer, so keep hooks in an inner component (as ThemeToggle does) to
// avoid React "Invalid hook call" warnings during SSR.
export function SnowToggle() {
  return <SnowToggleButton />
}

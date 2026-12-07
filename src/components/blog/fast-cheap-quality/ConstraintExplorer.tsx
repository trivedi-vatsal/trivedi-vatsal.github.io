import { useRef } from 'react'
import { ConstraintList } from './ConstraintMatrix'
import { ConstraintPicker, VennDiagram } from './ConstraintVenn'

/** Venn and the full list of combinations, side by side on wide screens. */
export function ConstraintExplorer() {
  const panelRef = useRef<HTMLDivElement>(null)

  // Side by side the diagram is sticky and already in view; stacked, bring it back.
  function revealDiagram() {
    const panel = panelRef.current
    if (!panel) return
    const { top, bottom } = panel.getBoundingClientRect()
    if (top >= 0 && bottom <= window.innerHeight) return
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    panel.scrollIntoView({
      behavior: reduce ? 'auto' : 'smooth',
      block: 'start',
    })
  }

  return (
    <div className="not-prose my-8 grid gap-8 md:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] md:items-start">
      <figure
        ref={panelRef}
        className="m-0 scroll-mt-20 rounded-lg border p-4 md:sticky md:top-20"
      >
        <VennDiagram />
        <div className="mt-4">
          <ConstraintPicker />
        </div>
        <figcaption className="sr-only">
          Four overlapping circles: Fast, Cheap, Quality and Free. Choose
          constraints with the buttons or a row of the list to see which
          trade-off they land on.
        </figcaption>
      </figure>
      <ConstraintList onPick={revealDiagram} />
    </div>
  )
}

'use client'

import { useCallback, useRef, type ComponentProps } from 'react'
import ReactMarkdown from 'react-markdown'

import { cn } from '@/lib/utils'
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@/components/ui/collapsible'
import type { ChevronsUpDownIconHandle } from '@/components/chevrons-up-down-icon'
import { ChevronsUpDownIcon } from '@/components/chevrons-up-down-icon'
import { BriefcaseBusinessIcon } from 'lucide-react'

export type ExperiencePositionItemType = {
  /** Unique identifier for the position */
  id: string
  /** The job title or position name */
  title: string
  /**
   * Employment period of the position.
   * Use "MM.YYYY" or "YYYY" format. Omit `end` for current roles.
   */
  employmentPeriod: {
    /** Start date (e.g., "10.2022" or "2020"). */
    start: string
    /** End date; leave undefined for "Present". */
    end?: string
  }
  /** The type of employment (e.g., "Full-time", "Part-time", "Contract") */
  employmentType?: string
  /** A brief description of the position or responsibilities */
  description?: string
  /** An icon representing the position */
  icon?: React.ReactElement
  /** A list of skills associated with the position */
  skills?: string[]
  /** Indicates if the position details are expanded in the UI */
  isExpanded?: boolean
  /** Headline figures shown under the title, outside the collapsible. */
  stats?: ExperienceStat[]
  /** One line on where the figures come from, shown at the end of the details. */
  evidence?: string
}

export type ExperienceStat = {
  value: string
  label: string
}

export type ExperienceItemType = {
  /** Unique identifier for the experience item */
  id: string
  /** Name of the company where the experience was gained */
  companyName: string
  /** URL or path to the company's logo image */
  companyLogo?: string
  /** URL to the company's website. */
  companyWebsite?: string
  /**
   * List of positions held at the company
   * @fumadocsHref #experiencepositionitemtype
   * */
  positions: ExperiencePositionItemType[]
  /** Indicates if this is the user's current employer */
  isCurrentEmployer?: boolean
}

export type WorkExperienceProps = {
  className?: string
  /** @fumadocsHref #experienceitemtype */
  experiences: ExperienceItemType[]
}

export function WorkExperience({
  className,
  experiences,
}: WorkExperienceProps) {
  return (
    <div className={cn('bg-background text-foreground px-4', className)}>
      {experiences.map((experience) => (
        <ExperienceItem key={experience.id} experience={experience} />
      ))}
    </div>
  )
}

export type ExperienceItemProps = {
  experience: ExperienceItemType
}

export function ExperienceItem({ experience }: ExperienceItemProps) {
  return (
    <div className="border-border/70 space-y-4 border-t py-8">
      <div className="not-prose flex items-center gap-3">
        <div className="flex size-6 shrink-0 items-center justify-center">
          {experience.companyLogo ? (
            <img
              src={experience.companyLogo}
              alt={experience.companyName}
              className="size-6 rounded-full"
              aria-hidden
            />
          ) : (
            <span className="bg-muted-foreground/40 flex size-2 rounded-full" />
          )}
        </div>

        <h3 className="text-lg leading-snug font-semibold">
          {experience.companyWebsite ? (
            <a
              className="link"
              href={experience.companyWebsite}
              target="_blank"
              rel="noopener noreferrer"
            >
              {experience.companyName}
            </a>
          ) : (
            experience.companyName
          )}
        </h3>

        {experience.isCurrentEmployer && (
          <span className="relative flex items-center justify-center">
            <span
              aria-hidden="true"
              className="bg-primary absolute inline-flex size-3 animate-ping rounded-full opacity-50"
            />
            <span
              aria-hidden="true"
              className="bg-primary relative inline-flex size-2 rounded-full"
            />
            <span className="sr-only">Current employer</span>
          </span>
        )}
      </div>

      <div className="relative space-y-8">
        {experience.positions.map((position) => (
          <ExperiencePositionItem key={position.id} position={position} />
        ))}
      </div>
    </div>
  )
}

export type ExperiencePositionItemProps = {
  position: ExperiencePositionItemType
}

export function ExperiencePositionItem({
  position,
}: ExperiencePositionItemProps) {
  const chevronsUpDownIconRef = useRef<ChevronsUpDownIconHandle>(null)

  const handleOpenChange = useCallback((open: boolean) => {
    const controls = chevronsUpDownIconRef.current
    if (!controls) return

    if (open) {
      controls.startAnimation()
    } else {
      controls.stopAnimation()
    }
  }, [])

  const { start, end } = position.employmentPeriod
  const isOngoing = !end

  return (
    <Collapsible
      defaultOpen={position.isExpanded}
      onOpenChange={handleOpenChange}
      disabled={!position.description}
      asChild
    >
      <div className="last:before:bg-background relative last:before:absolute last:before:h-full last:before:w-4">
        <CollapsibleTrigger
          className={cn(
            'group/experience-position not-prose block w-full text-left select-none',
            'hover:before:bg-muted/30 relative before:absolute before:-top-1 before:-right-1 before:-bottom-1.5 before:left-7 before:rounded-lg',
            'data-disabled:before:content-none',
          )}
        >
          <div className="relative z-1 mb-1 flex items-start gap-3 text-base">
            <div
              className={cn(
                'flex size-6 shrink-0 items-center justify-center rounded-lg',
                'bg-muted text-muted-foreground',
                'border-muted-foreground/15 ring-line ring-offset-background border ring-1 ring-offset-1',
                "[&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
              )}
            >
              {position.icon ?? <BriefcaseBusinessIcon />}
            </div>

            <h4 className="text-foreground flex-1 font-medium text-balance">
              {position.title}
            </h4>

            <div className="text-muted-foreground shrink-0 group-disabled/experience-position:hidden [&_svg]:h-lh [&_svg]:w-4">
              <ChevronsUpDownIcon ref={chevronsUpDownIconRef} duration={0.15} />
            </div>
          </div>

          <dl className="text-muted-foreground relative z-1 flex items-center gap-2 pl-9 text-sm">
            {position.employmentType && (
              <div>
                <dt className="sr-only">Employment Type</dt>
                <dd>{position.employmentType}</dd>
              </div>
            )}

            {/* Divider is a border, not an element: <dl> may only contain dt, dd and div. */}
            <div
              className={
                position.employmentType
                  ? 'border-border border-l pl-2 leading-4'
                  : undefined
              }
            >
              <dt className="sr-only">Employment Period</dt>
              <dd className="flex items-center gap-0.5 tabular-nums">
                <span>{start}</span>
                <span className="font-mono">-</span>
                {isOngoing ? <span>Present</span> : <span>{end}</span>}
              </dd>
            </div>
          </dl>
        </CollapsibleTrigger>

        {Array.isArray(position.stats) && position.stats.length > 0 && (
          <dl className="not-prose grid grid-cols-2 gap-x-4 gap-y-3 pt-3 pl-9 sm:grid-cols-4">
            {position.stats.map((stat) => (
              <div
                key={stat.label}
                className="flex min-w-0 flex-col-reverse self-start"
              >
                <dt className="text-muted-foreground text-xs leading-snug">
                  {stat.label}
                </dt>
                <dd className="text-foreground text-lg leading-tight font-semibold tabular-nums">
                  {stat.value}
                </dd>
              </div>
            ))}
          </dl>
        )}

        <CollapsibleContent className="overflow-hidden">
          {position.description && (
            <Prose className="pt-2 pl-9">
              <ReactMarkdown>{position.description}</ReactMarkdown>
            </Prose>
          )}
          {position.evidence && (
            <p className="not-prose text-muted-foreground border-border/70 mt-4 ml-9 border-l-2 pl-3 font-mono text-[0.7rem] leading-relaxed">
              {position.evidence}
            </p>
          )}
        </CollapsibleContent>

        {Array.isArray(position.skills) && position.skills.length > 0 && (
          <ul className="not-prose flex flex-wrap gap-1.5 pt-3 pl-9">
            {position.skills.map((skill, index) => (
              <li key={index} className="flex">
                <Skill>{skill}</Skill>
              </li>
            ))}
          </ul>
        )}
      </div>
    </Collapsible>
  )
}

function Prose({ className, ...props }: ComponentProps<'div'>) {
  return (
    <div
      className={cn(
        'prose prose-ncdai prose-zinc dark:prose-invert max-w-none',
        className,
      )}
      {...props}
    />
  )
}

function Skill({ className, ...props }: ComponentProps<'span'>) {
  return (
    <span
      className={cn(
        'bg-muted/50 text-muted-foreground inline-flex items-center rounded-md border px-1.5 py-0.5 font-mono text-xs',
        className,
      )}
      {...props}
    />
  )
}

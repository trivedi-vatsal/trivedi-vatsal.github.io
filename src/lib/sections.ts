import { getCollection } from 'astro:content'
import { getAnswers } from './ama'
import { isListedPost } from './blog'
import { SECTION_PATHS } from './indexing'

/**
 * Entry counts for the optional sections. A section with no entries is left
 * out of the header and footer and marked noindex; src/lib/indexing.ts keeps
 * it out of the sitemap. It appears again as soon as it has an entry.
 */
export function getSectionCounts() {
  // The header and footer both ask on every page; count once per build.
  counts ??= Promise.all([
    getCollection('notes', isListedPost),
    getAnswers(),
    getCollection('sites', isListedPost),
  ]).then(([notes, ama, sites]) => ({
    notes: notes.length,
    ama: ama.length,
    sites: sites.length,
  }))
  return counts
}

let counts: Promise<{ notes: number; ama: number; sites: number }> | undefined

/** True unless `href` is an optional section that has no entries yet. */
export function isSectionVisible(
  href: string,
  counts: Awaited<ReturnType<typeof getSectionCounts>>,
): boolean {
  const entry = Object.entries(SECTION_PATHS).find(([, path]) => path === href)
  return !entry || counts[entry[0] as keyof typeof counts] > 0
}

// Which pages search engines should skip, decided in one place so the robots
// meta tags (set by pages) and the sitemap (built in astro.config.ts) agree.
// The sitemap side reads front matter from disk because astro.config.ts can't
// use astro:content.
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { slugifyTag } from './blog'

/** Tag pages listing fewer posts than this are noindex and left out of the sitemap. */
export const MIN_TAG_POSTS_TO_INDEX = 3

/** Pages that are never meant for search results. */
const ALWAYS_EXCLUDED = ['/favicon-source/']

/** Sections that only appear in navigation, search and the sitemap once they have entries. */
export const SECTION_PATHS = {
  notes: '/notes/',
  ama: '/ama/',
  sites: '/sites/',
} as const

type FrontMatter = {
  draft: boolean
  tags: string[]
  pubDate?: string
  updatedDate?: string
}

function readFrontMatter(file: string): FrontMatter | undefined {
  const match = readFileSync(file, 'utf8').match(/^---\r?\n([\s\S]*?)\r?\n---/)
  if (!match) return undefined
  const yaml = match[1]
  const scalar = (key: string) =>
    yaml
      .match(new RegExp(`^${key}:\\s*(.+?)\\s*$`, 'm'))?.[1]
      ?.replace(/^['"]|['"]$/g, '')
  const inline = yaml.match(/^tags:\s*\[(.*)\]\s*$/m)?.[1]
  const block = yaml.match(/^tags:\s*\r?\n((?:[ \t]+-[^\n]*\r?\n?)+)/m)?.[1]
  const tags = (inline ? inline.split(',') : block?.split('\n') ?? [])
    .map((t) =>
      t
        .replace(/^\s*-\s*/, '')
        .trim()
        .replace(/^['"]|['"]$/g, ''),
    )
    .filter(Boolean)
  return {
    draft: /^draft:\s*true\s*$/m.test(yaml),
    tags,
    pubDate: scalar('pubDate'),
    updatedDate: scalar('updatedDate'),
  }
}

function listEntries(dir: string): { id: string; data: FrontMatter }[] {
  if (!existsSync(dir)) return []
  return readdirSync(dir, { recursive: true, encoding: 'utf8' })
    .filter((f) => /\.mdx?$/.test(f))
    .map((f) => ({
      id: f.replace(/\.mdx?$/, ''),
      data: readFrontMatter(join(dir, f)),
    }))
    .filter((e): e is { id: string; data: FrontMatter } =>
      Boolean(e.data && !e.data.draft),
    )
}

/**
 * Paths to leave out of the sitemap, plus last-modified dates for posts.
 * If a post's tags can't be read, its tag pages stay in the sitemap.
 */
export function sitemapIndexing(contentDir: URL) {
  const root = fileURLToPath(contentDir)
  const excluded = new Set<string>(ALWAYS_EXCLUDED)

  for (const [collection, path] of Object.entries(SECTION_PATHS)) {
    if (listEntries(join(root, collection)).length === 0) excluded.add(path)
  }

  const posts = listEntries(join(root, 'blog'))
  const tagCounts = new Map<string, number>()
  const lastmod = new Map<string, string>()
  for (const post of posts) {
    for (const slug of new Set(post.data.tags.map(slugifyTag))) {
      tagCounts.set(slug, (tagCounts.get(slug) ?? 0) + 1)
    }
    const date = post.data.updatedDate ?? post.data.pubDate
    if (date && !Number.isNaN(Date.parse(date))) {
      lastmod.set(`/blog/${post.id}/`, new Date(date).toISOString())
    }
  }
  for (const [slug, count] of tagCounts) {
    if (count < MIN_TAG_POSTS_TO_INDEX) excluded.add(`/blog/tags/${slug}/`)
  }

  return { excluded, lastmod }
}

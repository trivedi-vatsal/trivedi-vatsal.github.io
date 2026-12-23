// /llms.txt: a short, plain-text map of the site for AI assistants
// (https://llmstxt.org). Built from the same data as the pages.
import type { APIRoute } from 'astro'
import { getCollection } from 'astro:content'
import { isListedPost } from '../lib/blog'
import {
  ABOUT,
  BLOG,
  EXPERIMENTS_PAGE,
  LINKS,
  SITE,
  WORK,
} from '../lib/constants'
import { EXPERIMENTS } from '../lib/portfolio'
import { resume } from '../lib/resume'

export const GET: APIRoute = async ({ site }) => {
  const base = site ?? new URL('https://vatsal.xyz')
  const url = (path: string) => new URL(path, base).href

  const posts = (await getCollection('blog', isListedPost)).sort(
    (a, b) => b.data.pubDate.valueOf() - a.data.pubDate.valueOf(),
  )

  const lines = [
    `# ${SITE.AUTHOR}`,
    '',
    `> ${SITE.DESCRIPTION}`,
    '',
    resume.basics.summary,
    '',
    '## About',
    '',
    `- [About](${url('/about/')}): ${ABOUT.DESCRIPTION}`,
    `- [Work history](${url('/work/')}): ${WORK.DESCRIPTION}`,
    `- [Résumé](${LINKS.resume})`,
    '',
    `## ${EXPERIMENTS_PAGE.TITLE}`,
    '',
    `${EXPERIMENTS_PAGE.DESCRIPTION}`,
    '',
    ...EXPERIMENTS.map(
      (e) => `- [${e.title}](${url(`/experiments/${e.slug}/`)}): ${e.blurb}`,
    ),
    '',
    `## ${BLOG.TITLE}`,
    '',
    ...posts.map(
      (post) =>
        `- [${post.data.title}](${url(`/blog/${post.id}/`)}): ${post.data.description}`,
    ),
    '',
    '## Elsewhere',
    '',
    `- [GitHub](${LINKS.github})`,
    `- [LinkedIn](${LINKS.linkedin})`,
    `- [dev.to](${LINKS.devto})`,
    '',
  ]

  return new Response(lines.join('\n'), {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  })
}

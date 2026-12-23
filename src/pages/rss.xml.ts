import rss from '@astrojs/rss'
import type { APIRoute } from 'astro'
import { getCollection, type CollectionEntry } from 'astro:content'
import { SITE } from '../lib/constants'

type BlogPost = CollectionEntry<'blog'>

export const GET: APIRoute = async (context) => {
  const posts = (
    await getCollection('blog', ({ data }: BlogPost) => !data.draft)
  ).sort(
    (a: BlogPost, b: BlogPost) =>
      b.data.pubDate.valueOf() - a.data.pubDate.valueOf(),
  )

  const site = context.site ?? new URL('https://vatsal.xyz')
  const feedUrl = new URL('/rss.xml', site).href
  const lastUpdate = posts
    .map((post) => post.data.updatedDate ?? post.data.pubDate)
    .reduce((a, b) => (b > a ? b : a), new Date(0))

  return rss({
    title: SITE.TITLE,
    description: SITE.DESCRIPTION,
    site,
    xmlns: {
      atom: 'http://www.w3.org/2005/Atom',
      dc: 'http://purl.org/dc/elements/1.1/',
    },
    customData: [
      `<atom:link href="${feedUrl}" rel="self" type="application/rss+xml"/>`,
      '<language>en</language>',
      posts.length
        ? `<lastBuildDate>${lastUpdate.toUTCString()}</lastBuildDate>`
        : '',
    ].join(''),
    items: posts.map((post: BlogPost) => ({
      title: post.data.title,
      pubDate: post.data.pubDate,
      description: post.data.description,
      link: `/blog/${post.id}/`,
      // RSS <author> must be an email address; dc:creator takes a name.
      customData: `<dc:creator>${post.data.author ?? SITE.AUTHOR}</dc:creator>`,
    })),
  })
}

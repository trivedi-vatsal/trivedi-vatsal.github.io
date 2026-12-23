import { defineConfig } from 'astro/config'
import react from '@astrojs/react'
import mdx from '@astrojs/mdx'
import sitemap from '@astrojs/sitemap'
import robotsTxt from 'astro-robots-txt'
import tailwindcss from '@tailwindcss/vite'
import { rehypeMermaidPre } from './src/lib/rehype-mermaid-pre'
import { rehypeLinksNewTab } from './src/lib/rehype-links-new-tab'
import { sitemapIndexing } from './src/lib/indexing'

const indexing = sitemapIndexing(new URL('./src/content/', import.meta.url))

// https://astro.build/config
export default defineConfig({
  site: 'https://vatsal.xyz',
  integrations: [
    react(),
    mdx(),
    sitemap({
      filter: (page) => {
        const path = new URL(page).pathname
        return !path.startsWith('/go/') && !indexing.excluded.has(path)
      },
      serialize: (item) => {
        const lastmod = indexing.lastmod.get(new URL(item.url).pathname)
        return lastmod ? { ...item, lastmod } : item
      },
    }),
    robotsTxt(),
  ],
  markdown: {
    syntaxHighlight: {
      type: 'shiki',
      excludeLangs: ['mermaid'],
    },
    rehypePlugins: [rehypeMermaidPre, rehypeLinksNewTab],
  },
  vite: {
    plugins: [tailwindcss()],
    optimizeDeps: {
      include: ['mermaid'],
    },
  },
})

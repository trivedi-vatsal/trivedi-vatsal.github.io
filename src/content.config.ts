import { defineCollection } from 'astro:content'
import { z } from 'astro/zod'
import { glob } from 'astro/loaders'
import { validAnswerDates, validWebUrl } from './lib/discovery'
import {
  NOTE_STATUSES,
  NOTE_TYPES,
  type NoteStatus,
  type NoteType,
} from './lib/notes'

const blog = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/blog' }),
  schema: z.object({
    title: z.string(),
    description: z.string(),
    pubDate: z.coerce.date(),
    updatedDate: z.coerce.date().optional(),
    draft: z.boolean().default(false),
    tags: z.array(z.string()).default([]),
    /** Defaults to SITE.AUTHOR. */
    author: z.string().optional(),
    /** Shorter title for search results and the browser tab; the page keeps `title`. */
    seoTitle: z.string().optional(),
    heroImage: z.string().optional(),
    heroAlt: z.string().optional(),
    series: z
      .object({
        slug: z.string(),
        title: z.string(),
        part: z.number().int().positive(),
        description: z.string().optional(),
      })
      .optional(),
  }),
})

const notes = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/notes' }),
  schema: z.object({
    date: z.coerce.date(),
    type: z
      .enum(Object.keys(NOTE_TYPES) as [NoteType, ...NoteType[]])
      .default('thought'),
    /** Name of the thing: movie, article, video… */
    title: z.string().optional(),
    link: z
      .url()
      .refine((u) => /^https?:\/\//.test(u), 'link must be http(s)')
      .optional(),
    rating: z.number().int().min(1).max(5).optional(),
    /** queued = want to watch/read (antilibrary). */
    status: z
      .enum(Object.keys(NOTE_STATUSES) as [NoteStatus, ...NoteStatus[]])
      .default('done'),
    tags: z.array(z.string()).default([]),
    /** Poster/cover/thumbnail URL or /public path. YouTube links get one automatically. */
    image: z.string().optional(),
    draft: z.boolean().default(false),
  }),
})

const ama = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/ama' }),
  schema: z
    .object({
      question: z.string().trim().min(1),
      description: z.string().trim().min(1),
      askedDate: z.coerce.date(),
      answeredDate: z.coerce.date(),
      updatedDate: z.coerce.date().optional(),
      draft: z.boolean().default(false),
    })
    .refine((entry) => validAnswerDates(entry.askedDate, entry.answeredDate), {
      message: 'answeredDate must not precede askedDate',
      path: ['answeredDate'],
    })
    .refine(
      (entry) => !entry.updatedDate || entry.updatedDate >= entry.answeredDate,
      {
        message: 'updatedDate must not precede answeredDate',
        path: ['updatedDate'],
      },
    ),
})

const sites = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/sites' }),
  schema: z
    .object({
      title: z.string().trim().min(1),
      url: z.url().refine(validWebUrl, 'url must be http(s)'),
      description: z.string().trim().min(1),
      addedDate: z.coerce.date(),
      tags: z.array(z.string().trim().min(1)).default([]),
      image: z
        .string()
        .refine(
          (value) => /^\/(?!\/)/.test(value) || validWebUrl(value),
          'image must be a local absolute path or http(s) URL',
        )
        .optional(),
      imageAlt: z.string().trim().min(1).optional(),
      draft: z.boolean().default(false),
    })
    .refine((entry) => !entry.image || Boolean(entry.imageAlt), {
      message: 'imageAlt is required for a screenshot',
      path: ['imageAlt'],
    }),
})

export const collections = { blog, notes, ama, sites }

import { EXPERIENCE, LINKS, SITE, STUDIES } from './constants'
import { resume } from './resume'

/** Search results show about 60 characters of a title. */
const MAX_TITLE_LENGTH = 60

export function formatPageTitle(title?: string, useTemplate = true): string {
  if (!title) return SITE.TITLE
  if (!useTemplate || title.includes(SITE.TITLE)) return title
  const full = `${title} | ${SITE.TITLE}`
  return full.length <= MAX_TITLE_LENGTH ? full : title
}

function originFrom(siteUrl: URL | string): string {
  return String(siteUrl).replace(/\/$/, '')
}

const currentRole = EXPERIENCE.find((job) => job.current)

/** Focus areas from resume.json, used as knowsAbout. */
const KNOWS_ABOUT = String(resume.basics.focusAreas ?? '')
  .split('·')
  .map((area) => area.trim())
  .filter(Boolean)

export function siteGraphJsonLd(siteUrl: URL | string) {
  const origin = originFrom(siteUrl)
  const personId = `${origin}/#person`

  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebSite',
        '@id': `${origin}/#website`,
        url: `${origin}/`,
        name: SITE.TITLE,
        description: SITE.DESCRIPTION,
        inLanguage: 'en',
        publisher: { '@id': personId },
      },
      {
        '@type': 'Person',
        '@id': personId,
        name: SITE.AUTHOR,
        alternateName: SITE.HANDLE,
        url: `${origin}/`,
        description: SITE.DESCRIPTION,
        image: resume.basics.image,
        jobTitle: currentRole?.position ?? 'Principal Engineer',
        ...(currentRole && {
          worksFor: { '@type': 'Organization', name: currentRole.company },
        }),
        homeLocation: {
          '@type': 'Place',
          name: 'Bengaluru, India',
          address: {
            '@type': 'PostalAddress',
            addressLocality: 'Bengaluru',
            addressCountry: 'IN',
          },
        },
        alumniOf: STUDIES.map((study) => ({
          '@type': 'CollegeOrUniversity',
          name: study.institution,
          url: study.link,
        })),
        ...(KNOWS_ABOUT.length && { knowsAbout: KNOWS_ABOUT }),
        sameAs: [
          LINKS.github,
          LINKS.linkedin,
          LINKS.instagram,
          LINKS.behance,
          LINKS.dribbble,
          LINKS.devto,
        ],
      },
    ],
  }
}

/** Marks a page (the About page) as the main page about the site's Person. */
export function profilePageJsonLd(siteUrl: URL | string, pageUrl: string) {
  const origin = originFrom(siteUrl)
  return {
    '@context': 'https://schema.org',
    '@type': 'ProfilePage',
    '@id': `${pageUrl}#profile`,
    url: pageUrl,
    mainEntity: { '@id': `${origin}/#person` },
    isPartOf: { '@id': `${origin}/#website` },
  }
}

export function blogPostingJsonLd(options: {
  siteUrl: URL | string
  title: string
  description: string
  url: string
  datePublished: Date
  dateModified: Date
  author: string
  image?: string
}) {
  const personId = `${originFrom(options.siteUrl)}/#person`

  return {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline: options.title,
    description: options.description,
    datePublished: options.datePublished.toISOString(),
    dateModified: options.dateModified.toISOString(),
    image: options.image,
    author: {
      '@type': 'Person',
      '@id': personId,
      name: options.author,
    },
    publisher: { '@id': personId },
    mainEntityOfPage: {
      '@type': 'WebPage',
      '@id': options.url,
    },
  }
}

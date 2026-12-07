/** Stable ordering shared by lists, answer navigation, and generated images. */
export function newestFirst<T extends { id: string }>(
  entries: T[],
  date: (entry: T) => Date,
  name: (entry: T) => string = (entry) => entry.id,
): T[] {
  return [...entries].sort(
    (a, b) =>
      date(b).valueOf() - date(a).valueOf() ||
      name(a).localeCompare(name(b)) ||
      a.id.localeCompare(b.id),
  )
}

export function matchesSite(
  text: string,
  tags: string[],
  query: string,
  tag: string,
): boolean {
  return (
    (!tag || tags.includes(tag)) &&
    text.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase())
  )
}

export function validAnswerDates(asked: Date, answered: Date): boolean {
  return (
    Number.isFinite(asked.valueOf()) &&
    Number.isFinite(answered.valueOf()) &&
    answered >= asked
  )
}

export function validWebUrl(value: string): boolean {
  try {
    return ['http:', 'https:'].includes(new URL(value).protocol)
  } catch {
    return false
  }
}

export function hasAnswer(body?: string): boolean {
  return Boolean(body?.replace(/<!--[\s\S]*?-->/g, '').trim())
}

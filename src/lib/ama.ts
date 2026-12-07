import { getCollection } from 'astro:content'
import { isListedPost } from './blog'
import { hasAnswer, newestFirst } from './discovery'

export async function getAnswers() {
  const answers = await getCollection('ama', isListedPost)
  for (const answer of answers) {
    if (!answer.data.draft && !hasAnswer(answer.body)) {
      throw new Error(`AMA ${answer.id}: published answers must have a body`)
    }
  }
  return newestFirst(answers, (answer) => answer.data.answeredDate)
}

export function amaDate(date: Date): string {
  return date.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  })
}

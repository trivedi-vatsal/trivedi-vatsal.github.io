import assert from 'node:assert/strict'
import {
  newestFirst,
  matchesSite,
  validAnswerDates,
  validWebUrl,
  hasAnswer,
} from '../src/lib/discovery.ts'
const entries = [
  { id: 'b', title: 'Alpha', date: new Date('2026-11-25') },
  { id: 'a', title: 'Alpha', date: new Date('2026-11-25') },
  { id: 'c', title: 'Old', date: new Date('2026-11-24') },
]
assert.deepEqual(
  newestFirst(entries, (e) => e.date).map((e) => e.id),
  ['a', 'b', 'c'],
)
assert.equal(entries[0].id, 'b', 'sorting must not mutate input')
assert.deepEqual(
  newestFirst([], (e) => e.date),
  [],
)
assert.equal(
  matchesSite('Studio example.com Design', ['Design'], '  STUDIO  ', 'Design'),
  true,
)
assert.equal(
  matchesSite('Studio example.com Design', ['Design'], 'example.com', ''),
  true,
)
assert.equal(matchesSite('Studio', ['Design'], '   ', ''), true)
assert.equal(matchesSite('Studio', ['Design'], 'Studio', 'Code'), false)
assert.equal(matchesSite('Studio', [], '<script>', ''), false)
assert.equal(
  validAnswerDates(new Date('2026-11-24'), new Date('2026-11-25')),
  true,
)
assert.equal(
  validAnswerDates(new Date('2026-11-25'), new Date('2026-11-24')),
  false,
)
assert.equal(validAnswerDates(new Date('invalid'), new Date()), false)
assert.equal(validAnswerDates(new Date(), new Date('invalid')), false)
for (const url of [
  'javascript:alert(1)',
  'data:text/plain,hello',
  'ftp://example.com',
  '/relative',
  'bad',
])
  assert.equal(validWebUrl(url), false)
assert.equal(validWebUrl('https://example.com/a?q=1'), true)
assert.equal(validWebUrl('http://example.com'), true)
assert.equal(hasAnswer('  <!-- editor note -->  '), false)
assert.equal(hasAnswer(), false)
assert.equal(hasAnswer('A real answer.'), true)
console.log('Discovery checks passed')

// Exercise the actual gallery script with a small DOM harness, without a browser dependency.
const { readFileSync } = await import('node:fs')
const { runInNewContext } = await import('node:vm')
const { default: ts } = await import('typescript')
class Element {
  constructor(dataset = {}) {
    this.dataset = dataset
    this.hidden = false
    this.value = ''
    this.textContent = ''
    this.listeners = new Map()
    this.attributes = {}
  }
  addEventListener(type, fn) {
    const listeners = this.listeners.get(type) ?? []
    listeners.push(fn)
    this.listeners.set(type, listeners)
  }
  dispatch(type, event = {}) {
    for (const fn of this.listeners.get(type) ?? []) fn(event)
  }
  setAttribute(name, value) {
    this.attributes[name] = value
  }
  focus() {
    this.focused = true
  }
}
const input = new Element()
const reset = new Element()
const count = new Element()
const empty = new Element()
const controls = new Element()
const buttons = ['', 'Design', 'Code'].map(
  (tag) => new Element({ siteTag: tag }),
)
const cards = [
  new Element({
    siteText: 'Studio example.com Design',
    siteTags: '["Design"]',
  }),
  new Element({ siteText: 'Compiler code.example Code', siteTags: '["Code"]' }),
]
const topic = new Element({ siteTopic: 'Code' })
const brokenImage = new Element()
brokenImage.complete = true
brokenImage.naturalWidth = 0
const single = {
  '[data-site-search]': input,
  '[data-site-count]': count,
  '[data-site-empty]': empty,
  '[data-site-reset]': reset,
  '[data-site-controls]': controls,
}
const multiple = {
  '[data-site-tag]': buttons,
  '[data-site-card]': cards,
  '[data-site-topic]': [topic],
  '[data-site-image]': [brokenImage],
}
const root = new Element()
root.querySelector = (selector) => single[selector]
root.querySelectorAll = (selector) => multiple[selector]
const document = new Element()
document.querySelector = () => root
const location = {
  href: 'https://vatsal.xyz/sites/?q=STUDIO&tag=Design',
  search: '?q=STUDIO&tag=Design',
}
const history = {
  state: { preserved: true },
  replaceState(state, _, url) {
    this.state = state
    location.href = String(url)
  },
}
const source = readFileSync(
  new URL('../src/pages/sites.astro', import.meta.url),
  'utf8',
)
  .split('<script>')[1]
  .split('</script>')[0]
  .replace(/import\s+\{\s*matchesSite\s*\}\s+from\s+['"][^'"]+['"]\s*/, '')
const compiled = ts.transpile(source, {
  target: ts.ScriptTarget.ES2022,
  module: ts.ModuleKind.None,
})
runInNewContext(compiled, {
  document,
  location,
  history,
  URL,
  URLSearchParams,
  matchesSite,
})
document.dispatch('astro:page-load')
assert.deepEqual(
  cards.map((card) => card.hidden),
  [false, true],
)
assert.equal(count.textContent, '1 site')
assert.equal(buttons[1].attributes['aria-pressed'], 'true')
assert.equal(brokenImage.hidden, true)
assert.equal(history.state.preserved, true)
input.value = '<script>'
input.dispatch('input')
assert.equal(empty.hidden, false)
assert.equal(count.textContent, '0 sites')
reset.dispatch('click')
assert.deepEqual(
  cards.map((card) => card.hidden),
  [false, false],
)
assert.equal(empty.hidden, true)
assert.equal(input.focused, true)
assert.equal(new URL(location.href).search, '')
let prevented = false
topic.dispatch('click', {
  preventDefault() {
    prevented = true
  },
})
assert.equal(prevented, true)
assert.deepEqual(
  cards.map((card) => card.hidden),
  [true, false],
)
assert.equal(new URL(location.href).searchParams.get('tag'), 'Code')
prevented = false
topic.dispatch('click', {
  metaKey: true,
  preventDefault() {
    prevented = true
  },
})
assert.equal(prevented, false, 'modified clicks keep native link behavior')
document.dispatch('astro:page-load')
assert.equal(
  input.listeners.get('input').length,
  1,
  'repeat page-load must not duplicate listeners',
)
root.dataset = {}
location.search = '?tag=unknown&q=compiler'
document.dispatch('astro:page-load')
assert.deepEqual(
  cards.map((card) => card.hidden),
  [true, false],
)
assert.equal(buttons[0].attributes['aria-pressed'], 'true')
assert.equal(new URL(location.href).searchParams.has('tag'), false)
console.log(
  'Gallery script checks passed: query restore, combined filters, reset, no results, image fallback, and lifecycle',
)

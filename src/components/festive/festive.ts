// Holiday season window: Dec 1 – Jan 15, checked in the visitor's browser so
// the effects switch off on their own without a rebuild.
export function isFestiveSeason(now = new Date()) {
  const month = now.getMonth()
  const day = now.getDate()
  return (month === 11 && day >= 1) || (month === 0 && day <= 15)
}

export const SNOW_STORAGE_KEY = 'snow'
export const SNOW_EVENT = 'snow-change'

export function isSnowEnabled() {
  try {
    return localStorage.getItem(SNOW_STORAGE_KEY) !== 'off'
  } catch {
    return true
  }
}

export function setSnowEnabled(on: boolean) {
  try {
    localStorage.setItem(SNOW_STORAGE_KEY, on ? 'on' : 'off')
  } catch {
    // storage blocked: the toggle still works for this page view
  }
  window.dispatchEvent(new CustomEvent(SNOW_EVENT, { detail: on }))
}

export function prefersReducedMotion() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

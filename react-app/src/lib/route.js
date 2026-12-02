import { useSyncExternalStore } from 'react'

/**
 * The app's one bit of routing: which part is open, by the URL's path.
 * `/atlas` and below open the Atlas; `/habitat` and below the Habitat; everything else is Explore and the
 * Studies, which keep their own state as before. Browser back and forward
 * work, and every Atlas page can be opened directly (Firebase Hosting and
 * Vite both serve index.html for any path).
 */

const listeners = new Set()
const notify = () => listeners.forEach((listener) => listener())

if (typeof window !== 'undefined') window.addEventListener('popstate', notify)

/** Go to a path, as a new history entry (or replacing the current one). */
export function navigate(path, { state = null, replace = false } = {}) {
  if (replace) window.history.replaceState(state, '', path)
  else window.history.pushState(state, '', path)
  notify()
}

/** The current path, kept up to date. */
export function usePath() {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    () => window.location.pathname,
  )
}

/** Whether a path is the Habitat: `/habitat` (the featured one, FEATURED in lib/habitat.js), and each space at `/habitat/<key>` (v0, a … m3s). */
export const isHabitat = (path) => path === '/habitat' || path.startsWith('/habitat/')

/** The Habitat's own route, where the site's navigation leads: it opens the featured space. */
export const HABITAT_PATH = '/habitat'

/**
 * A link's click, made soft (no page load) unless it asks for a new tab or
 * window; `to` is a path, or a function that navigates itself.
 */
export function softLink(to) {
  return (event) => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
    event.preventDefault()
    if (typeof to === 'function') to()
    else navigate(to)
  }
}

/**
 * Which of Study 28's variants a path is: '28a' (the refinement,
 * docs/28a-morphology-refinement.md), '28b' (the expressive exploration,
 * docs/28b-expressive-morphology.md), '28c' (the focused exploration,
 * docs/28c-focused-morphology.md), '28d' (reference-directed,
 * docs/28d-reference-morphology.md), '28e' (gathered and airy,
 * docs/28e-gathered-and-airy.md), or null.
 */
export const morphologyVariant = (path) => (['28a', '28b', '28c', '28d', '28e', '28f', '28g', '28h', '28i', '28j', '28k'].find((v) => path === `/study/${v}` || path.startsWith(`/study/${v}/`)) ?? null)

/** Whether a path is Study 28, the morphology range, or one of its variants (their own page; docs/28-morphology-range.md). */
export const isMorphologyStudy = (path) => path === '/study/28' || path.startsWith('/study/28/') || morphologyVariant(path) !== null

/** Whether a path is Study 36, the mature Core (its own page; docs/36-core-mature.md). */
export const isCoreStudy = (path) => path === '/study/core' || path.startsWith('/study/core/')

/** Whether a path is Study A, one sculptural surface (its own page; lib/surfaceBand.js). */
export const isSurfaceStudy = (path) => path === '/study/surface' || path.startsWith('/study/surface/')

/** Whether a path is Study B, the optical material on simple test pieces (its own page; lib/opticsMaterial.js). */
export const isOpticsStudy = (path) => path === '/study/optics' || path.startsWith('/study/optics/')

/** Whether a path is Study 37, mature Cores composed from Studies A and B (its own page; lib/coreComposition.js). */
export const isComposedStudy = (path) => path === '/study/composed' || path.startsWith('/study/composed/')

/** Whether a path is Study 38, the control: Study 36's Folded against Study 37, in both glasses (lib/controlStudy.js). */
export const isControlStudy = (path) => path === '/study/control' || path.startsWith('/study/control/')

/** Whether a path belongs to the Atlas. */
export const isAtlas = (path) => path === '/atlas' || path.startsWith('/atlas/')

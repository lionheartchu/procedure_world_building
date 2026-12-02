import { Suspense, lazy, useEffect, useState } from 'react'
import { isAtlas, isComposedStudy, isControlStudy, isCoreStudy, isHabitat, isMorphologyStudy, isOpticsStudy, isSurfaceStudy, morphologyVariant, usePath } from './lib/route'

// Explore and the Studies (the 3D app) and the Atlas (editorial pages) load
// separately, so the Atlas never loads the scene, and Explore never loads the
// Atlas.
const App = lazy(() => import('./App.jsx'))
const Atlas = lazy(() => import('./atlas/Atlas.jsx'))
// The Habitat: the curated world in first person, on its own page.
const Habitat = lazy(() => import('./Habitat.jsx'))
// Study 28: four colonies from one generator, side by side (its own page).
const MorphologyStudy = lazy(() => import('./MorphologyStudy.jsx'))
// Study 36: the mature Core (its own page).
const CoreStudy = lazy(() => import('./CoreStudy.jsx'))
// Study A: one sculptural surface; Study B: the optical material (each its own page).
const SurfaceStudy = lazy(() => import('./SurfaceStudy.jsx'))
const OpticsStudy = lazy(() => import('./OpticsStudy.jsx'))
// Study 37: mature Cores composed from the two (its own page).
const ComposedStudy = lazy(() => import('./ComposedStudy.jsx'))
// Study 38: the control, Study 36's Folded against Study 37 in both glasses (its own page).
const ControlStudy = lazy(() => import('./ControlStudy.jsx'))

/**
 * A Habitat builds its world, and the history before arrival, as it first
 * renders, which holds the page for a few seconds. The page left behind goes
 * first (its canvas freed) and a frame of the site's dark ground is shown, so
 * the wait reads as arriving, as it does when the Habitat is opened directly,
 * rather than as a click that did nothing.
 */
function Arriving({ children }) {
  const [ready, setReady] = useState(false)
  useEffect(() => {
    let second = 0
    const first = requestAnimationFrame(() => {
      second = requestAnimationFrame(() => setReady(true))
    })
    return () => {
      cancelAnimationFrame(first)
      cancelAnimationFrame(second)
    }
  }, [])
  return ready ? children : null
}

export default function Root() {
  const path = usePath()
  // Each Habitat is its own page: a new one replaces the last whole (its
  // world, simulation and canvas), so two never run at once.
  return (
    <Suspense fallback={null}>
      {isAtlas(path) ? (
        <Atlas path={path} />
      ) : isCoreStudy(path) ? (
        <Arriving key={path}>
          <CoreStudy />
        </Arriving>
      ) : isSurfaceStudy(path) ? (
        <Arriving key={path}>
          <SurfaceStudy />
        </Arriving>
      ) : isControlStudy(path) ? (
        <Arriving key={path}>
          <ControlStudy />
        </Arriving>
      ) : isComposedStudy(path) ? (
        <Arriving key={path}>
          <ComposedStudy />
        </Arriving>
      ) : isOpticsStudy(path) ? (
        <Arriving key={path}>
          <OpticsStudy />
        </Arriving>
      ) : isMorphologyStudy(path) ? (
        <Arriving key={path}>
          <MorphologyStudy variant={morphologyVariant(path)} />
        </Arriving>
      ) : isHabitat(path) ? (
        <Arriving key={path}>
          <Habitat />
        </Arriving>
      ) : (
        <App />
      )}
    </Suspense>
  )
}

import { Component, lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react'
import { FileCheck2, PackageCheck, Radio, ShieldCheck } from 'lucide-react'
import HeroWidget from './HeroWidget.jsx'

const TruckScene = lazy(() => import('./TruckScene.jsx'))

class SceneErrorBoundary extends Component {
  state = { hasError: false }

  static getDerivedStateFromError() {
    return { hasError: true }
  }

  componentDidCatch(error) {
    console.error('The Ryno truck scene could not be rendered.', error)
  }

  render() {
    return this.state.hasError ? this.props.fallback : this.props.children
  }
}

function ScenePlaceholder() {
  return <div className="hero-3d-placeholder" />
}

function HeroTruckScene() {
  const slotRef = useRef(null)
  // The hero is visible on initial page load, so start loading the scene immediately.
  // IntersectionObserver still pauses rendering when the hero leaves the viewport.
  const [isVisible, setIsVisible] = useState(true)
  const [hasBeenVisible, setHasBeenVisible] = useState(true)
  const [hasContextError, setHasContextError] = useState(false)
  const handleContextLost = useCallback(() => setHasContextError(true), [])

  useEffect(() => {
    const slot = slotRef.current
    if (!slot) return undefined
    if (typeof IntersectionObserver === 'undefined') {
      setIsVisible(true)
      setHasBeenVisible(true)
      return undefined
    }

    const observer = new IntersectionObserver(([entry]) => {
      setIsVisible(entry.isIntersecting)
      if (entry.isIntersecting) setHasBeenVisible(true)
    })
    observer.observe(slot)

    return () => observer.disconnect()
  }, [])

  return (
    <div className="hero-3d" ref={slotRef} aria-hidden="true">
      {hasContextError || !hasBeenVisible ? (
        <ScenePlaceholder />
      ) : (
        <SceneErrorBoundary fallback={<ScenePlaceholder />}>
          <Suspense fallback={<ScenePlaceholder />}>
            <TruckScene isVisible={isVisible} onContextLost={handleContextLost} />
          </Suspense>
        </SceneErrorBoundary>
      )}
    </div>
  )
}

const trustBadges = [
  { label: 'ISO 9001:2015', Icon: ShieldCheck },
  { label: 'GPS / telematics', Icon: Radio },
  { label: 'Cargo cover available', Icon: PackageCheck },
  { label: 'GST and e-way bill ready', Icon: FileCheck2 },
]

function Hero() {
  return (
    <section className="section section-dark hero-section" id="top" aria-labelledby="hero-title">
      <div className="container hero-grid">
        <HeroTruckScene />
        <div className="hero-content">
          <p className="eyebrow">Logistics that keeps you moving</p>
          <h1 className="hero-title" id="hero-title">
            Move freight across India
          </h1>
          <p className="hero-subtitle">
            From first-mile pickup to proof of delivery, manage every consignment
            in one place.
          </p>
          <HeroWidget />
          <ul className="trust-badges" aria-label="Ryno service credentials">
            {trustBadges.map(({ label, Icon }) => (
              <li key={label}>
                <Icon size={16} aria-hidden="true" />
                <span>{label}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  )
}

export default Hero

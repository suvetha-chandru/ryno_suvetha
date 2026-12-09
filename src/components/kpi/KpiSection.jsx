import { useState } from 'react'
import { regionOptions, rangeOptions, getKpis } from '../../data/kpis.js'
import Section from '../ui/Section.jsx'
import Reveal from '../ui/Reveal.jsx'
import KpiFilters from './KpiFilters.jsx'
import KpiCard from './KpiCard.jsx'
import MiniKpi from './MiniKpi.jsx'

function KpiSection() {
  const [range, setRange] = useState('30d')
  const [region, setRegion] = useState('all')
  const [announcement, setAnnouncement] = useState('')
  const kpis = getKpis(range, region)
  const headlineKpis = kpis.slice(0, 4)
  const secondaryKpis = kpis.slice(4)

  function announceFilters(nextRange, nextRegion) {
    const rangeLabel = rangeOptions.find((option) => option.id === nextRange)?.label || nextRange
    const regionLabel = regionOptions.find((option) => option.id === nextRegion)?.label || nextRegion
    setAnnouncement(`Showing ${rangeLabel}, ${regionLabel} region`)
  }

  function handleRangeChange(nextRange) {
    setRange(nextRange)
    announceFilters(nextRange, region)
  }

  function handleRegionChange(nextRegion) {
    setRegion(nextRegion)
    announceFilters(range, nextRegion)
  }

  return (
    <Section
      id="performance"
      tone="dark"
      className="kpi-section"
      headingLevel="h1"
      eyebrow="Network performance"
      title={<>Performance you can measure <span className="status-chip is-in-transit sample-data-chip">Sample data</span></>}
      subtitle="A transparent view of delivery speed, service quality and fleet productivity across India."
    >
      <KpiFilters
        range={range}
        region={region}
        onRangeChange={handleRangeChange}
        onRegionChange={handleRegionChange}
      />
      <p className="sr-only" aria-live="polite" aria-atomic="true">{announcement}</p>

      <div className="kpi-headline-grid">
        {headlineKpis.map((kpi, index) => (
          <Reveal key={kpi.id} className="kpi-reveal" delay={index * 0.07} y={16}>
            <KpiCard kpi={kpi} />
          </Reveal>
        ))}
      </div>

      <div className="kpi-subsection-heading kpi-secondary-heading">
        <div>
          <p className="kpi-section-kicker">Service quality and efficiency</p>
          <h3>More ways we measure the mile</h3>
        </div>
      </div>
      <div className="kpi-secondary-grid">
        {secondaryKpis.map((kpi, index) => (
          <Reveal key={kpi.id} className="kpi-reveal" delay={index * 0.045} y={12}>
            <MiniKpi kpi={kpi} />
          </Reveal>
        ))}
      </div>

    </Section>
  )
}

export default KpiSection

import Hero from '../components/home/Hero.jsx'
import Fleet from '../components/home/Fleet.jsx'
import HowItWorks from '../components/home/HowItWorks.jsx'
import KpiOverview from '../components/home/KpiOverview.jsx'
import usePageMeta from '../hooks/usePageMeta.js'

function HomePage() {
  usePageMeta('Ryno Logistics')

  return (
    <>
      <Hero />
      <HowItWorks />
      <Fleet />
      <KpiOverview />
    </>
  )
}

export default HomePage

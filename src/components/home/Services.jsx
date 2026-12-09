import {
  FileCheck2,
  MapPin,
  PackageCheck,
  Plane,
  Ship,
  Thermometer,
  Truck,
  Warehouse,
} from 'lucide-react'
import services from '../../data/services.js'
import Reveal from '../ui/Reveal.jsx'
import Section from '../ui/Section.jsx'
import IndustryChips from './IndustryChips.jsx'

const serviceIcons = {
  PackageCheck,
  Truck,
  Plane,
  Ship,
  Warehouse,
  MapPin,
  Thermometer,
  FileCheck2,
}

function ServiceCard({ service }) {
  const Icon = serviceIcons[service.icon]

  return (
    <article className="service-card" id={service.id === 'road-freight' ? 'road-freight-ftl' : service.id}>
      <span className="service-icon" aria-hidden="true">
        <Icon size={23} strokeWidth={1.9} />
      </span>
      <h3 className="service-name">{service.name}</h3>
      <p className="service-description">{service.description}</p>
      <ul className="service-tags" aria-label={`${service.name} service details`}>
        {service.tags.map((tag) => (
          <li className="service-tag" id={service.id === 'road-freight' && tag === 'GPS tracked' ? 'road-freight-ltl' : undefined} key={tag}>{tag}</li>
        ))}
      </ul>
    </article>
  )
}

function Services() {
  return (
    <Section
      id="services"
      tone="light"
      headingLevel="h1"
      eyebrow="What we move"
      title="Freight solutions for every mile"
    >
      <div className="services-grid">
        {services.map((service, index) => (
          <Reveal
            className="service-reveal"
            delay={index * 0.06}
            key={service.id}
          >
            <ServiceCard service={service} />
          </Reveal>
        ))}
      </div>
      <IndustryChips />
    </Section>
  )
}

export default Services

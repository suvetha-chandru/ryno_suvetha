import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { useLocation, useNavigate } from 'react-router-dom'
import { ArrowRight, Check, CircleAlert, MapPin, PackageCheck } from 'lucide-react'
import cities, { getDistanceKm } from '../../data/cities.js'
import fleet from '../../data/fleet.js'
import pincodes from '../../data/pincodes.js'
import shipments from '../../data/shipments.js'
import BookingDialog, { getPaymentLabel, readBookings } from './BookingDialog.jsx'

const tabs = [
  { id: 'quote', label: 'Get Quote' },
  { id: 'track', label: 'Track' },
  { id: 'pincode', label: 'Check Pincode' },
]

const currency = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
})

const dateTime = new Intl.DateTimeFormat('en-IN', {
  day: 'numeric',
  month: 'short',
  hour: 'numeric',
  minute: '2-digit',
})

function HeroWidget() {
  const location = useLocation()
  const navigate = useNavigate()
  const [activeTab, setActiveTab] = useState('quote')
  const [pickup, setPickup] = useState('chennai')
  const [drop, setDrop] = useState('bengaluru')
  const [vehicleId, setVehicleId] = useState(fleet[0].id)
  const [weight, setWeight] = useState('500')
  const [quoteResult, setQuoteResult] = useState(null)
  const [quoteErrors, setQuoteErrors] = useState({})
  const [trackingId, setTrackingId] = useState('')
  const [shipmentResult, setShipmentResult] = useState(null)
  const [trackingError, setTrackingError] = useState('')
  const [pincode, setPincode] = useState('')
  const [pincodeResult, setPincodeResult] = useState(null)
  const [pincodeError, setPincodeError] = useState('')
  const [savedBookings, setSavedBookings] = useState(() => readBookings())
  const [bookedFlag, setBookedFlag] = useState(false)
  const [focusRequest, setFocusRequest] = useState(0)
  const tabRefs = useRef([])
  const focusTargetRef = useRef(null)
  const pickupInputRef = useRef(null)
  const trackingInputRef = useRef(null)
  const bookingDialogRef = useRef(null)
  const bookButtonRef = useRef(null)
  const shouldReduceMotion = useReducedMotion()
  const selectedVehicle = fleet.find((vehicle) => vehicle.id === vehicleId) || fleet[0]

  useEffect(() => {
    const state = location.state
    if (!state?.openTab) return

    const openQuoteTab = state.openTab === 'quote'
    setActiveTab(openQuoteTab ? 'quote' : 'track')
    if (openQuoteTab && fleet.some((vehicle) => vehicle.id === state.vehicleId)) {
      setVehicleId(state.vehicleId)
      setQuoteResult(null)
      setQuoteErrors({})
    }
    focusTargetRef.current = openQuoteTab ? 'pickup' : 'tracking'
    setFocusRequest((request) => request + 1)
    navigate(location.pathname, { replace: true, state: null })
  }, [location, navigate])

  useEffect(() => {
    function handleOpenTrack(event) {
      const detail = event.detail || {}
      const openQuote = detail.tab === 'quote'

      setActiveTab(openQuote ? 'quote' : 'track')
      if (!openQuote && detail.bookingId) {
        const match = detail.booking || readBookings().find((booking) => booking.id === detail.bookingId)
        setTrackingId(detail.bookingId)
        setShipmentResult(match || null)
        setTrackingError(match ? '' : 'We could not find that booking yet.')
      }
      if (openQuote && fleet.some((vehicle) => vehicle.id === detail.vehicleId)) {
        setVehicleId(detail.vehicleId)
        setQuoteResult(null)
        setQuoteErrors({})
      }
      focusTargetRef.current = detail.focus === 'pickup' ? 'pickup' : 'tracking'
      setFocusRequest((request) => request + 1)
    }

    window.addEventListener('ryno:open-track', handleOpenTrack)
    return () => window.removeEventListener('ryno:open-track', handleOpenTrack)
  }, [])

  useEffect(() => {
    const target = focusTargetRef.current
    if (!target) return

    focusTargetRef.current = null
    if (target === 'pickup') {
      pickupInputRef.current?.focus({ preventScroll: true })
    } else {
      trackingInputRef.current?.focus()
    }
  }, [focusRequest])

  function selectTab(tabId) {
    setActiveTab(tabId)
  }

  function handleTabKeyDown(event, currentIndex) {
    let nextIndex

    if (event.key === 'ArrowRight') nextIndex = (currentIndex + 1) % tabs.length
    if (event.key === 'ArrowLeft') nextIndex = (currentIndex - 1 + tabs.length) % tabs.length
    if (event.key === 'Home') nextIndex = 0
    if (event.key === 'End') nextIndex = tabs.length - 1
    if (nextIndex === undefined) return

    event.preventDefault()
    const nextTab = tabs[nextIndex]
    selectTab(nextTab.id)
    tabRefs.current[nextIndex]?.focus()
  }

  function handleQuoteSubmit(event) {
    event.preventDefault()
    const errors = {}
    const numericWeight = Number(weight)

    if (pickup === drop) errors.route = 'Choose a different pickup and drop city.'
    if (!weight || !Number.isFinite(numericWeight) || numericWeight <= 0) {
      errors.weight = 'Enter a weight greater than 0 kg.'
    } else if (numericWeight > selectedVehicle.capacityKg) {
      errors.weight = `This vehicle carries up to ${selectedVehicle.capacity}. Choose a larger vehicle.`
    }

    setQuoteErrors(errors)
    setQuoteResult(null)
    if (Object.keys(errors).length > 0) return

    const distance = getDistanceKm(pickup, drop)
    const baseFare = selectedVehicle.baseFare
    const distanceFare = selectedVehicle.perKm * distance
    const loadingCharge = selectedVehicle.loadingCharge
    const gst = (baseFare + distanceFare + loadingCharge) * 0.18
    const etaDays = Math.max(1, Math.ceil(distance / 500))

    setQuoteResult({
      from: cities.find((city) => city.id === pickup).name,
      to: cities.find((city) => city.id === drop).name,
      distance,
      eta: `${etaDays} ${etaDays === 1 ? 'day' : 'days'}`,
      baseFare,
      distanceFare,
      perKm: selectedVehicle.perKm,
      loadingCharge,
      gst,
      total: Math.round(baseFare + distanceFare + loadingCharge + gst),
    })
  }

  function handleTrackSubmit(event) {
    event.preventDefault()
    const normalizedId = trackingId.trim().toUpperCase()
    const match = [...shipments, ...savedBookings].find((shipment) => shipment.id === normalizedId)
    setShipmentResult(match || null)
    setTrackingError(match ? '' : 'We could not find that tracking ID. Try one of the demo IDs below.')
  }

  function handleDemoIdClick(id) {
    setTrackingId(id)
    const match = [...shipments, ...savedBookings].find((shipment) => shipment.id === id)
    setShipmentResult(match || null)
    setTrackingError('')
  }

  function handleBookingCreated(booking) {
    setSavedBookings((current) => [booking, ...current.filter((item) => item.id !== booking.id)].slice(0, 10))
  }

  function handleBookingBooked() {
    setBookedFlag(true)
  }

  function handleBookingClosed() {
    if (!bookedFlag) return
    setQuoteResult(null)
    setQuoteErrors({})
    setPickup('chennai')
    setDrop('bengaluru')
    setVehicleId(fleet[0].id)
    setWeight('500')
    setBookedFlag(false)
    focusTargetRef.current = 'pickup'
    setFocusRequest((request) => request + 1)
  }

  function handlePincodeSubmit(event) {
    event.preventDefault()
    if (!/^\d{6}$/.test(pincode)) {
      setPincodeResult(null)
      setPincodeError('Enter a valid 6-digit pincode.')
      return
    }

    const match = pincodes.find((entry) => entry.pincode === pincode)
    setPincodeResult(match || {
      city: null,
      serviceability: { serviceable: false, deliveryDays: null, codAvailable: false },
    })
    setPincodeError('')
  }

  return (
    <div className="hero-widget">
      <div className="widget-tabs" role="tablist" aria-label="Freight tools">
        {tabs.map((tab, index) => {
          const isActive = activeTab === tab.id
          return (
            <button
              key={tab.id}
              ref={(node) => { tabRefs.current[index] = node }}
              className={`widget-tab${isActive ? ' is-active' : ''}`}
              id={`${tab.id}-tab`}
              type="button"
              role="tab"
              aria-selected={isActive}
              aria-controls="hero-tabpanel"
              tabIndex={isActive ? 0 : -1}
              onClick={() => selectTab(tab.id)}
              onKeyDown={(event) => handleTabKeyDown(event, index)}
            >
              {tab.label}
              {isActive && (
                <motion.span
                  className="tab-underline"
                  layoutId="hero-tab-underline"
                  transition={
                    shouldReduceMotion
                      ? { duration: 0 }
                      : { type: 'spring', stiffness: 450, damping: 36 }
                  }
                />
              )}
            </button>
          )
        })}
      </div>

      <div
        className="widget-panel"
        id="hero-tabpanel"
        role="tabpanel"
        aria-labelledby={`${activeTab}-tab`}
        tabIndex="0"
      >
        {activeTab === 'quote' && (
          <div className="widget-tab-content">
            <form className="widget-form quote-form" onSubmit={handleQuoteSubmit} noValidate>
              <div className="form-field">
                <label htmlFor="pickup-city">Pickup city</label>
                <select
                  ref={pickupInputRef}
                  id="pickup-city"
                  value={pickup}
                  aria-invalid={Boolean(quoteErrors.route)}
                  aria-describedby={quoteErrors.route ? 'route-error' : undefined}
                  onChange={(event) => {
                    setPickup(event.target.value)
                    setQuoteResult(null)
                    setBookedFlag(false)
                    setQuoteErrors((errors) => ({ ...errors, route: '' }))
                  }}
                >
                  {cities.map((city) => (
                    <option key={city.id} value={city.id}>{city.name}</option>
                  ))}
                </select>
              </div>
              <div className="form-field">
                <label htmlFor="drop-city">Drop city</label>
                <select
                  id="drop-city"
                  value={drop}
                  aria-invalid={Boolean(quoteErrors.route)}
                  aria-describedby={quoteErrors.route ? 'route-error' : undefined}
                  onChange={(event) => {
                    setDrop(event.target.value)
                    setQuoteResult(null)
                    setBookedFlag(false)
                    setQuoteErrors((errors) => ({ ...errors, route: '' }))
                  }}
                >
                  {cities.map((city) => (
                    <option key={city.id} value={city.id}>{city.name}</option>
                  ))}
                </select>
              </div>
              {quoteErrors.route && (
                <p className="field-error field-error-route" id="route-error" role="alert">
                  {quoteErrors.route}
                </p>
              )}
              <div className="form-field">
                <label htmlFor="vehicle-type">Vehicle type</label>
                <select
                  id="vehicle-type"
                  value={vehicleId}
                  aria-invalid={Boolean(quoteErrors.weight)}
                  onChange={(event) => {
                    setVehicleId(event.target.value)
                    setQuoteResult(null)
                    setBookedFlag(false)
                    setQuoteErrors((errors) => ({ ...errors, weight: '' }))
                  }}
                >
                  {fleet.map((vehicle) => (
                    <option key={vehicle.id} value={vehicle.id}>
                      {vehicle.name} · {vehicle.capacity}
                    </option>
                  ))}
                </select>
                <span className="field-hint">
                  {selectedVehicle.dimensions} · {selectedVehicle.bestFor}
                </span>
              </div>
              <div className="form-field">
                <label htmlFor="cargo-weight">Weight (kg)</label>
                <input
                  id="cargo-weight"
                  type="number"
                  min="1"
                  max={selectedVehicle.capacityKg}
                  step="1"
                  inputMode="numeric"
                  value={weight}
                  aria-invalid={Boolean(quoteErrors.weight)}
                  aria-describedby={quoteErrors.weight ? 'weight-error' : undefined}
                  onChange={(event) => {
                    setWeight(event.target.value)
                    setQuoteResult(null)
                    setBookedFlag(false)
                    setQuoteErrors((errors) => ({ ...errors, weight: '' }))
                  }}
                />
                <span className="field-hint">Charged on the higher of actual or volumetric weight. Final weight is confirmed at pickup.</span>
                {quoteErrors.weight && (
                  <p className="field-error" id="weight-error" role="alert">
                    {quoteErrors.weight}
                  </p>
                )}
              </div>
              <button className="widget-submit" type="submit">
                Get estimate <ArrowRight size={17} aria-hidden="true" />
              </button>
            </form>

            <div className="widget-live" aria-live="polite" aria-atomic="true">
              <AnimatePresence mode="wait">
                {quoteResult && (
                  <motion.div
                    className="quote-result result-card"
                    key="quote-result"
                    initial={shouldReduceMotion ? false : { opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: shouldReduceMotion ? 0 : 0.22 }}
                  >
                    <div className="result-heading">
                      <div>
                        <p className="result-kicker">Estimated freight fare</p>
                        <h2>{quoteResult.from} <span aria-hidden="true">→</span> {quoteResult.to}</h2>
                      </div>
                      <span className="result-icon"><PackageCheck size={18} aria-hidden="true" /></span>
                    </div>
                    <div className="quote-route-meta">
                      <span><MapPin size={14} aria-hidden="true" /> {quoteResult.distance} km</span>
                      <span>ETA {quoteResult.eta}</span>
                    </div>
                    <dl className="fare-breakdown">
                      <div><dt>Base fare</dt><dd>{currency.format(quoteResult.baseFare)}</dd></div>
                      <div><dt>Per km ({currency.format(quoteResult.perKm)} × {quoteResult.distance} km)</dt><dd>{currency.format(quoteResult.distanceFare)}</dd></div>
                      <div><dt>Loading charge</dt><dd>{currency.format(quoteResult.loadingCharge)}</dd></div>
                      <div><dt>GST @ 18% (demo assumption)</dt><dd>{currency.format(quoteResult.gst)}</dd></div>
                      <div className="fare-total"><dt>Estimated total</dt><dd>{currency.format(quoteResult.total)}</dd></div>
                    </dl>
                    <p className="fare-note">Indicative estimate; final quote may vary by access and handling requirements.</p>
                    <button ref={bookButtonRef} className="widget-submit booking-open-button" type="button" onClick={() => bookingDialogRef.current?.open()}>
                      Book this shipment <ArrowRight size={17} aria-hidden="true" />
                    </button>
                    <p className="booking-estimate-note">Your estimate is kept through the booking form.</p>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        )}

        {activeTab === 'track' && (
          <div className="widget-tab-content">
            <form className="widget-form track-form" onSubmit={handleTrackSubmit} noValidate>
              <div className="form-field">
                <label htmlFor="tracking-id">LR / tracking ID</label>
                <input
                  ref={trackingInputRef}
                  id="tracking-id"
                  type="text"
                  value={trackingId}
                  placeholder="e.g. LGX2026120701"
                  autoCapitalize="characters"
                  autoComplete="off"
                  onChange={(event) => {
                    setTrackingId(event.target.value.toUpperCase())
                    setShipmentResult(null)
                    setTrackingError('')
                  }}
                />
              </div>
              <button className="widget-submit" type="submit">
                Track shipment <ArrowRight size={17} aria-hidden="true" />
              </button>
            </form>
            <div className="demo-ids">
              <span>Try a demo ID</span>
              <div>
                {shipments.map((shipment) => (
                  <button
                    key={shipment.id}
                    type="button"
                    className="demo-id-chip"
                    onClick={() => handleDemoIdClick(shipment.id)}
                  >
                    {shipment.id}
                  </button>
                ))}
                {savedBookings[0] && (
                  <button type="button" className="demo-id-chip recent-booking-chip" onClick={() => handleDemoIdClick(savedBookings[0].id)}>
                    Your recent booking · {savedBookings[0].id}
                  </button>
                )}
              </div>
            </div>
            <div className="widget-live" aria-live="polite" aria-atomic="true">
              <AnimatePresence mode="wait">
                {trackingError && (
                  <motion.p
                    className="inline-result-error"
                    key="tracking-error"
                    initial={shouldReduceMotion ? false : { opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: shouldReduceMotion ? 0 : 0.22 }}
                  >
                    <CircleAlert size={17} aria-hidden="true" /> {trackingError}
                  </motion.p>
                )}
                {shipmentResult && (
                  <motion.div
                    className="tracking-result result-card"
                    key={shipmentResult.id}
                    initial={shouldReduceMotion ? false : { opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: shouldReduceMotion ? 0 : 0.22 }}
                  >
                    <div className="tracking-result-heading">
                      <div>
                        <p className="result-kicker">Consignment {shipmentResult.id}</p>
                        <h2>{shipmentResult.route.from} <span aria-hidden="true">→</span> {shipmentResult.route.to}</h2>
                      </div>
                      <span className={`status-chip${shipmentResult.status === 'Delivered' ? ' status-delivered' : ''}`}>
                        {shipmentResult.status}
                      </span>
                      <span className="status-chip is-in-transit sample-data-chip">Sample data</span>
                    </div>
                    <div className="tracking-details">
                      <div><span>Estimated delivery</span><strong>{shipmentResult.eta}</strong></div>
                      <div><span>Vehicle</span><strong>{shipmentResult.vehicle}</strong></div>
                      <div><span>LR number</span><strong>{shipmentResult.lrNumber}</strong></div>
                      {savedBookings.some((booking) => booking.id === shipmentResult.id) && shipmentResult.payment && (
                        <div><span>Payment</span><strong>{getPaymentLabel(shipmentResult.payment)}</strong></div>
                      )}
                    </div>
                    <h3 className="timeline-title">Shipment journey</h3>
                    <ol className="shipment-timeline">
                      {shipmentResult.events.map((shipmentEvent, index) => (
                        <li
                          className={`timeline-event timeline-${shipmentEvent.state}`}
                          key={`${shipmentEvent.label}-${index}`}
                          aria-current={shipmentEvent.state === 'current' ? 'step' : undefined}
                        >
                          <span className="timeline-marker" aria-hidden="true">
                            {shipmentEvent.state === 'done' && <Check size={11} />}
                          </span>
                          <span className="timeline-label">{shipmentEvent.label}</span>
                          <time dateTime={shipmentEvent.timestamp}>
                            {dateTime.format(new Date(shipmentEvent.timestamp))}
                          </time>
                          {shipmentEvent.detail && <small className="timeline-detail">{shipmentEvent.detail}</small>}
                        </li>
                      ))}
                    </ol>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        )}

        {activeTab === 'pincode' && (
          <div className="widget-tab-content">
            <form className="widget-form pincode-form" onSubmit={handlePincodeSubmit} noValidate>
              <div className="form-field">
                <label htmlFor="service-pincode">Delivery pincode</label>
                <input
                  id="service-pincode"
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]{6}"
                  maxLength="6"
                  value={pincode}
                  placeholder="Enter 6-digit pincode"
                  aria-invalid={Boolean(pincodeError)}
                  aria-describedby={pincodeError ? 'pincode-error' : undefined}
                  onChange={(event) => {
                    setPincode(event.target.value.replace(/\D/g, '').slice(0, 6))
                    setPincodeResult(null)
                    setPincodeError('')
                  }}
                />
                {pincodeError && (
                  <p className="field-error" id="pincode-error" role="alert">{pincodeError}</p>
                )}
              </div>
              <button className="widget-submit" type="submit">
                Check serviceability <ArrowRight size={17} aria-hidden="true" />
              </button>
            </form>
            <div className="widget-live" aria-live="polite" aria-atomic="true">
              <AnimatePresence mode="wait">
                {pincodeResult && (
                  <motion.div
                    className={`pincode-result result-card${pincodeResult.serviceability.serviceable ? ' is-serviceable' : ' is-unavailable'}`}
                    key={`pincode-${pincode}`}
                    initial={shouldReduceMotion ? false : { opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: shouldReduceMotion ? 0 : 0.22 }}
                  >
                    <div className="pincode-result-heading">
                      <span className="result-icon">
                        {pincodeResult.serviceability.serviceable
                          ? <Check size={18} aria-hidden="true" />
                          : <CircleAlert size={18} aria-hidden="true" />}
                      </span>
                      <div>
                        <p className="result-kicker">{pincode}</p>
                        <h2>
                          {pincodeResult.serviceability.serviceable
                            ? 'Delivery available'
                            : 'Not serviceable yet'}
                        </h2>
                        {pincodeResult.city && <p className="pincode-city">{pincodeResult.city}</p>}
                      </div>
                    </div>
                    {pincodeResult.serviceability.serviceable && (
                      <div className="pincode-details">
                        <div>
                          <span>Estimated delivery</span>
                          <strong>{pincodeResult.serviceability.deliveryDays} {pincodeResult.serviceability.deliveryDays === 1 ? 'day' : 'days'}</strong>
                        </div>
                        <div>
                          <span>Cash on delivery</span>
                          <strong>{pincodeResult.serviceability.codAvailable ? 'Available' : 'Not available'}</strong>
                        </div>
                      </div>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        )}
      </div>
      {quoteResult && <BookingDialog ref={bookingDialogRef} triggerRef={bookButtonRef} quoteResult={quoteResult} vehicle={selectedVehicle} weight={weight} onCreated={handleBookingCreated} onBooked={handleBookingBooked} onClosed={handleBookingClosed} />}
    </div>
  )
}

export default HeroWidget

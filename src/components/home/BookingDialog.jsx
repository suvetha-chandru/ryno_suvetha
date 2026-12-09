import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react'
import { ArrowRight, Check, ChevronDown, CircleAlert, X } from 'lucide-react'
import { openBookingTrack } from './quoteNavigation.js'

const slots = ['9:00 AM – 12:00 PM', '12:00 PM – 3:00 PM', '3:00 PM – 6:00 PM']
const slotLabels = ['9–12 PM', '12–3 PM', '3–6 PM']
const goodsTypes = ['General goods', 'Electronics', 'Apparel', 'FMCG', 'Machinery', 'Perishables']
const paymentLabels = { prepaid: 'Prepaid', 'to-pay': 'To-pay', credit: 'Credit account' }

function getPaymentLabel(payment) {
  return paymentLabels[payment] || 'Not specified'
}

function tomorrowInput() {
  const date = new Date()
  date.setDate(date.getDate() + 1)
  return date.toISOString().slice(0, 10)
}

function initialForm() {
  return {
    senderName: '', senderMobile: '', pickupAddress: '', receiverName: '', receiverMobile: '',
    deliveryAddress: '', pickupDate: tomorrowInput(), slot: slots[0], goodsType: goodsTypes[0],
    declaredValue: '', gstin: '', payment: 'Pay at pickup',
  }
}

function formatDate(dateString) {
  return new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
    .format(new Date(`${dateString}T12:00:00`))
}

function makeBookingId(sequence) {
  const now = new Date()
  const stamp = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}`
  return `LGX${stamp}${String(sequence).padStart(2, '0')}`
}

function makeLrNumber(sequence) {
  const now = new Date()
  return `LGX/LR/${String(now.getFullYear()).slice(-2)}/${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}${String(sequence).padStart(2, '0')}`
}

function readBookings() {
  try {
    const parsed = JSON.parse(window.localStorage.getItem('ryno:bookings') ?? '[]')
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

const BookingDialog = forwardRef(function BookingDialog({ quoteResult, vehicle, weight, onCreated, onBooked, onClosed, triggerRef }, ref) {
  const dialogRef = useRef(null)
  const titleRef = useRef(null)
  const fieldRefs = useRef({})
  const [form, setForm] = useState(initialForm)
  const [errors, setErrors] = useState({})
  const [hasSubmitted, setHasSubmitted] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [view, setView] = useState('form')
  const [booking, setBooking] = useState(null)

  useImperativeHandle(ref, () => ({
    open() {
      setForm(initialForm())
      setErrors({})
      setHasSubmitted(false)
      setIsSubmitting(false)
      setView('form')
      setBooking(null)
      dialogRef.current?.showModal()
    },
  }))

  useEffect(() => {
    if (view === 'confirmation') window.requestAnimationFrame(() => titleRef.current?.focus())
  }, [view])

  function closeDialog() {
    if (dialogRef.current?.open) dialogRef.current.close()
  }

  function handleCancel(event) {
    event.preventDefault()
    closeDialog()
  }

  function handleClose() {
    setView('form')
    setErrors({})
    setHasSubmitted(false)
    setIsSubmitting(false)
    triggerRef?.current?.focus()
    onClosed?.()
  }

  function updateField(event) {
    const { name, value } = event.target
    setForm((current) => ({ ...current, [name]: value }))
    setErrors({})
  }

  function validate() {
    const nextErrors = {}
    const mobilePattern = /^[6-9]\d{9}$/
    const declaredValue = Number(form.declaredValue)
    if (!form.senderName.trim()) nextErrors.senderName = 'Enter the sender name.'
    if (!mobilePattern.test(form.senderMobile)) nextErrors.senderMobile = 'Enter a valid 10-digit mobile number starting with 6 to 9.'
    if (!form.pickupAddress.trim()) nextErrors.pickupAddress = 'Enter the pickup address.'
    if (!form.receiverName.trim()) nextErrors.receiverName = 'Enter the receiver name.'
    if (!mobilePattern.test(form.receiverMobile)) nextErrors.receiverMobile = 'Enter a valid 10-digit mobile number starting with 6 to 9.'
    if (!form.deliveryAddress.trim()) nextErrors.deliveryAddress = 'Enter the delivery address.'
    if (!form.pickupDate || form.pickupDate < tomorrowInput()) nextErrors.pickupDate = 'Choose tomorrow or a later date.'
    if (!form.declaredValue || !Number.isFinite(declaredValue) || declaredValue < 0) nextErrors.declaredValue = 'Enter a valid declared value in rupees.'
    if (form.gstin && !/^\d{2}[A-Z]{5}\d{4}[A-Z][A-Z0-9]Z[A-Z0-9]$/.test(form.gstin.toUpperCase())) nextErrors.gstin = 'Enter a valid GSTIN or leave this field blank.'
    return nextErrors
  }

  function focusFirstError(nextErrors) {
    const firstField = Object.keys(nextErrors)[0]
    if (firstField) window.requestAnimationFrame(() => fieldRefs.current[firstField]?.focus())
  }

  function handleSubmit(event) {
    event.preventDefault()
    if (isSubmitting) return
    setIsSubmitting(true)
    setHasSubmitted(true)
    const nextErrors = validate()
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) {
      setIsSubmitting(false)
      focusFirstError(nextErrors)
      return
    }

    const saved = readBookings()
    const usedSequences = saved.map((item) => Number(item.id?.slice(-2))).filter(Number.isFinite)
    const sequence = ((Math.max(3, ...usedSequences) % 99) + 1)
    const now = new Date().toISOString()
    const pickupTimestamp = new Date(`${form.pickupDate}T09:00:00`).toISOString()
    const nextBooking = {
      id: makeBookingId(sequence),
      route: { from: quoteResult.from, to: quoteResult.to },
      eta: `${formatDate(form.pickupDate)} · ${form.slot}`,
      vehicle: vehicle.name,
      vehicleId: vehicle.id,
      payment: form.payment === 'Pay on delivery' ? 'to-pay' : form.payment === 'Credit account' ? 'credit' : 'prepaid',
      lrNumber: makeLrNumber(sequence),
      status: 'Pickup scheduled',
      weight: `${weight} kg`,
      total: quoteResult.total,
      pickupDate: form.pickupDate,
      slot: form.slot,
      events: [
        { label: 'Booking confirmed', timestamp: now, state: 'done' },
        { label: 'Pickup scheduled', timestamp: pickupTimestamp, state: 'current', detail: form.slot },
        { label: 'Picked up', timestamp: pickupTimestamp, state: 'pending' },
        { label: 'Reached hub', timestamp: pickupTimestamp, state: 'pending' },
        { label: 'Out for delivery', timestamp: pickupTimestamp, state: 'pending' },
        { label: 'Delivered', timestamp: pickupTimestamp, state: 'pending' },
      ],
    }
    try {
      window.localStorage.setItem('ryno:bookings', JSON.stringify([nextBooking, ...saved].slice(0, 10)))
    } catch {
      // The confirmation and tracking view still work when storage is unavailable.
    }
    setBooking(nextBooking)
    setView('confirmation')
    onBooked?.(nextBooking)
    onCreated(nextBooking)
  }

  const declaredValue = Number(form.declaredValue)

  return (
    <dialog ref={dialogRef} className="booking-dialog" aria-labelledby="booking-dialog-title" onClose={handleClose} onCancel={handleCancel}>
      <div className="booking-dialog-inner">
        <button className="booking-dialog-close" type="button" onClick={closeDialog} aria-label="Close booking dialog">
          <X size={20} aria-hidden="true" />
        </button>
        {view === 'confirmation' && booking ? (
          <div className="booking-confirmation">
            <span className="booking-confirmation-icon" aria-hidden="true"><Check size={25} /></span>
            <h2 id="booking-dialog-title" ref={titleRef} tabIndex="-1">Booking confirmed <span className="status-chip is-in-transit sample-data-chip">Sample data</span></h2>
            <p className="booking-reference">{booking.id} · {booking.lrNumber}</p>
            <dl className="booking-summary">
              <div><dt>Route</dt><dd>{booking.route.from} → {booking.route.to}</dd></div>
              <div><dt>Pickup</dt><dd>{formatDate(booking.pickupDate)} · {booking.slot}</dd></div>
              <div><dt>Fare</dt><dd>₹{booking.total.toLocaleString('en-IN')}</dd></div>
              <div><dt>Payment</dt><dd>{getPaymentLabel(booking.payment)}</dd></div>
            </dl>
            <p className="booking-demo-note">Demo booking: no payment is taken and no pickup is scheduled.</p>
            <div className="booking-actions">
              <button className="widget-submit" type="button" onClick={() => { openBookingTrack(booking); closeDialog() }}>Track this shipment <ArrowRight size={17} aria-hidden="true" /></button>
              <button className="btn btn-ghost" type="button" onClick={() => { setForm(initialForm()); setIsSubmitting(false); setView('form') }}>Book another</button>
              <button className="booking-text-button" type="button" onClick={closeDialog}>Close</button>
            </div>
          </div>
        ) : (
          <form className="booking-form" onSubmit={handleSubmit} noValidate>
            <h2 id="booking-dialog-title">Book your shipment</h2>
            <p className="booking-dialog-intro">Your estimate is kept while we collect the dispatch details.</p>
            <div className="booking-summary booking-summary-compact">
              <div><span>Route</span><strong>{quoteResult.from} → {quoteResult.to}</strong></div>
              <div><span>Vehicle / weight</span><strong>{vehicle.name} · {weight} kg</strong></div>
              <div><span>ETA / total</span><strong>{quoteResult.eta} · ₹{quoteResult.total.toLocaleString('en-IN')}</strong></div>
            </div>
            <p className="booking-errors" role="status" aria-live="polite">{hasSubmitted && Object.keys(errors).length > 0 ? 'Please fix the highlighted fields.' : ''}</p>
            <fieldset><legend>Sender</legend>
              <BookingField id="sender-name" label="Name" name="senderName" value={form.senderName} onChange={updateField} error={errors.senderName} fieldRefs={fieldRefs} />
              <BookingField id="sender-mobile" label="Mobile" name="senderMobile" value={form.senderMobile} onChange={updateField} error={errors.senderMobile} fieldRefs={fieldRefs} inputMode="numeric" maxLength="10" />
              <BookingField id="pickup-address" label="Pickup address" name="pickupAddress" value={form.pickupAddress} onChange={updateField} error={errors.pickupAddress} fieldRefs={fieldRefs} />
            </fieldset>
            <fieldset><legend>Receiver</legend>
              <BookingField id="receiver-name" label="Name" name="receiverName" value={form.receiverName} onChange={updateField} error={errors.receiverName} fieldRefs={fieldRefs} />
              <BookingField id="receiver-mobile" label="Mobile" name="receiverMobile" value={form.receiverMobile} onChange={updateField} error={errors.receiverMobile} fieldRefs={fieldRefs} inputMode="numeric" maxLength="10" />
              <BookingField id="delivery-address" label="Delivery address" name="deliveryAddress" value={form.deliveryAddress} onChange={updateField} error={errors.deliveryAddress} fieldRefs={fieldRefs} />
            </fieldset>
            <fieldset><legend>Schedule</legend>
              <BookingField id="pickup-date" label="Pickup date" name="pickupDate" type="date" min={tomorrowInput()} value={form.pickupDate} onChange={updateField} error={errors.pickupDate} fieldRefs={fieldRefs} />
              <div className="booking-field booking-slot-field">
                <span className="booking-label" id="pickup-slot-label">Time slot</span>
                <div className="booking-radio-group booking-slot-options" role="radiogroup" aria-labelledby="pickup-slot-label">
                  {slots.map((slot, index) => (
                    <label className="booking-choice-chip" key={slot}>
                      <input type="radio" name="slot" value={slot} checked={form.slot === slot} onChange={updateField} />
                      <span>{slotLabels[index]}</span>
                    </label>
                  ))}
                </div>
              </div>
            </fieldset>
            <fieldset><legend>Goods</legend>
              <BookingSelect id="goods-type" label="Goods type" name="goodsType" value={form.goodsType} onChange={updateField} fieldRefs={fieldRefs}>
                {goodsTypes.map((type) => <option key={type}>{type}</option>)}
              </BookingSelect>
              <BookingField id="declared-value" label="Goods value (₹)" name="declaredValue" type="number" min="0" value={form.declaredValue} onChange={updateField} error={errors.declaredValue} fieldRefs={fieldRefs} inputMode="numeric" prefix="₹" helper="Used for transit insurance and claims. An e-way bill is generally required above ₹50,000." />
              {declaredValue > 50000 && <p className="booking-inline-note"><CircleAlert size={15} aria-hidden="true" /> E-way bill needed. Keep the GST invoice ready for pickup.</p>}
              {declaredValue > 50000 && <BookingField id="gstin" label="GSTIN (optional)" name="gstin" value={form.gstin} onChange={updateField} error={errors.gstin} fieldRefs={fieldRefs} />}
            </fieldset>
            <fieldset><legend>Payment</legend>
              <div className="booking-radio-group booking-payment-options" role="radiogroup" aria-label="Payment method">
                {[
                  ['Pay at pickup', 'Prepaid', 'Pay at pickup'],
                  ['Pay on delivery', 'To-pay', 'Consignee pays on delivery'],
                  ['Credit account', 'Credit', 'Monthly billing'],
                ].map(([payment, title, description]) => (
                  <label className="booking-choice-chip booking-payment-chip" key={payment}>
                    <input type="radio" name="payment" value={payment} checked={form.payment === payment} onChange={updateField} />
                    <span><strong>{title}</strong><small>{description}</small></span>
                  </label>
                ))}
              </div>
            </fieldset>
              <button className="widget-submit booking-confirm-button" type="submit" disabled={isSubmitting}>Confirm booking <ArrowRight size={17} aria-hidden="true" /></button>
          </form>
        )}
      </div>
    </dialog>
  )
})

function BookingField({ id, label, name, value, onChange, error, fieldRefs, type = 'text', prefix, helper, ...props }) {
  const describedBy = [helper && `${id}-helper`, error && `${id}-error`].filter(Boolean).join(' ') || undefined

  return (
    <div className="booking-field">
      <label className="booking-label" htmlFor={id}>{label}</label>
      <div className={`booking-input-wrap${prefix ? ' has-prefix' : ''}`}>
        {prefix && <span className="booking-input-prefix" aria-hidden="true">{prefix}</span>}
        <input id={id} name={name} ref={(node) => { fieldRefs.current[name] = node }} type={type} value={value} onChange={onChange} aria-invalid={Boolean(error)} aria-describedby={describedBy} {...props} />
      </div>
      {helper && <p className="booking-field-helper" id={`${id}-helper`}>{helper}</p>}
      {error && <p className="booking-field-error" id={`${id}-error`}>{error}</p>}
    </div>
  )
}

function BookingSelect({ id, label, name, value, onChange, fieldRefs, children }) {
  return (
    <div className="booking-field">
      <label className="booking-label" htmlFor={id}>{label}</label>
      <div className="booking-select-wrap">
        <select id={id} name={name} ref={(node) => { fieldRefs.current[name] = node }} value={value} onChange={onChange}>{children}</select>
        <ChevronDown className="booking-select-icon" size={17} aria-hidden="true" />
      </div>
    </div>
  )
}

export { getPaymentLabel, readBookings }
export default BookingDialog

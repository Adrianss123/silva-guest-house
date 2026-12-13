import './extras.css'
import { extraRates, stayQuote, type Extras } from './booking-logic'
import { useLocation } from 'react-router-dom'
import { useEffect, useMemo, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, Check, ChevronLeft, ChevronRight } from 'lucide-react'
import { demoBusy, firstBusyNight, calculateTotal, dateFromKey, fitsCapacity, formatDate, formatNights, isPastDate, localDateKey, nightsBetween, validateContact, type ContactErrors } from './booking-logic'

type Lang = 'lv' | 'ru'
type Stay = { slug: string; name: Record<Lang, string>; price: number; capacity: number; image: string; bed: Record<Lang, string>; desc: Record<Lang, string>; amenities: Record<Lang, string[]> }
type BookingCopy = {
  busy: string; free: string; departureOnly: string; title: string; intro: string; demoPrice: string; steps: string[]; checkIn: string; checkOut: string; selectDate: string; datesHint: string; adults: string; children: string; guests: string; continue: string; back: string; chooseStay: string; perNight: string; total: string; capacity: string; bed: string; amenities: string; select: string; selected: string; contactTitle: string; name: string; email: string; phone: string; optional: string; message: string; consent: string; review: string; nights: string; edit: string; finish: string; demoTitle: string; demoResult: string; availabilityNote: string; dateRequired: string; checkoutInvalid: string; stayRequired: string; capacityError: string; nameRequired: string; emailRequired: string; emailInvalid: string; phoneInvalid: string; consentRequired: string; emptyDate: string; emptyStay: string; summary: string; done: string
}
type Props = { lang: Lang; copy: BookingCopy; stays: Stay[] }
type Contact = { name: string; email: string; phone: string; message: string; consent: boolean }
const extrasCopy = {
  lv: {
    title: 'Papildu pakalpojumi',
    breakfast: 'Brokastis',
    breakfastRate: 'katram viesim par katru rītu',
    sauna: 'Privāta pirts',
    saunaRate: 'viena reize visai grupai',
  },
  ru: {
    title: 'Дополнительные услуги',
    breakfast: 'Завтраки',
    breakfastRate: 'за каждого гостя каждое утро',
    sauna: 'Баня',
    saunaRate: 'один сеанс для всей группы',
  },
}

const emptyContact: Contact = { name: '', email: '', phone: '', message: '', consent: false }
function Calendar({ lang, copy, checkIn, checkOut, onSelect, month, setMonth }: { lang: Lang; copy: BookingCopy; checkIn: string; checkOut: string; onSelect: (date: string) => void; month: Date; setMonth: (month: Date) => void }) {
  const [todayKey] = useState(() => localDateKey())
  const [todayMonth] = useState(() => { const now = new Date(); return new Date(now.getFullYear(), now.getMonth(), 1, 12) })
  const [active, setActive] = useState(todayKey)
  const monthLabel = new Intl.DateTimeFormat(lang === 'lv' ? 'lv-LV' : 'ru-RU', { month: 'long', year: 'numeric' }).format(month)
  const firstOffset = (new Date(month.getFullYear(), month.getMonth(), 1).getDay() + 6) % 7
  const daysInMonth = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate()
  const cells = Array.from({ length: Math.ceil((firstOffset + daysInMonth) / 7) * 7 }, (_, index) => {
    const day = index - firstOffset + 1
    return day > 0 && day <= daysInMonth ? `${month.getFullYear()}-${String(month.getMonth() + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}` : ''
  })
  const backMonth = new Date(month.getFullYear(), month.getMonth() - 1, 1, 12)
  const canGoBack = backMonth.getFullYear() > todayMonth.getFullYear() || (backMonth.getFullYear() === todayMonth.getFullYear() && backMonth.getMonth() >= todayMonth.getMonth())
  const weekdayNames = Array.from({ length: 7 }, (_, i) => new Intl.DateTimeFormat(lang === 'lv' ? 'lv-LV' : 'ru-RU', { weekday: 'short' }).format(new Date(2024, 0, 1 + i))).map(x => x.replace('.', ''))
  const heading = `${monthLabel}`
  function checkoutOnly(date: string) {
    return Boolean(checkIn && !checkOut && date > checkIn && !firstBusyNight(checkIn,date))
  }
  function moveFocus(date: string, key: string) {
    const value = dateFromKey(date); const offset = key === 'ArrowRight' ? 1 : key === 'ArrowLeft' ? -1 : key === 'ArrowDown' ? 7 : -7
    value.setDate(value.getDate() + offset)
    let next = localDateKey(value)
    if (next < todayKey) next = todayKey
    while (demoBusy(next) && !checkoutOnly(next)) {
      if (next <= todayKey && offset < 0) return
      value.setTime(dateFromKey(next).getTime())
      value.setDate(value.getDate()+Math.sign(offset))
      next = localDateKey(value)
    }
    value.setTime(dateFromKey(next).getTime())
    setActive(next)
    if (value.getMonth() !== month.getMonth()) setMonth(new Date(value.getFullYear(), value.getMonth(), 1, 12))
    requestAnimationFrame(() => document.querySelector<HTMLButtonElement>(`[data-calendar-date="${next}"]`)?.focus())
  }
  return <div className="bw-calendar" aria-label={copy.selectDate}>
    <div className="bw-calendar-head"><button type="button" className="bw-icon-button" aria-label={lang === 'lv' ? 'Iepriekšējais mēnesis' : 'Предыдущий месяц'} disabled={!canGoBack} onClick={() => setMonth(backMonth)}><ChevronLeft size={18}/></button><h3 aria-live="polite">{heading}</h3><button type="button" className="bw-icon-button" aria-label={lang === 'lv' ? 'Nākamais mēnesis' : 'Следующий месяц'} onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1, 12))}><ChevronRight size={18}/></button></div>
    <div className="legend"><span>{copy.free}</span><span>{copy.busy}</span></div>
    <div className="bw-calendar-grid" role="group" aria-label={heading}>
      {weekdayNames.map((name, index) => <div className="bw-weekday" key={index} aria-label={name}>{name}</div>)}
      {cells.map((date, index) => {
        if (!date) return <span className="bw-day-empty" role="presentation" key={`empty-${index}`}/>
        const past = isPastDate(date, todayKey)
        const busy = !past && demoBusy(date)
        const disabled = past || (busy && !checkoutOnly(date))
        const status = busy ? (disabled ? copy.busy : copy.departureOnly) : copy.free
        const inRange = Boolean(checkIn && checkOut && date >= checkIn && date <= checkOut)
        const selected = date === checkIn || date === checkOut
        return <button type="button" key={date} data-calendar-date={date} disabled={disabled} aria-label={formatDate(date, lang) + (past ? "" : ", " + status)} aria-pressed={selected} aria-current={date === todayKey ? 'date' : undefined} className={`bw-day${busy ? ' busy' : ''}${inRange ? ' in-range' : ''}${selected ? ' selected' : ''}${date === active ? ' active-day' : ''}`} onClick={() => { onSelect(date); setActive(date) }} onKeyDown={event => { if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(event.key)) { event.preventDefault(); moveFocus(date, event.key) } }}>{Number(date.slice(-2))}</button>
      })}
    </div>
  </div>
}

function Money({ amount, lang }: { amount: number; lang: Lang }) { return <>{new Intl.NumberFormat(lang === 'lv' ? 'lv-LV' : 'ru-RU', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 }).format(amount)}</> }

export default function BookingWizard({ lang, copy: c, stays }: Props) {
  const initial = useLocation().state ?? {}
  const arrival = initial.arrival || ''
  const departure = initial.departure || ''
  const conflict = firstBusyNight(arrival, departure)
  const ready = nightsBetween(arrival, departure) > 0 && !isPastDate(arrival) && !conflict
  const [step, setStep] = useState(ready ? 1 : 0)
  const [blocked,setBlocked] = useState(conflict)
  const [calendarMonth, setCalendarMonth] = useState(() => { const now = arrival && !isPastDate(arrival) ? dateFromKey(conflict || arrival) : new Date(); return new Date(now.getFullYear(), now.getMonth(), 1, 12) })
  const [checkIn, setCheckIn] = useState<string>(ready ? arrival : '')
  const [checkOut, setCheckOut] = useState<string>(ready ? departure : '')
  const [adults, setAdults] = useState<number>(initial.guests ?? 2)
  const [children, setChildren] = useState(0)
  const [staySlug, setStaySlug] = useState<string>(initial.stay || '')
  const [contact, setContact] = useState<Contact>(emptyContact)
  const [contactErrors, setContactErrors] = useState<ContactErrors>({})
  const [dateError, setDateError] = useState('')
  const [notice, setNotice] = useState('')
  const [complete, setComplete] = useState(false)
  const [openSummary, setOpenSummary] = useState(false)
  const contactHeading = useRef<HTMLHeadingElement>(null)
  const stepRef = useRef(step)
  const completeRef = useRef(complete)
  const nights = nightsBetween(checkIn, checkOut)
  const nightLabel = formatNights(nights, lang)
  const selectedStay = stays.find(item => item.slug === staySlug)
  const partySize = adults + children
  const [extras, setExtras] = useState<Extras>({ breakfast: false, sauna: false })
  const labels = extrasCopy[lang]
  const quote = stayQuote(nights, selectedStay?.price ?? 0, partySize, extras)
  const { total } = quote
  const options = [
    { id: 'breakfast', unit: labels.breakfastRate, count: nights * partySize },
    { id: 'sauna', unit: labels.saunaRate, count: 1 },
  ] as const
  const chosen = options.filter(({ id }) => quote[id] > 0)
  const currencyLang = lang === 'lv' ? 'lv-LV' : 'ru-RU'
  const datesText = checkIn && checkOut ? `${formatDate(checkIn, lang)} – ${formatDate(checkOut, lang)}` : c.emptyDate
  const stayText = selectedStay?.name[lang] ?? c.emptyStay
  const formattedNight = new Intl.NumberFormat(currencyLang, { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 })
  const validationText = useMemo(() => ({
    name: c.nameRequired, email: c.emailRequired, invalidEmail: c.emailInvalid, invalidPhone: c.phoneInvalid, consent: c.consentRequired,
  }), [c])

  useEffect(() => { stepRef.current = step }, [step])
  useEffect(() => { completeRef.current = complete }, [complete])
  useEffect(() => {
    const bookingUrl = window.location.href
    window.history.pushState({ ...window.history.state, bookingWizard: true }, '', bookingUrl)
    const onPopState = (event: PopStateEvent) => {
      if (stepRef.current === 0 && !completeRef.current) return
      event.stopImmediatePropagation()
      window.history.pushState({ ...event.state, bookingWizard: true }, '', bookingUrl)
      if (completeRef.current) { setComplete(false); return }
      setStep(current => Math.max(0, current - 1))
      setNotice('')
      window.scrollTo({ top: 0, behavior: 'smooth' })
    }
    window.addEventListener('popstate', onPopState, true)
    return () => window.removeEventListener('popstate', onPopState, true)
  }, [])

  function changeStep(next: number) {
    setStep(next); setNotice('')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }
  function selectDate(date: string) {
    setBlocked('')
    setDateError('')
    if (!checkIn || checkOut || date <= checkIn) { setCheckIn(date); setCheckOut(''); return }
    const busy = firstBusyNight(checkIn,date)
    if (busy) { setCheckIn(''); setBlocked(busy); return }
    setCheckOut(date)
  }
  function validateDates() {
    if (blocked) return false
    if (!checkIn || !checkOut || isPastDate(checkIn)) { setDateError(c.dateRequired); return false }
    if (nights < 1) { setDateError(c.checkoutInvalid); return false }
    setDateError(''); return true
  }
  function nextFromDates() { if (validateDates()) changeStep(1) }
  function nextFromStay() {
    if (!selectedStay) { setNotice(c.stayRequired); return }
    if (!fitsCapacity(adults, children, selectedStay.capacity)) { setNotice(c.capacityError); return }
    setNotice(''); changeStep(2)
  }
  function nextFromContact() {
    const result = validateContact(contact)
    setContactErrors(result)
    if (Object.keys(result).length) { contactHeading.current?.focus(); return }
    changeStep(3)
  }
  function submitDemo() { setComplete(true); setNotice(''); window.scrollTo({ top: 0, behavior: 'smooth' }) }
  function updateContact(key: keyof Contact, value: string | boolean) { setContact(old => ({ ...old, [key]: value })); setContactErrors(old => ({ ...old, [key]: undefined })) }
  function fieldError(key: keyof ContactErrors) {
    const type = contactErrors[key]
    if (key === 'name' && type) return validationText.name
    if (key === 'email' && type) return type === 'invalid' ? validationText.invalidEmail : validationText.email
    if (key === 'phone' && type) return validationText.invalidPhone
    if (key === 'consent' && type) return validationText.consent
    return ''
  }
  const extrasPanel = selectedStay && fitsCapacity(adults, children, selectedStay.capacity) && (
    <fieldset className="bw-extras">
      <legend>{labels.title}</legend>
      {options.map(({ id, unit, count }) => (
        <label key={id}>
          <input type="checkbox" checked={extras[id]} onChange={() =>
            setExtras(previous => ({ ...previous, [id]: !previous[id] }))}/>
          <span>{labels[id]}<small><Money amount={extraRates[id]} lang={lang}/> · {unit}</small></span>
          <strong>+<Money amount={extraRates[id] * count} lang={lang}/></strong>
        </label>
      ))}
      <output>{c.total} · {c.demoPrice} <strong><Money amount={total} lang={lang}/></strong></output>
    </fieldset>
  )
  const summary = <div className="bw-summary-content">
    <p className="eyebrow">SILVA</p><h2>{c.summary}</h2>
    <dl><div><dt>{c.checkIn} / {c.checkOut}</dt><dd>{datesText}</dd></div><div><dt>{c.guests}</dt><dd>{c.adults}: {adults} · {c.children}: {children}</dd></div><div><dt>{c.chooseStay}</dt><dd>{stayText}</dd></div>{selectedStay&&<div><dt>{c.perNight}</dt><dd><Money amount={selectedStay.price} lang={lang}/></dd></div>}
      {chosen.map(({ id }) => <div key={id}><dt>{labels[id]}</dt><dd><Money amount={quote[id]} lang={lang}/></dd></div>)}
      {nights > 0&&selectedStay&&<div className="bw-summary-total"><dt>{c.total} · {nights} {nightLabel}</dt><dd><Money amount={total} lang={lang}/></dd></div>}</dl>
    <p className="bw-summary-note">{c.availabilityNote}</p>
  </div>

  return <section className="bw-wrap" aria-label={c.title}>
    <div className="bw-shell">
      {complete ? <div className="bw-confirmation" role="status" aria-live="polite"><span className="bw-confirmation-icon"><Check size={26}/></span><p className="eyebrow">SILVA — {c.demoTitle}</p><h2>{c.done}</h2><p>{c.demoResult}</p><button className="button dark" type="button" onClick={() => { setComplete(false); changeStep(0) }}>{c.back}<ArrowLeft size={16}/></button></div> : <>
        <div className="bw-progress" aria-label={c.steps.join(', ')}>
          {c.steps.map((label, index) => <button type="button" key={label} disabled={index >= step} aria-current={step === index ? 'step' : undefined} aria-label={`${index + 1}. ${label}`} onClick={() => index < step && changeStep(index)} className={`bw-progress-step${index === step ? ' current' : ''}${index < step ? ' completed' : ''}`}><span className="bw-progress-number">{index < step ? <Check size={14}/> : index + 1}</span><span>{label}</span></button>)}
        </div>
        <details className="bw-mobile-summary" open={openSummary} onToggle={event => setOpenSummary((event.currentTarget as HTMLDetailsElement).open)}><summary>{c.summary}<span>{selectedStay && nights > 0 ? <Money amount={total} lang={lang}/> : c.emptyStay}</span></summary>{summary}</details>
        <div className="bw-layout"><div className="bw-main">
          {step === 0 && <div className="bw-step"><div className="bw-step-heading"><p className="eyebrow">01 — {c.steps[0]}</p><h2>{c.steps[0]}</h2><p>{c.datesHint}</p><p>{c.availabilityNote}</p></div><div className="bw-date-layout"><Calendar lang={lang} copy={c} checkIn={checkIn} checkOut={checkOut} onSelect={selectDate} month={calendarMonth} setMonth={setCalendarMonth}/><div className="bw-date-fields"><div className="bw-date-value"><span>{c.checkIn}</span><strong>{checkIn ? formatDate(checkIn, lang) : c.selectDate}</strong></div><div className="bw-date-value"><span>{c.checkOut}</span><strong>{checkOut ? formatDate(checkOut, lang) : c.selectDate}</strong></div><fieldset className="bw-guest-count"><legend>{c.guests} · {partySize}</legend>{[[c.adults, adults, setAdults, 1], [c.children, children, setChildren, 0]].map(([label, count, setter, minimum]) => <div className="bw-guest-row" key={String(label)}><span>{String(label)}</span><div><button type="button" aria-label={`${lang === 'lv' ? 'Samazināt' : 'Уменьшить'} ${label}`} disabled={Number(count) <= Number(minimum)} onClick={() => (setter as (v: number) => void)(Number(count) - 1)}>−</button><output>{Number(count)}</output><button type="button" aria-label={`${lang === 'lv' ? 'Palielināt' : 'Увеличить'} ${label}`} disabled={partySize >= 4} onClick={() => (setter as (v: number) => void)(Number(count) + 1)}>+</button></div></div>)}</fieldset></div></div>{blocked && <p className="bw-error" role="alert">{c.busy} · {formatDate(blocked,lang)}. {c.datesHint}</p>}{dateError&&<p className="bw-error" role="alert">{dateError}</p>}<div className="bw-actions"><button className="button dark" type="button" onClick={nextFromDates}>{c.continue}<ArrowRight size={16}/></button></div></div>}
          {step === 1 && <div className="bw-step"><div className="bw-step-heading"><p className="eyebrow">02 — {c.steps[1]}</p><h2>{c.chooseStay}</h2><p>{c.demoPrice}</p></div><div className="bw-stays">{stays.map(stay => { const valid = fitsCapacity(adults, children, stay.capacity); const active = staySlug === stay.slug; return <article className={`bw-stay${active ? ' chosen' : ''}${!valid ? ' unavailable' : ''}`} key={stay.slug}><img src={stay.image} alt={stay.name[lang]}/><div className="bw-stay-body"><div className="bw-stay-title"><div><h3>{stay.name[lang]}</h3><p>{stay.desc[lang]}</p></div><span className="bw-capacity">{stay.capacity} {c.capacity}</span></div><div className="bw-stay-facts"><span><b>{c.bed}:</b> {stay.bed[lang]}</span><span><b>{c.amenities}:</b> {stay.amenities[lang].join(' · ')}</span></div><div className="bw-stay-bottom"><p><strong>{formattedNight.format(stay.price)}</strong><small> / {c.perNight} · {c.demoPrice}</small>{nights > 0&&<span className="bw-stay-total">{nights} × {formattedNight.format(stay.price)} = <b><Money amount={calculateTotal(nights, stay.price)} lang={lang}/></b></span>}</p><button type="button" disabled={!valid} aria-pressed={active} onClick={() => { setStaySlug(stay.slug); setNotice('') }} className={`button ${active ? 'dark' : 'bw-select'}`}>{active ? c.selected : c.select}</button></div>{!valid&&<p className="bw-capacity-error" role="note">{c.capacityError}</p>}</div></article>})}</div>{extrasPanel}{notice&&<p className="bw-error" role="alert">{notice}</p>}<div className="bw-actions between"><button className="bw-back" type="button" onClick={() => changeStep(0)}><ArrowLeft size={16}/>{c.back}</button><button className="button dark" type="button" onClick={nextFromStay}>{c.continue}<ArrowRight size={16}/></button></div></div>}
          {step === 2 && <div className="bw-step"><div className="bw-step-heading"><p className="eyebrow">03 — {c.steps[2]}</p><h2 ref={contactHeading} tabIndex={-1}>{c.contactTitle}</h2><p>{c.availabilityNote}</p></div><div className="bw-form">
            <label>{c.name}<input value={contact.name} autoComplete="name" aria-invalid={Boolean(contactErrors.name)} aria-describedby={contactErrors.name ? 'bw-name-error' : undefined} onChange={event => updateContact('name', event.target.value)}/>{fieldError('name')&&<span id="bw-name-error" className="bw-error" role="alert">{fieldError('name')}</span>}</label>
            <label>{c.email}<input type="email" value={contact.email} autoComplete="email" aria-invalid={Boolean(contactErrors.email)} aria-describedby={contactErrors.email ? 'bw-email-error' : undefined} onChange={event => updateContact('email', event.target.value)}/>{fieldError('email')&&<span id="bw-email-error" className="bw-error" role="alert">{fieldError('email')}</span>}</label>
            <label>{c.phone} <span className="bw-optional">({c.optional})</span><input type="tel" value={contact.phone} autoComplete="tel" aria-invalid={Boolean(contactErrors.phone)} aria-describedby={contactErrors.phone ? 'bw-phone-error' : undefined} onChange={event => updateContact('phone', event.target.value)}/>{fieldError('phone')&&<span id="bw-phone-error" className="bw-error" role="alert">{fieldError('phone')}</span>}</label>
            <label>{c.message} <span className="bw-optional">({c.optional})</span><textarea rows={4} value={contact.message} onChange={event => updateContact('message', event.target.value)}/></label>
            <label className="bw-consent"><input type="checkbox" checked={contact.consent} aria-invalid={Boolean(contactErrors.consent)} aria-describedby={contactErrors.consent ? 'bw-consent-error' : undefined} onChange={event => updateContact('consent', event.target.checked)}/><span>{c.consent}{fieldError('consent')&&<span id="bw-consent-error" className="bw-error" role="alert">{fieldError('consent')}</span>}</span></label>
          </div><div className="bw-actions between"><button className="bw-back" type="button" onClick={() => changeStep(1)}><ArrowLeft size={16}/>{c.back}</button><button className="button dark" type="button" onClick={nextFromContact}>{c.continue}<ArrowRight size={16}/></button></div></div>}
          {step === 3 && <div className="bw-step"><div className="bw-step-heading"><p className="eyebrow">04 — {c.steps[3]}</p><h2>{c.review}</h2><p>{c.availabilityNote}</p></div><div className="bw-review"><section><div><h3>{c.steps[0]}</h3><button type="button" onClick={() => changeStep(0)}>{c.edit}</button></div><p>{datesText} · {nights} {nightLabel}</p><p>{c.adults}: {adults} · {c.children}: {children}</p></section><section><div><h3>{c.steps[1]}</h3><button type="button" onClick={() => changeStep(1)}>{c.edit}</button></div><p>{stayText}</p>{selectedStay&&<><p>{c.perNight}: <Money amount={selectedStay.price} lang={lang}/></p>
            <p>{nights} × <Money amount={selectedStay.price} lang={lang}/> = <Money amount={quote.room} lang={lang}/></p>
            {chosen.map(({ id, count }) => <p key={id}>{labels[id]} · {count} × <Money amount={extraRates[id]} lang={lang}/> = <Money amount={quote[id]} lang={lang}/></p>)}
            <p className="bw-review-total">{c.total}: <Money amount={total} lang={lang}/></p></>}</section><section><div><h3>{c.steps[2]}</h3><button type="button" onClick={() => changeStep(2)}>{c.edit}</button></div><p>{contact.name}</p><p>{contact.email}</p>{contact.phone&&<p>{contact.phone}</p>}{contact.message&&<p>{contact.message}</p>}</section></div><div className="bw-actions between"><button className="bw-back" type="button" onClick={() => changeStep(2)}><ArrowLeft size={16}/>{c.back}</button><button className="button dark" type="button" onClick={submitDemo}>{c.finish}<ArrowRight size={16}/></button></div></div>}
        </div><aside className="bw-desktop-summary" aria-label={c.summary}>{summary}</aside></div>
      </>}
    </div>
  </section>
}

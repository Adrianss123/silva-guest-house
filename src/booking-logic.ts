export type ContactValues = { name: string; email: string; phone: string; consent: boolean }
export type ContactErrors = Partial<Record<keyof ContactValues, 'required' | 'invalid'>>

export function parseDateOnly(value: string): number | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value)
  if (!match) return null
  const [, y, m, d] = match
  const time = Date.UTC(Number(y), Number(m) - 1, Number(d))
  const date = new Date(time)
  return date.getUTCFullYear() === Number(y) && date.getUTCMonth() === Number(m) - 1 && date.getUTCDate() === Number(d) ? time : null
}

export function nightsBetween(checkIn: string, checkOut: string): number {
  const start = parseDateOnly(checkIn)
  const end = parseDateOnly(checkOut)
  return start === null || end === null || end <= start ? 0 : (end - start) / 86_400_000
}

export function localDateKey(date = new Date()): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

export function isPastDate(value: string, today = localDateKey()): boolean {
  return parseDateOnly(value) !== null && value < today
}

export function dateFromKey(value: string): Date {
  const [year, month, day] = value.split('-').map(Number)
  return new Date(year, month - 1, day, 12)
}

export function formatDate(value: string, lang: 'lv' | 'ru'): string {
  if (!parseDateOnly(value)) return '—'
  return new Intl.DateTimeFormat(lang === 'lv' ? 'lv-LV' : 'ru-RU', { day: 'numeric', month: 'long', year: 'numeric' }).format(dateFromKey(value))
}

export function formatNights(count: number, lang: 'lv' | 'ru'): string {
  if (lang === 'lv') return count === 1 ? 'nakts' : count >= 10 && count % 100 >= 11 && count % 100 <= 19 ? 'nakšu' : count % 10 >= 2 && count % 10 <= 9 ? 'naktis' : 'nakts'
  const mod100 = count % 100
  if (mod100 >= 11 && mod100 <= 14) return 'ночей'
  if (count % 10 === 1) return 'ночь'
  if (count % 10 >= 2 && count % 10 <= 4) return 'ночи'
  return 'ночей'
}

export function fitsCapacity(adults: number, children: number, capacity: number): boolean {
  return Number.isInteger(adults) && Number.isInteger(children) && adults >= 1 && children >= 0 && adults + children <= capacity
}

export function calculateTotal(nights: number, price: number): number {
  if (!Number.isFinite(nights) || !Number.isFinite(price) || nights <= 0 || price < 0) return 0
  return nights * price
}

export function validateContact(values: ContactValues): ContactErrors {
  const errors: ContactErrors = {}
  if (values.name.trim().length < 2) errors.name = 'required'
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email.trim())) errors.email = values.email.trim() ? 'invalid' : 'required'
  if (values.phone.trim() && (!/^[+\d().\s-]+$/.test(values.phone.trim()) || values.phone.replace(/\D/g, '').length < 7)) errors.phone = 'invalid'
  if (!values.consent) errors.consent = 'required'
  return errors
}

// Two simulated closures per 28-day cycle, shared by every accommodation.
export function demoBusy(date: string): boolean {
  const time = parseDateOnly(date)
  if (time === null) return false
  const day = time / 86_400_000 % 28
  return day === 4 || day === 5 || day === 19
}

export function firstBusyNight(start: string, end: string): string {
  const time = parseDateOnly(start)
  if (time === null) return ''
  const limit = Math.min(28, nightsBetween(start, end))
  for (let i = 0; i < limit; i++) {
    const night = new Date(time + i * 86_400_000).toISOString().slice(0, 10)
    if (demoBusy(night)) return night
  }
  return ''
}

export const extraRates = { breakfast: 12, sauna: 45 } as const
export type Extras = Record<keyof typeof extraRates, boolean>

export function stayQuote(nights: number, price: number, guests: number, extras: Extras) {
  const room = calculateTotal(nights, price)
  const breakfast = room && extras.breakfast ? extraRates.breakfast * nights * guests : 0
  const sauna = room && extras.sauna ? extraRates.sauna : 0
  return { room, breakfast, sauna, total: room + breakfast + sauna }
}

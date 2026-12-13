// Run with: node --experimental-strip-types --test src/booking-logic.test.ts
import test from 'node:test'
import assert from 'node:assert/strict'
import { stayQuote, demoBusy, firstBusyNight, calculateTotal, fitsCapacity, formatDate, formatNights, isPastDate, localDateKey, nightsBetween, parseDateOnly, validateContact } from '../src/booking-logic.ts'

test('date-only calculations handle nights, month and year boundaries', () => {
  assert.equal(nightsBetween('2027-01-05', '2027-01-06'), 1)
  assert.equal(nightsBetween('2027-01-05', '2027-01-08'), 3)
  assert.equal(nightsBetween('2027-01-31', '2027-02-02'), 2)
  assert.equal(nightsBetween('2026-12-31', '2027-01-02'), 2)
  assert.equal(nightsBetween('2028-02-28', '2028-03-01'), 2)
})

test('date-only parser rejects impossible dates and invalid ranges', () => {
  assert.equal(parseDateOnly('2027-02-29'), null)
  assert.equal(parseDateOnly('2028-02-29') !== null, true)
  assert.equal(nightsBetween('2027-02-03', '2027-02-03'), 0)
  assert.equal(nightsBetween('2027-02-04', '2027-02-03'), 0)
  assert.equal(isPastDate('2027-02-03', '2027-02-04'), true)
  assert.equal(isPastDate('2027-02-04', '2027-02-04'), false)
  assert.equal(isPastDate('2027-02-29', '2027-03-01'), false)
})

test('local date key uses local calendar fields', () => {
  assert.equal(localDateKey(new Date(2027, 0, 2, 23)), '2027-01-02')
  assert.match(formatDate('2027-04-03', 'lv'), /2027/)
  assert.match(formatDate('2027-04-03', 'ru'), /2027/)
})

test('night labels follow Latvian and Russian number forms', () => {
  assert.equal(formatNights(1, 'lv'), 'nakts')
  assert.equal(formatNights(3, 'lv'), 'naktis')
  assert.equal(formatNights(1, 'ru'), 'ночь')
  assert.equal(formatNights(3, 'ru'), 'ночи')
  assert.equal(formatNights(5, 'ru'), 'ночей')
})

test('capacity includes adults and children and never allows zero adults', () => {
  assert.equal(fitsCapacity(1, 0, 2), true)
  assert.equal(fitsCapacity(2, 0, 2), true)
  assert.equal(fitsCapacity(2, 1, 2), false)
  assert.equal(fitsCapacity(0, 1, 4), false)
  assert.equal(fitsCapacity(1, -1, 4), false)
})

test('price totals cover all accommodation rates and reject invalid duration', () => {
  assert.equal(calculateTotal(3, 65), 195)
  assert.equal(calculateTotal(3, 90), 270)
  assert.equal(calculateTotal(3, 140), 420)
  assert.equal(calculateTotal(0, 140), 0)
  assert.equal(calculateTotal(Number.NaN, 65), 0)
  assert.equal(calculateTotal(2, -1), 0)
})

test('contact checks name, email, optional phone and consent', () => {
  assert.deepEqual(validateContact({ name: 'Anna Ozola', email: 'anna@example.lv', phone: '', consent: true }), {})
  assert.deepEqual(validateContact({ name: '', email: 'bad', phone: '12ab', consent: false }), { name: 'required', email: 'invalid', phone: 'invalid', consent: 'required' })
})

test('demo closures exclude checkout and include every occupied night', () => {
  const start = '2027-01-01'
  const busy = firstBusyNight(start, '2027-02-01')
  assert.ok(busy > start)
  assert.ok(demoBusy(busy))
  assert.equal(firstBusyNight(start, busy), '')
  assert.equal(firstBusyNight(busy, '2027-02-01'), busy)
  assert.equal(firstBusyNight('2026-12-31', '2027-03-01'), busy)
  assert.equal(firstBusyNight('', busy), '')
})

test('breakfast scales with guests and nights while sauna is charged once', () => {
  const both = { breakfast: true, sauna: true }
  assert.deepEqual(stayQuote(3, 140, 3, both), { room: 420, breakfast: 108, sauna: 45, total: 573 })
  assert.equal(stayQuote(1, 65, 2, both).total, 134)
  assert.equal(stayQuote(2, 90, 2, { ...both, sauna: false }).total, 228)
  assert.equal(stayQuote(2, 90, 2, { ...both, breakfast: false }).total, 225)
  assert.equal(stayQuote(2, 90, 2, { breakfast: false, sauna: false }).total, 180)
  assert.equal(stayQuote(0, 90, 2, both).total, 0)
  assert.equal(stayQuote(2, 0, 2, both).total, 0)
})

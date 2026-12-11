import { normalizeName, toUrduName } from './parse.js'

export const pakistan = 'Asia/Karachi'
const dateKey = new Intl.DateTimeFormat('en-CA', {
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  timeZone: pakistan,
})
export const day = (date) => dateKey.format(new Date(date))
export const money = (value) => Number(value).toLocaleString('en-US', { maximumFractionDigits: 2 })
export const balance = (entries, customerId) =>
  entries.reduce((total, t) => {
    if (customerId && t.customerId !== customerId) return total
    return total + (t.kind === 'credit' ? t.amount : -t.amount)
  }, 0)
export const payments = (entries, date) =>
  entries.reduce(
    (total, t) => total + (t.kind === 'payment' && day(t.at) === day(date) ? t.amount : 0),
    0,
  )

export function emptyLedger() {
  return { shop: 'My Shop', customers: [], entries: [], demo: false, sound: true }
}
export function demoLedger(now = Date.now()) {
  const names = ['Ali Khan', 'Sara Ahmed', 'Bilal Hassan', 'Ayesha Malik', 'Usman Tariq', 'Fatima Noor']
  const customers = names.map((name, i) => ({ id: 'c' + i, name, urdu: toUrduName(name) }))
  const rows = [
    [0, 450, 'Rice', 'چاول'],
    [1, -1200, 'Cash payment', 'نقد وصولی'],
    [2, 850, 'Groceries', 'راشن'],
    [3, -600, 'JazzCash', 'جاز کیش'],
    [4, 1250, 'Flour & oil', 'آٹا اور تیل'],
    [5, 3200, 'Groceries', 'راشن'],
    [3, 3500, 'Groceries', 'راشن'],
    [0, 2500, 'Flour & oil', 'آٹا اور تیل'],
    [1, 1800, 'Groceries', 'راشن'],
    [4, 700, 'Rice', 'چاول'],
  ]
  // Keep today's example payments on today's Pakistan calendar date, even just after midnight.
  const start = Date.parse(day(now) + 'T00:00:00+05:00')
  const entries = rows.map(([i, value, note, noteUr], index) => ({
    id: 't' + index,
    customerId: customers[i].id,
    kind: value > 0 ? 'credit' : 'payment',
    amount: Math.abs(value),
    note,
    noteUr,
    at:
      index < 4
        ? now - Math.min((now - start) / 5, 18 * 60000) * (index + 1)
        : now - (index - 3) * 86400000,
  }))
  return { ...emptyLedger(), shop: 'Rehman Store', customers, entries, demo: true }
}

// Older browsers may provide getRandomValues but lack randomUUID.
function makeId() {
  if (crypto.randomUUID) return crypto.randomUUID()
  return Array.from(crypto.getRandomValues(new Uint8Array(16)), (n) =>
    n.toString(16).padStart(2, '0'),
  ).join('')
}

export function addCustomer(book, name = '') {
  const cleaned = name.trim().replace(/\s+/gu, ' ')
  if (!cleaned || cleaned.length > 50 || !/\p{L}/u.test(cleaned)) throw Error('name')
  const key = normalizeName(cleaned)
  if (!key) throw Error('name')
  if (
    book.customers.some(
      (c) => normalizeName(c.name) === key || (c.urdu && normalizeName(c.urdu) === key),
    )
  )
    throw Error('exists')
  const customer = { id: makeId(), name: cleaned, urdu: toUrduName(cleaned) }
  return { ...book, customers: [...book.customers, customer] }
}

export function addEntry(book, { customerId, name, kind, amount, note = '' }, now = Date.now()) {
  if (!['credit', 'payment'].includes(kind)) throw Error('intent')
  if (!Number.isSafeInteger(amount) || amount < 1 || amount > 9999999) throw Error('amount')
  if (!customerId) {
    book = addCustomer(book, name)
    customerId = book.customers.at(-1).id
  }
  if (!book.customers.some((c) => c.id === customerId)) throw Error('name')
  if (kind === 'payment' && amount > balance(book.entries, customerId)) throw Error('over')
  const item = {
    id: makeId(),
    customerId,
    kind,
    amount,
    note: note.trim().slice(0, 100),
    at: now,
  }
  return { ...book, entries: [item, ...book.entries] }
}

export function undoLast(book, id) {
  if (!id || book.entries[0]?.id !== id) throw Error('stale')
  return { ...book, entries: book.entries.slice(1) }
}

export function ledgerCsv(book) {
  const quote = (raw) => {
    const value = String(raw)
    return '"' + (/^\s*[=+\-@]/.test(value) ? "'" : '') + value.replaceAll('"', '""') + '"'
  }
  const data = book.entries.map((t) => [
    new Date(t.at).toISOString(),
    book.customers.find((c) => c.id === t.customerId).name,
    t.kind,
    t.amount,
    t.note,
    t.id,
  ])
  return (
    '\uFEFF' +
    [['Timestamp (UTC)', 'Customer', 'Type', 'Amount (PKR)', 'Note', 'Entry ID'], ...data]
      .map((row) => row.map(quote).join(','))
      .join('\r\n')
  )
}

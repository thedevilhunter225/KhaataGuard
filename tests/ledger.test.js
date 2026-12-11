import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  addCustomer,
  addEntry,
  balance,
  demoLedger,
  emptyLedger,
  ledgerCsv,
  payments,
  undoLast,
} from '../src/ledger.js'
import { parseCommand } from '../src/parse.js'

test('credit and repayment post to the same named account, then undo restores the debt', () => {
  const start = demoLedger()
  const credit = addEntry(start, parseCommand('Ali ke 450 rupay chawal ke likh do', start.customers))
  const paid = addEntry(credit, parseCommand('علی نے تین سو واپس کر دیے', credit.customers))
  assert.equal(balance(start.entries, 'c0'), 2950)
  assert.equal(balance(credit.entries, 'c0'), 3400)
  assert.equal(balance(paid.entries, 'c0'), 3100)
  assert.equal(balance(paid.entries), balance(start.entries) + 150)
  assert.deepEqual(undoLast(paid, paid.entries[0].id), credit)
  assert.throws(() => undoLast(paid, credit.entries[0].id), /stale/)
})

test('new accounts, duplicates, invalid amounts and overpayments', () => {
  const entry = { name: 'Sara Ahmed', kind: 'credit', amount: 250 }
  const start = addEntry(emptyLedger(), entry)
  assert.equal(start.customers.length, 1)
  assert.throws(() => addCustomer(start, 'سارہ احمد'), /exists/)
  for (const amount of [0, -1, 0.5, NaN, Infinity, 10000000])
    assert.throws(() => addEntry(emptyLedger(), { ...entry, amount }), /amount/)
  const payment = { customerId: start.customers[0].id, kind: 'payment', amount: 250 }
  assert.throws(() => addEntry(start, { ...payment, amount: 251 }), /over/)
  assert.equal(balance(addEntry(start, payment).entries), 0)
  assert.equal(start.entries.length, 1)
})

test('Pakistan business day rolls over at 19:00 UTC', () => {
  const midnight = Date.parse('2026-01-03T19:00:00Z')
  const rows = [
    { at: midnight - 1, kind: 'payment', amount: 150 },
    { at: midnight, kind: 'payment', amount: 300 },
  ]
  assert.equal(payments(rows, midnight - 1), 150)
  assert.equal(payments(rows, midnight), 300)
  assert.equal(payments(demoLedger(midnight).entries, midnight), 1800)
})

test('CSV preserves Urdu, escapes quotes and treats notes as text', () => {
  const book = addEntry(emptyLedger(), { name: 'علی', note: '=1+2,"test"', kind: 'credit', amount: 50 })
  assert.ok(ledgerCsv(book).includes('"علی","credit","50","\'=1+2,""test"""'))
})

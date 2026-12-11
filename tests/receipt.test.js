import assert from 'node:assert/strict'
import test from 'node:test'
import { inspectReceipt } from '../src/receiptChecks.js'
import { inspectLayout } from '../src/receiptVision.js'

const receipt = `JazzCash
Rs. 1,250.50
Transaction ID: 285731649026
Date: 19 Feb 2025
Time: 04:26 PM
Sender: Noor
Sender Mobile: 0300 0000000`
const now = Date.parse('2025-02-19T11:30:00Z') // 16:30 in Pakistan
const scan = (text, options) =>
  inspectReceipt({ text, typography: 'pass', confidence: 92, ...options }, now)
const status = (scan, id) => scan.checks.find((c) => c.id === id).status

test('reads an English wallet layout and provides a bilingual explanation of each heuristic', () => {
  const summary = scan(receipt)
  assert.equal(summary.risk, 'low')
  assert.equal(summary.provider, 'JazzCash')
  assert.equal(summary.sender, 'Noor')
  assert.equal(summary.transactionId, '285731649026')
  assert.equal(summary.amount, 1250.5)
  assert.equal(summary.timestamp, '19 Feb 2025 04:26 PM')
  assert.deepEqual(
    summary.checks.map((c) => c.id),
    ['type', 'id', 'time', 'sender'],
  )
  assert.ok(summary.checks.every((c) => c.status === 'pass' && c.detail && c.detailUr))
})

test('handles common variants and prioritizes the printed clock over a status bar', () => {
  const alternate =
    '18:49\nEasy Paisa\n450 PKR\nTID\n384623105478\nFeb 19, 2025 at 16:30:02\nFrom\n+92 300 0000000'
  const result = scan(alternate)
  assert.equal(result.provider, 'EasyPaisa')
  assert.equal(result.transactionId, '384623105478')
  assert.equal(result.timestamp, 'Feb 19, 2025 16:30:02')
  assert.equal(result.amount, 450)
  assert.equal(result.risk, 'low')
})

test('requires positive evidence before returning low risk', () => {
  for (const text of [
    '',
    'JazzCash',
    'Transaction ID 000000000',
    receipt.replace('JazzCash', 'Another wallet'),
    receipt + '\nEasyPaisa',
    receipt.replace('Rs. 1,250.50', 'PKR -15'),
    receipt + '\nPayment failed',
    receipt + '\nPending',
  ]) {
    assert.equal(scan(text).risk, 'review')
  }
  assert.equal(scan(receipt, { confidence: 30 }).risk, 'review')
  assert.equal(scan(receipt, { typography: 'unknown' }).risk, 'review')
  assert.equal(scan(receipt.replace('0300 0000000', '0300 XXX****')).risk, 'review')
  assert.equal(status(scan('18:27\nDate: 18 Feb 2025'), 'time'), 'unknown')
})

test('rejects impossible or future calendar values and tolerates limited clock drift', () => {
  for (const bad of ['2025-02-29', '31/04/2024', '20 February 2025', '01.13.2025']) {
    assert.equal(status(scan(receipt.replace('19 Feb 2025', bad)), 'time'), 'warn')
  }
  assert.equal(status(scan(receipt.replace('19 Feb 2025', '29/02/2024')), 'time'), 'pass')
  for (const bad of ['16:41', '13:59 PM', '19:99', '03:01:61 AM']) {
    assert.equal(status(scan(receipt.replace('04:26 PM', bad)), 'time'), 'warn')
  }
  assert.equal(status(scan(receipt.replace('04:26 PM', '16:39')), 'time'), 'pass')
  assert.equal(status(scan(receipt, { misaligned: true }), 'time'), 'warn')
})

test('multiple independent warnings trigger a high-risk result', () => {
  const oddId = receipt.replace('285731649026', 'X7-42')
  assert.equal(scan(oddId).risk, 'review')
  assert.equal(scan(oddId, { typography: 'warn' }).risk, 'high')
  assert.equal(scan(oddId.replace('0300 0000000', '01234')).risk, 'high')
  assert.equal(status(scan(receipt + '\nSender mobile 0310 0000000'), 'sender'), 'warn')
  assert.equal(status(scan(receipt + '\nReference ID 3829481036'), 'id'), 'warn')
  assert.equal(status(scan('Transaction ID: ABCDEFGH'), 'id'), 'warn')
  assert.equal(status(scan('Transaction ID: 000000000'), 'id'), 'warn')
})

// Simulate OCR rectangles over a canvas of vertical strokes. Vary a single
// factor at a time to prove the pixel check is independent of the text.
function layout({ weight = 1, offset = 0, height = 10 } = {}) {
  const data = new Uint8ClampedArray(128 * 100 * 4).fill(255)
  const rows = []
  const word = (row, text, x, y, h, strokeWidth) => {
    rows.push([5, 1, 1, 1, row, 1, x, y, 32, h, 99, text].join('\t'))
    for (let j = y; j < y + h; j++) {
      for (let i = x; i < x + 32; i += 4) {
        const index = (j * 128 + i) * 4
        data.fill(0, index, index + 4 * strokeWidth)
      }
    }
  }
  word(1, 'TID', 0, 0, 10, 1)
  word(1, '123456789', 48, 0, 10, 1)
  word(2, 'Time', 0, 30, 10, 1)
  word(2, '16:30', 48, 30 + offset, height, weight)
  word(3, 'Mobile', 0, 60, 10, 1)
  word(3, '03000000000', 48, 60, 10, 1)
  return inspectLayout(rows.join('\n'), { width: 128, height: 100, data })
}

test('detects changes in digit height, ink coverage and time alignment', () => {
  assert.deepEqual(layout(), { typography: 'pass', misaligned: false })
  assert.equal(layout({ height: 16 }).typography, 'warn')
  assert.equal(layout({ weight: 2 }).typography, 'warn')
  assert.deepEqual(layout({ offset: 7 }), { typography: 'pass', misaligned: true })
})

test('compares digits within a prominently styled amount, ignoring small decimal places', () => {
  const tsv = ['5 1 1 1 1 1 0 0 12 18 99 PKR', '5 1 1 1 1 2 20 0 50 18 99 450.00']
    .join('\n')
    .replaceAll(' ', '\t')
  const boxes = '4 20 0 27 15 0\n5 28 0 36 15 0\n0 37 0 45 15 0\n0 48 0 54 7 0\n0 55 0 61 7 0'
  const pixels = { height: 18 }
  assert.equal(inspectLayout(tsv, pixels, boxes).typography, 'unknown')
  assert.equal(inspectLayout(tsv, pixels, boxes.replace('36 15', '36 8')).typography, 'warn')
})

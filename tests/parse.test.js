import { test } from 'node:test'
import assert from 'node:assert/strict'
import { normalizeName, parseCommand, toUrduName } from '../src/parse.js'

const customers = [
  { id: 'A', name: 'Ali Khan' },
  { id: 'B', name: 'Sara Ahmed' },
  { id: 'C', name: 'Saeed', urdu: 'سعید' },
]

test('both demonstration commands produce a single entry for Ali Khan', () => {
  const ali = { ok: true, customerId: 'A', name: 'Ali Khan' }
  for (const [input, note] of [
    ['Ali ke 450 rupay chawal ke likh do', 'chawal'],
    ['علی کے ۴۵۰ روپے چاول کے لکھ دو', 'چاول'],
    ['عَلِی کے چار سو پچاس روپے چاول کے لکھ دو۔', 'چاول'],
    ['علي کے ساڑھے چار سو روپے چاول کے لکھ 2', 'چاول'],
  ]) {
    assert.deepEqual(
      parseCommand(input, customers),
      { ...ali, kind: 'credit', amount: 450, note },
      input,
    )
  }
  for (const input of [
    'Ali ne 300 wapas kar diye',
    'علی نے تین سو واپس کر دیے',
    'علی نے ٣٠٠ روپے جمع کرائے',
    'Ali ne 300 rupay de diye',
    'Ali Khan paid three hundred',
    'Ali ne teen so wapis kr diye',
  ]) {
    const result = parseCommand(input, customers)
    assert.deepEqual(result, { ...ali, kind: 'payment', amount: 300, note: '' }, input)
  }
})

test('names are resolved across scripts and optional customer aliases', () => {
  for (const [name, urdu] of [
    ['Ali Khan', 'علی خان'],
    ['Sara Ahmed', 'سارہ احمد'],
    ['Bilal Hassan', 'بلال حسن'],
    ['Ayesha Malik', 'عائشہ ملک'],
    ['Usman Tariq', 'عثمان طارق'],
    ['Fatima Noor', 'فاطمہ نور'],
  ]) {
    assert.equal(toUrduName(name), urdu)
    assert.equal(normalizeName(urdu), normalizeName(name))
  }
  assert.equal(normalizeName('  SARAH   Ahmad '), normalizeName('سارا احمد'))
  assert.equal(parseCommand('سعید کے ۲۵۰ روپے لکھ دو', customers).customerId, 'C')
  assert.equal(parseCommand('Add Rs. 500 for Sara', customers).customerId, 'B')
  assert.equal(parseCommand('Sarah ke 450 rupay likh do', customers).customerId, 'B')
})

test('new account names and shop items are preserved', () => {
  assert.deepEqual(parseCommand('bushra ke 750 rupay silai ke likh do', customers), {
    ok: true,
    customerId: null,
    name: 'Bushra',
    amount: 750,
    kind: 'credit',
    note: 'silai',
  })
  assert.deepEqual(parseCommand('فائزہ کے ۵۰۰ روپے سلائی کے لکھ دو', customers), {
    ok: true,
    customerId: null,
    name: 'فائزہ',
    amount: 500,
    kind: 'credit',
    note: 'سلائی',
  })
  assert.equal(parseCommand('Ali ke 500 rupay daal ke likh do').note, 'daal')
  assert.equal(parseCommand('Ali ke 500 rupay daal do').note, '')
  assert.equal(parseCommand('Ali ke chawal ke 250 likh do').note, 'chawal')
})

test('amounts support Urdu numbers, grouped digits and mixed speech', () => {
  for (const [phrase, amount] of [
    ['chaar sau pachaas', 450],
    ['چار سو پچیس', 425],
    ['پونے دو سو', 175],
    ['ڈیڑھ ہزار', 1500],
    ['ڈھائی سو', 250],
    ['۲٬۵۰۰', 2500],
    ['دو ہزار چار سو پچھتر', 2475],
    ['sawa teen hazaar', 3250],
    ['do sau', 200],
    ['دو', 2],
    ['دو لاکھ پچاس ہزار', 250000],
    ['1,50,005', 150005],
    ['99,99,999', 9999999],
    ['1', 1],
    ['2 hazaar 500', 2500],
    ['three hundred and fifty-five', 355],
  ])
    assert.equal(parseCommand('Ali ke ' + phrase + ' rupay likh do').amount, amount, phrase)
})

test('declines uncertain names, mismatched directions and multiple amounts', () => {
  const twoAlis = [...customers, { id: 'D', name: 'علی رضا' }]
  assert.deepEqual(parseCommand('Ali paid 450', twoAlis), { ok: false, error: 'ambiguous' })
  assert.equal(parseCommand('Ali Khan paid 450', twoAlis).customerId, 'A')
  for (const [input, error] of [
    ['Ali aur Sara ke 500 rupay likh do', 'ambiguous'],
    ['Ali ne 400 aur 500 diye', 'ambiguous'],
    ['Ali paid 25 50', 'ambiguous'],
    ['Ali ko 500 wapas kar diye', 'ambiguous'],
    ['paid 250 to Ali', 'ambiguous'],
    ['Ali paid one hundred or ten', 'ambiguous'],
    ['Has Ali paid 500?', 'intent'],
    ['Ali paid nothing', 'amount'],
    ['Ali ke chawal ke likh do', 'amount'],
    ['Ali ke 450', 'intent'],
    ['Ali ne 300 wapas nahi kiye', 'intent'],
    ['علی کے ۱۰۰ روپے مت لکھو', 'intent'],
    ["Ali didn't pay 500", 'intent'],
    ['450 rupay chawal ke likh do', 'name'],
    ['لکھ دو ۵۰۰ روپے', 'name'],
    ['paid 400', 'name'],
    ['Ali paid -50', 'amount'],
    ['Ali paid 1.5', 'amount'],
    ['Ali paid 5,00', 'amount'],
    ['Ali paid 0', 'amount'],
    ['Ali paid 10000000', 'amount'],
  ])
    assert.deepEqual(parseCommand(input, customers), { ok: false, error }, input)
})

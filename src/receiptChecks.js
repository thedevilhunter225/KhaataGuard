// Screening heuristics only. There is no authoritative bank or wallet lookup.
const check = (id, status, detail, detailUr) => ({ id, status, detail, detailUr })

const idLabel =
  /\b(?:(?:transaction|trans|txn|trx|reference|ref)\.?\s*(?:[i1l]d|number|no\.?|#)|t[i1l]d|trx|txn)\s*[:#=–-]?\s*/i
const senderLabel =
  /^(?:sender(?:'s)?|from|sent by|paid by|received from)\b\s*(?:(?:name|mobile|phone|account|number|msisdn)\b)?\s*(?:number\b|no\b\.?)?\s*[:=–-]?\s*/i
const money = /\b(?:pkr|rs\.?|rupees)\s*[:=]?\s*([\d,]+(?:\.\d{1,2})?)(?![.\d])/i
const reverseMoney = /(?:^|\s)([\d,]+(?:\.\d{1,2})?)\s*(?:pkr|rs|rupees)\b/i

function readAmount(text) {
  const raw = (text.match(money) ?? text.match(reverseMoney))?.[1]
  if (!raw || !/^(?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d{1,2})?$/.test(raw)) return null
  const value = Number(raw.replaceAll(',', ''))
  return value > 0 && Number.isSafeInteger(Math.round(value * 100)) ? value : null
}

function readId(text) {
  const ids = text.split(/\r?\n/).flatMap((line, index, lines) => {
    const label = idLabel.exec(line)
    if (!label) return []
    const sameLine = line.slice(label.index + label[0].length).trim()
    const value = sameLine || lines[index + 1]?.trim() || ''
    const id = value.match(/^[a-z\d]+(?:[-/][a-z\d]+)*/i)?.[0]
    return id && (sameLine || /\d/.test(id)) ? [id] : []
  })
  const id = ids[0] ?? null
  let result
  if (!id) {
    result = check(
      'id',
      'unknown',
      'No readable transaction ID.',
      'ٹرانزیکشن آئی ڈی پڑھنے میں نہیں آئی۔',
    )
  } else if (new Set(ids).size > 1) {
    result = check('id', 'warn', 'Different transaction IDs found.', 'مختلف ٹرانزیکشن آئی ڈیز ملی ہیں۔')
  } else if (/^(\d)\1{7,}$/.test(id)) {
    result = check('id', 'warn', 'The ID repeats one digit.', 'آئی ڈی میں ایک ہی ہندسہ بار بار آیا ہے۔')
  } else if (!/^\d{8,20}$/.test(id)) {
    // Deliberately broad sample rule, not a provider specification.
    result = check(
      'id',
      'warn',
      'Unusual ID. Expected 8–20 digits.',
      'آئی ڈی غیر معمولی ہے۔ عموماً ۸ سے ۲۰ ہندسے ہوتے ہیں۔',
    )
  } else {
    result = check(
      'id',
      'pass',
      'ID fits the expected number pattern.',
      'آئی ڈی کے ہندسوں کی ساخت درست لگتی ہے۔',
    )
  }
  return { transactionId: id, result }
}

function readSender(text) {
  const lines = text
    .trim()
    .split(/\n+/)
    .map((line) => line.trim())
  const candidates = []
  for (const [i, line] of lines.entries()) {
    if (!senderLabel.test(line)) continue
    const value = line.replace(senderLabel, '').trim()
    const next = lines[i + 1] ?? ''
    if (value) candidates.push(value)
    if (/^(?:\+?92|03|[x*])[\d\s()x*-]+$/i.test(next)) candidates.push(next)
  }

  const numbers = candidates
    .map((value) => value.match(/(?:\+?\d|[*x])[\s\d()*x–-]{3,}[\d*x]/i)?.[0])
    .filter(Boolean)
    .map((number) => number.replace(/[\s()–-]/g, '').replace(/^\+?923/, '03'))
  const sender = candidates.find((value) => /[a-z]{2,}/i.test(value)) ?? numbers[0] ?? null
  const visible = numbers.filter((n) => !/[x*]/i.test(n))
  let result
  if (new Set(visible).size > 1) {
    result = check('sender', 'warn', 'Conflicting sender numbers.', 'بھیجنے والے کے مختلف نمبر ملے ہیں۔')
  } else if (visible.some((n) => !/^03\d{9}$/.test(n))) {
    result = check(
      'sender',
      'warn',
      'Unexpected Pakistani mobile format.',
      'بھیجنے والے کا موبائل نمبر پاکستانی فارمیٹ میں نہیں۔',
    )
  } else if (!visible.length) {
    result = check(
      'sender',
      'unknown',
      'Sender mobile missing or masked.',
      'بھیجنے والے کا نمبر نہیں ملا یا چھپا ہوا ہے۔',
    )
  } else {
    result = check(
      'sender',
      'pass',
      'Sender mobile fits a Pakistani format.',
      'موبائل نمبر پاکستانی فارمیٹ میں ہے۔',
    )
  }
  return { sender, result }
}

const months = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec']
const monthName = '(' + months.join('|') + ')[a-z]*'
const dayFirst = new RegExp('\\b(\\d{1,2})[ .-]+' + monthName + '[ ,.\\-]+(\\d{4})\\b', 'i')
const monthFirst = new RegExp('\\b' + monthName + '[ .-]+(\\d{1,2})[ ,.\\-]+(\\d{4})\\b', 'i')

function readDate(text) {
  // Numeric local dates use day/month/year. ISO dates are unambiguous.
  let m = text.match(/\b(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})\b/)
  if (m) return { raw: m[0], year: +m[1], month: +m[2], day: +m[3] }
  m = text.match(/\b(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})\b/)
  if (m) return { raw: m[0], year: +m[3], month: +m[2], day: +m[1] }
  m = text.match(dayFirst)
  if (m) return { raw: m[0], year: +m[3], month: months.indexOf(m[2].toLowerCase()) + 1, day: +m[1] }
  m = text.match(monthFirst)
  if (m) return { raw: m[0], year: +m[3], month: months.indexOf(m[1].toLowerCase()) + 1, day: +m[2] }
  return null
}

const clockPattern = /\b(\d{1,2}):(\d{2})(?::(\d{2}))?[ \t]*(am|pm)?\b/i
function readTime(text, misaligned, now) {
  const date = readDate(text)
  // Prefer a labelled row over the time in the phone status bar.
  const lines = text.split('\n')
  const clock =
    lines.find((line) => /\btime\b/i.test(line) && clockPattern.test(line))?.match(clockPattern) ??
    lines
      .find((line) => date && line.includes(date.raw) && clockPattern.test(line))
      ?.match(clockPattern) ??
    lines.slice(1).join('\n').match(clockPattern)
  const timestamp = [date?.raw, clock?.[0].trim()].filter(Boolean).join(' ') || null
  const hour = Number(clock?.[1] || 0)
  const minute = Number(clock?.[2] || 0)
  const second = Number(clock?.[3] || 0)
  const period = clock?.[4]?.toLowerCase()
  const invalidClock = minute >= 60 || second >= 60 || (period ? hour < 1 || hour > 12 : hour > 23)
  const hour24 = period ? (hour % 12) + (period === 'pm' ? 12 : 0) : hour
  const local = date && new Date(Date.UTC(date.year, date.month - 1, date.day, hour24, minute, second))
  const badDate =
    date &&
    (date.year < 2000 ||
      local.getUTCFullYear() !== date.year ||
      local.getUTCMonth() + 1 !== date.month ||
      local.getUTCDate() !== date.day)
  let result
  if (badDate || invalidClock) {
    result = check('time', 'warn', 'Invalid calendar date or clock time.', 'تاریخ یا وقت درست نہیں۔')
  } else if (local && local.getTime() - 5 * 3600000 > now + 10 * 60000) {
    result = check(
      'time',
      'warn',
      'Timestamp is in the future (PKT).',
      'پاکستانی وقت کے مطابق یہ مستقبل کا وقت ہے۔',
    )
  } else if (misaligned) {
    result = check(
      'time',
      'warn',
      'Date or time sits off its label line.',
      'تاریخ یا وقت اپنی سطر سے ہٹا ہوا ہے۔',
    )
  } else if (!clock || !date) {
    result = check(
      'time',
      'unknown',
      'Could not read a full date and time.',
      'مکمل تاریخ اور وقت نہیں پڑھ سکے۔',
    )
  } else {
    result = check(
      'time',
      'pass',
      'Plausible date and time. Check recency.',
      'تاریخ اور وقت ممکن ہیں۔ دیکھیں ادائیگی حالیہ ہے یا نہیں۔',
    )
  }
  return { timestamp, result }
}

export function inspectReceipt({ text, confidence, typography, misaligned }, now = Date.now()) {
  const easyPaisa = /\beasy\s*paisa\b/i.test(text)
  const jazzCash = /\bjazz\s*cash\b/i.test(text)
  const provider = easyPaisa === jazzCash ? 'Unknown' : easyPaisa ? 'EasyPaisa' : 'JazzCash'
  const amount = readAmount(text)
  const { transactionId, result: idCheck } = readId(text)
  const { sender, result: senderCheck } = readSender(text)
  const { timestamp, result: timeCheck } = readTime(text, misaligned, now)
  let typeCheck
  if (typography === 'warn') {
    typeCheck = check(
      'type',
      'warn',
      'Digits differ in size or weight.',
      'ہندسوں کا سائز یا موٹائی مختلف ہے۔',
    )
  } else if (typography === 'pass') {
    typeCheck = check(
      'type',
      'pass',
      'Detail digits look consistent.',
      'تفصیلات میں ہندسوں کی لکھائی ملتی ہے۔',
    )
  } else {
    typeCheck = check(
      'type',
      'unknown',
      'Too few clear digits to compare.',
      'موازنے کے لیے واضح ہندسے کم ہیں۔',
    )
  }
  const checks = [typeCheck, idCheck, timeCheck, senderCheck]
  const warnings = checks.filter((c) => c.status === 'warn').length
  const paymentWarning =
    /\b(?:pending|unsuccessful|failed|cancelled|canceled|reversed|declined|processing|refunded)\b/i.test(
      text,
    )
  // Missing evidence is never a pass. A single layout difference is weak evidence.
  let risk = 'review'
  if (provider !== 'Unknown' && confidence >= 60) {
    if (warnings >= 2) risk = 'high'
    else if (amount && !paymentWarning && checks.every((c) => c.status === 'pass')) risk = 'low'
  }
  return { risk, provider, amount, transactionId, timestamp, sender, checks, paymentWarning }
}

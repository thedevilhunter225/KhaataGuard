// Parse short, spoken ledger entries locally. Keep the original spelling for
// display, but compare Urdu and Roman Urdu words with normalized lookup keys.
function fold(text) {
  return String(text ?? '')
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[\u0640\u064b-\u065f\u0670\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g, '')
    .replace(/[يى]/g, 'ی')
    .replace(/ك/g, 'ک')
    .replace(/[ةۀه]/g, 'ہ')
    .trim()
    .replace(/\s+/g, ' ')
}

const names = new Map()
const urdu = new Map()
for (const entry of [
  'علی ali',
  'خان khan',
  'سارہ sara sarah سارا',
  'احمد ahmed ahmad',
  'بلال bilal bilaal',
  'حسن hassan hasan',
  'عائشہ ayesha aisha aysha عایشہ',
  'ملک malik',
  'عثمان usman osman',
  'طارق tariq tarik',
  'فاطمہ fatima fatimah',
  'نور noor nur',
  'محمد muhammad mohammed mohammad',
  'عمر umar omar',
  'عمران imran',
  'عامر amir aamir',
  'حمزہ hamza',
  'حسین hussain husain',
  'حیدر haider haidar',
  'سلمان salman',
  'ارسلان arslan arsalan',
  'کامران kamran',
  'رضا raza',
  'یوسف yusuf yousuf',
  'جاوید javed javaid',
  'وقاص waqas',
  'اختر akhtar',
  'شاہد shahid',
  'عابد abid',
  'طلحہ talha',
  'اسلم aslam',
  'زین zain',
  'حارث haris',
  'فہد fahad',
  'فیصل faisal',
  'نعمان noman nauman',
  'عبداللہ abdullah',
  'رحمان rehman rahman',
  'وقار waqar',
  'عادل adil',
  'نادیہ nadia',
  'آمنہ amna',
  'مریم maryam mariam',
  'زینب zainab',
  'حنا hina',
  'ثنا sana ثناء',
  'عالیہ alia aalia',
  'نائلہ naila',
  'خدیجہ khadija',
  'اسماء asma اسما',
  'صبا saba',
  'بیبی bibi',
  'بیگم begum',
  'زہرا zahra zehra',
  'اقرا iqra اقراء',
  'سدرا sidra',
  'ناز naz naaz',
]) {
  const [script, key, ...variants] = entry.split(' ')
  urdu.set(key, script)
  for (const variant of [script, key, ...variants]) names.set(fold(variant), key)
}

export function normalizeName(text) {
  return fold(text)
    .split(' ')
    .map((word) => names.get(word) ?? word)
    .join(' ')
}

export function toUrduName(text) {
  return String(text ?? '')
    .trim()
    .split(/\s+/)
    .map((word) => (/\p{Script=Arabic}/u.test(word) ? word : (urdu.get(normalizeName(word)) ?? word)))
    .join(' ')
}

function words(text) {
  return new Set(fold(text).split(' '))
}

// Urdu tens have irregular unit forms. Each row represents a group of ten.
const numbers = new Map()
const rows = [
  ['صفر ایک دو تین چار پانچ چھ سات آٹھ نو', 'zero ek do teen chaar paanch chhe saat aath nau'],
  [
    'دس گیارہ بارہ تیرہ چودہ پندرہ سولہ سترہ اٹھارہ انیس',
    'das gyarah barah terah chaudah pandrah solah satrah atharah unees',
  ],
  [
    'بیس اکیس بائیس تئیس چوبیس پچیس چھبیس ستائیس اٹھائیس انتیس',
    'bees ikkees baees teis chaubees pachees chhabbees sattais athais untees',
  ],
  [
    'تیس اکتیس بتیس تینتیس چونتیس پینتیس چھتیس سینتیس اڑتیس انتالیس',
    'tees iktees battees taintees chauntees paintees chhattees saintees artees untalees',
  ],
  [
    'چالیس اکتالیس بیالیس تینتالیس چوالیس پینتالیس چھیالیس سینتالیس اڑتالیس انچاس',
    'chalees iktalees bayalees taintalees chawalees paintalees chhiyalees saintalees artalees unchaas',
  ],
  [
    'پچاس اکیاون باون ترپن چون پچپن چھپن ستاون اٹھاون انسٹھ',
    'pachaas ikyawan bawan tirpan chawan pachpan chhappan sattawan athawan unsath',
  ],
  [
    'ساٹھ اکسٹھ باسٹھ تریسٹھ چونسٹھ پینسٹھ چھیاسٹھ سڑسٹھ اڑسٹھ انہتر',
    'saath iksath basath tirsath chaunsath painsath chhiyasath sarsath arsath unhattar',
  ],
  [
    'ستر اکہتر بہتر تہتر چوہتر پچھتر چھہتر ستتر اٹھتر اناسی',
    'sattar ikhattar bahattar tihattar chauhattar pachhattar chhihattar sataatar athattar unasi',
  ],
  [
    'اسی اکیاسی بیاسی تراسی چوراسی پچاسی چھیاسی ستاسی اٹھاسی نواسی',
    'assi ikyasi bayasi tirasi chaurasi pachasi chhiyasi satasi athasi nawasi',
  ],
  [
    'نوے اکانوے بانوے ترانوے چورانوے پچانوے چھیانوے ستانوے اٹھانوے ننانوے',
    'navay ikanve banve tiranve chauranve pachanve chhiyanve satanve athanve ninanve',
  ],
]
rows.forEach((row, tens) =>
  row.forEach((line) =>
    line.split(' ').forEach((word, unit) => {
      numbers.set(fold(word), tens * 10 + unit)
    }),
  ),
)
const english =
  'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(
    ' ',
  )
english.forEach((word, n) => numbers.set(word, n))
const englishTens = 'twenty thirty forty fifty sixty seventy eighty ninety'.split(' ')
englishTens.forEach((word, i) => numbers.set(word, 20 + i * 10))
for (const [n, spellings] of Object.entries({
  1: 'aik ik',
  2: 'dou',
  3: 'tin',
  4: 'char',
  5: 'panch',
  6: 'چھے che chay cheh chayh chah chhay',
  7: 'sat',
  8: 'ath',
  9: 'naw',
  11: 'gyara',
  12: 'bara',
  13: 'tera',
  15: 'pandra',
  20: 'bees bis',
  21: 'ikees',
  25: 'pachis pachees pacchees',
  30: 'tees tis',
  35: 'paintees pentis',
  40: 'chalis chaalis',
  45: 'pentalis',
  50: 'pachas pachass',
  60: 'sath',
  75: 'pachattar pachhatar pachatar',
  80: 'asi',
  90: 'naway nabbe',
  1.5: 'ڈیڑھ derh dedh',
  2.5: 'ڈھائی dhai dhaai',
}))
  for (const word of words(spellings)) numbers.set(word, Number(n))

const scales = new Map()
for (const [n, variants] of [
  [100, 'سو sau sao so sou hundred'],
  [1000, 'ہزار hazar hazaar hajar thousand'],
  [100000, 'لاکھ lakh lac laakh'],
])
  for (const word of words(variants)) scales.set(word, n)
const adjustments = new Map()
for (const [n, variants] of [
  [0.5, 'ساڑھے saaray saray sarhe saarhe sadhe saadhe saare'],
  [0.25, 'سوا sawa sava'],
  [-0.25, 'پونے paune ponay pone'],
])
  for (const word of words(variants)) adjustments.set(word, n)

const credit = words(
  'ادھار ادہار قرض بقایا باقی udhaar udhar udar qarz karz credit debt owes borrowed baqi baki',
)
const record = words(
  'لکھ لکھو درج چڑھا چڑھاؤ ڈال ڈالو لکھدو لکھدیں لکھلو likh likho likhdo likhlo darj chadha charha dalo daalo add record',
)
const payment = words(
  'واپس واپسی واپیس جمع وصول ادا ادائیگی ملے ملیں ملی ملا wapas wapis vaapas vapas waapis waapas jama jamaa wasool wasul ada adaa adai adaaigi adaigi paid repaid returned payment received milay mile mila',
)
const negation = words(
  'نہیں نہ مت نا غلط منسوخ حذف nahin nahi naheen nhi mat cancel undo delete remove wrong not never didnt dont isnt doesnt unpaid',
)
const currency = words(
  'روپے روپیہ روپیے روپوں روپےکا روپےکی روپےکے rupay rupai rupaye rupae rupe rupiya rupya rupees rupee rupayye rupaykay rs pkr رپے',
)
const links = words(
  'کے کہ ک کی کا کو پر نے سے نام کھاتے کھاتہ کھاتا khaata khata khate khaate لیے لئے میں ko ka ke kay k ki kee ne nay se say pe par naam liye liay liya لیا mein main me for on from to by',
)
const filler = words(
  'آج ابھی ذرا جی صاحب پلیز براہ مہربانی جناب مسٹر aaj abhi zara ji jee please today mr',
)
const verbs = words(
  'دو دے دوں دیے دیئے دئے دیں دیا دی ڈال لو گیا گئے مل لیں کر کرو کرائے کروائے کرایا کرلو کردو کردی کردیا کردیے کردیئے کیا ہو ہوئی چکے ہیں ہے has have he is kar karo kr karlo kardo kiye kiya ki diye die diay diya diyein de dein dena lo lena do don hi mil gaya gya gaey gaye gai hai hain tha the ho hoon',
)
const conjunctions = words('اور aur and')
const alternatives = words('or یا ya')
const unsupportedAmounts = words('minus منفی negative crore کروڑ million')
const products = words(
  'چاول آٹا دودھ چینی دال تیل سلائی کپڑے سوٹ chawal chaawal atta aata doodh dudh cheeni dal daal tel silai silaai kapray kapre suit rice milk flour sugar oil',
)
const suffixHints = words('کو نے سے نام ko ne nay se say naam from by to for')
const requestVerbs = words(
  'لکھ درج چڑھا ڈال کر کروا دے likh likhwa darj chadha charha dal daal kar kr de',
)
const returns = /(?:^| )(?:مل (?:گئے|گے|گیا)|mil (?:gaye|gaey|gya|gaya)|amount received)(?: |$)/
const paidByCustomer = /(?:^| )(?:نے|ne|nay) .+ (?:diye|diay|diya|die|دیے|دیئے|دیا|دئے)(?: |$)/
const informalCredit = /(?:^| )(?:نے|ne|nay) .+ (?:لیے|لئے|لیا|liye|liya)(?: |$)/

function tokenize(text) {
  const line = String(text ?? '')
    .normalize('NFKC')
    .replace(/[۰-۹٠-٩]/g, (digit) => String(digit.charCodeAt(0) & 15))
    .replace(/٫/g, '.')
    .replace(/٬/g, ',')
  // Reject negative values, decimals and malformed grouped amounts before
  // punctuation is stripped. Accept Western and South Asian digit grouping.
  if (/[-−–]\s*\d|\d\.\d|(?:^|\s)\.\d/u.test(line)) return null
  for (const [value] of line.matchAll(/\d+(?:,\d+)+/g)) {
    if (!/^\d{1,3}(?:,\d{3})+$|^\d{1,2}(?:,\d{2})+,\d{3}$/.test(value)) return null
  }
  const raw =
    line
      .replace(/(?<=\d),(?=\d)/g, '')
      .replace(/([a-z])['’]([a-z])/gi, '$1$2')
      .match(/[\p{L}\p{M}\u200c\u200d]+|\d+/gu) ?? []
  return raw.map((display, index) => ({
    display,
    key: fold(display),
    index,
  }))
}

// Read one descending sequence such as "دو ہزار چار سو پچاس" or "4 hazaar 50".
// Reject adjacent independent amounts rather than adding them together.
function readAmount(tokens) {
  const parts = []
  let first
  let last = -1
  for (const { key, index } of tokens) {
    if (
      (key === 'do' || key === 'دو') &&
      requestVerbs.has(tokens[index - 1]?.key) &&
      !scales.has(tokens[index + 1]?.key) &&
      !currency.has(tokens[index + 1]?.key)
    )
      continue
    if (!numbers.has(key) && !scales.has(key) && !adjustments.has(key) && !/^\d+$/.test(key)) continue
    if (last !== -1 && last + 1 !== index) {
      if (
        last + 2 !== index ||
        !conjunctions.has(tokens[index - 1].key) ||
        !scales.has(tokens[last].key)
      )
        return { error: 'ambiguous' }
    }
    first ??= index
    parts.push(key)
    last = index
  }
  if (!parts.length) return { error: 'amount' }

  let amount = 0
  let ceiling = Infinity
  let i = 0
  while (i < parts.length) {
    const adjustment = adjustments.get(parts[i]) ?? 0
    if (adjustment) i++
    const key = parts[i]
    let n = 1
    if (!scales.has(key)) {
      n = numbers.get(key) ?? Number(key)
      i++
      if (englishTens.includes(key) && english.slice(1, 10).includes(parts[i])) {
        n += numbers.get(parts[i++])
      }
    }
    n += adjustment
    const scale = scales.get(parts[i]) ?? 1
    if (scale !== 1) i++
    if (scale >= ceiling || n * scale >= ceiling) return { error: 'ambiguous' }
    if (n <= 0 || !Number.isFinite(n) || ((adjustment || !Number.isInteger(n)) && scale === 1)) {
      return { error: 'amount' }
    }
    amount += n * scale
    ceiling = scale
  }
  if (!Number.isSafeInteger(amount) || amount < 1 || amount > 9_999_999) return { error: 'amount' }
  return { amount, start: first, end: last }
}

function findCustomer(name, customers) {
  const key = normalizeName(name)
  const matches = customers.filter((customer) =>
    [customer.name, customer.urdu].some((alias) => {
      if (!alias) return false
      const normalized = normalizeName(alias)
      return normalized === key || (!key.includes(' ') && normalized.startsWith(key + ' '))
    }),
  )
  return matches.length > 1 ? null : matches[0]
}

export function parseCommand(text, customers = []) {
  const fail = (error) => ({ ok: false, error })
  const tokens = tokenize(text)
  if (!tokens) return fail('amount')
  if (!tokens.length) return fail('name')
  // Dictation may render the imperative in “likh do” as the digit 2.
  // Keep the food item daal distinct from the verb in “daal do”.
  for (const token of tokens) {
    const prev = tokens[token.index - 1]?.key
    const next = tokens[token.index + 1]?.key
    if (
      token.key === '2' &&
      ['لکھ', 'کر', 'ڈال', 'likh', 'kar'].includes(prev) &&
      !scales.has(next) &&
      !currency.has(next)
    )
      token.key = 'دو'
    if (['daal', 'dal'].includes(token.key) && ['do', 'dein', 'de'].includes(next)) token.key = 'ڈال'
  }
  const keys = tokens.map((token) => token.key)
  const phrase = keys.join(' ')
  if (keys.some((key) => negation.has(key)) || /[?؟]/.test(text)) return fail('intent')
  if (keys.some((key) => unsupportedAmounts.has(key))) return fail('amount')
  if (keys.some((key) => alternatives.has(key))) return fail('ambiguous')

  const money = readAmount(tokens)
  if (money.error) return fail(money.error)

  const isPayment =
    keys.some((key) => payment.has(key)) || returns.test(phrase) || paidByCustomer.test(phrase)
  const isCredit = keys.some((key) => credit.has(key)) || informalCredit.test(phrase)
  if (!isPayment && !isCredit && !keys.some((key) => record.has(key))) return fail('intent')
  // “Ali ko” can mean money went to Ali. A repayment must come from Ali.
  if (isPayment && /(?:^| )(?:ko|کو|to)(?: |$)/.test(phrase)) return fail('ambiguous')
  if (isPayment && isCredit && !/(?:واپس|واپیس|ادا|wa+pas|wapis|repaid)/.test(phrase))
    return fail('ambiguous')

  const ignorable = (key) =>
    currency.has(key) ||
    record.has(key) ||
    payment.has(key) ||
    credit.has(key) ||
    filler.has(key) ||
    verbs.has(key)
  const before = tokens.slice(0, money.start)
  const after = tokens.slice(money.end + 1)
  const useful = (token) =>
    !ignorable(token.key) && !links.has(token.key) && !conjunctions.has(token.key)
  const prefix = before.some(useful)
  const source = prefix ? before : after
  const start = source.findIndex(useful)
  if (start === -1 || products.has(source[start].key)) return fail('name')
  let end = start + 1
  while (end < source.length && useful(source[end]) && !products.has(source[end].key)) end++
  const nameTokens = source.slice(start, end)
  if (nameTokens.length > 5) return fail('name')
  if (source.some((token) => conjunctions.has(token.key))) return fail('ambiguous')

  const spokenName = nameTokens.map((t) => t.display.replace(/^[a-z]/, (c) => c.toUpperCase())).join(' ')
  if (spokenName.length > 50 || !/\p{L}/u.test(spokenName)) return fail('name')
  const customer = findCustomer(spokenName, customers)
  if (customer === null) return fail('ambiguous')
  if (!prefix && !customer && !after.some((t) => suffixHints.has(t.key))) return fail('name')

  const note = [...before, ...after]
    .filter((token) => !nameTokens.includes(token) && !links.has(token.key) && !ignorable(token.key))
    .map((token) => token.display)
    .join(' ')

  return {
    ok: true,
    customerId: customer?.id ?? null,
    name: customer?.name ?? spokenName,
    amount: money.amount,
    kind: isPayment ? 'payment' : 'credit',
    note,
  }
}

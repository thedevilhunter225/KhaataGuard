import { createContext, useContext, useEffect, useRef } from 'react'
import { X, ArrowUpRight, ArrowDownLeft, ChevronRight, Inbox } from 'lucide-react'
import { day, money, pakistan } from './ledger'

export const Shop = createContext(null)
export const useShop = () => useContext(Shop)

export function Dialog({ title, children, close, wide = false, icon: Icon }) {
  const { t } = useShop()
  const ref = useRef()
  useEffect(() => {
    const element = ref.current
    element.showModal()
    document.body.style.overflow = 'hidden'
    return () => {
      element.close()
      document.body.style.overflow = ''
    }
  }, [])
  return (
    <dialog
      className={wide ? 'wide' : ''}
      ref={ref}
      onCancel={(e) => {
        e.preventDefault()
        close()
      }}
      aria-labelledby="dialog-title"
      onClick={(e) => {
        if (e.target === ref.current) close()
      }}
    >
      <div className="dialog-inner">
        <header className="dialog-title">
          <h2 id="dialog-title">
            {Icon && <Icon />}
            {title}
          </h2>
          <button
            type="button"
            className="icon muted"
            aria-label={t('Close', 'بند کریں')}
            onClick={close}
          >
            <X />
          </button>
        </header>
        {children}
      </div>
    </dialog>
  )
}

export function Avatar({ customer }) {
  const { ur, displayName } = useShop()
  const index =
    customer.id.startsWith('c') && customer.id.length === 2
      ? +customer.id[1]
      : customer.name.codePointAt(0)
  return (
    <span aria-hidden className={'avatar tone' + (index % 6)}>
      {displayName(customer)
        .split(/\s+/)
        .map((p) => p[0])
        .slice(0, ur ? 1 : 2)
        .join('')
        .toUpperCase()}
    </span>
  )
}

export function Amount({ value }) {
  return (
    <bdi dir="ltr" className={value >= 100000 ? 'money longer' : 'money'}>
      <span>Rs</span> {money(value)}
    </bdi>
  )
}

export const fmtDate = (date, ur, options) =>
  new Intl.DateTimeFormat(ur ? 'ur-PK' : 'en-GB', { timeZone: pakistan, ...options }).format(
    new Date(date),
  )

export function When({ at }) {
  const { ur, t, now } = useShop()
  const d = day(at)
  const label =
    d === day(now)
      ? t('Today', 'آج')
      : d === day(now - 86400000)
        ? t('Yesterday', 'کل')
        : fmtDate(at, ur, {
            month: 'short',
            day: 'numeric',
            ...(d.slice(0, 4) !== day(now).slice(0, 4) ? { year: 'numeric' } : {}),
          })
  const time = fmtDate(at, false, { hour: 'numeric', minute: '2-digit', hour12: true }).toUpperCase()
  return (
    <time dateTime={new Date(at).toISOString()}>
      {label}, <bdi>{time}</bdi>
    </time>
  )
}

export function Type({ kind }) {
  const { t } = useShop()
  const credit = kind === 'credit'
  const Icon = credit ? ArrowUpRight : ArrowDownLeft
  return (
    <span className={'tag ' + kind}>
      <Icon size={15} strokeWidth={2.3} />
      {credit ? t('Udhaar given', 'ادھار دیا') : t('Payment received', 'رقم وصول ہوئی')}
    </span>
  )
}

export function Empty({ children }) {
  return (
    <div className="empty">
      <Inbox size={32} />
      {children}
    </div>
  )
}

export function Entries({ entries, balances }) {
  const { book, t, ur, displayName, open } = useShop()
  if (!entries.length)
    return (
      <Empty>
        {!balances && book.entries.length
          ? t('No matching entries.', 'کوئی اندراج نہیں ملا۔')
          : t('Your first saved entry will appear here.', 'آپ کا پہلا اندراج یہاں نظر آئے گا۔')}
      </Empty>
    )
  return (
    <div className={balances ? 'entries account-entries' : 'entries'}>
      <div className="entry-row labels" aria-hidden>
        <span>{balances ? t('Balance after', 'باقی رقم') : t('Customer', 'گاہک')}</span>
        <span>{t('Type', 'قسم')}</span>
        <span>{t('Note', 'تفصیل')}</span>
        <span>{t('Date & time', 'تاریخ اور وقت')}</span>
        <span>{t('Amount', 'رقم')}</span>
      </div>
      {entries.map((entry, index) => {
        const c = book.customers.find((c) => c.id === entry.customerId)
        return (
          <button key={entry.id} className="entry-row" onClick={() => open('detail', { entry })}>
            {balances ? (
              <span className="row-balance">
                <span>{t('Left to pay', 'باقی رقم')} </span>
                <Amount value={balances[index]} />
              </span>
            ) : (
              <span className="person">
                <Avatar customer={c} />
                <bdi>{displayName(c)}</bdi>
              </span>
            )}
            <span>
              <Type kind={entry.kind} />
            </span>
            <span className="note">
              <bdi>{(ur && entry.noteUr) || entry.note || '—'}</bdi>
            </span>
            <When at={entry.at} />
            <span className={'entry-amount ' + entry.kind}>
              <Amount value={entry.amount} />
            </span>
            <ChevronRight size={17} className="next" />
          </button>
        )
      })}
    </div>
  )
}

export function Errors({ code }) {
  const { t } = useShop()
  const messages = {
    shop: t('Enter your shop name.', 'دکان کا نام درج کریں۔'),
    exists: t(
      'This customer already exists. Choose their name from the list.',
      'یہ گاہک پہلے سے موجود ہے۔ فہرست سے نام منتخب کریں۔',
    ),
    name: t('Enter the customer’s name.', 'گاہک کا نام درج کریں۔'),
    amount: t(
      'Use a whole amount from Rs 1 to Rs 9,999,999.',
      'ایک سے ۹۹ لاکھ ۹۹ ہزار ۹۹۹ تک پوری رقم لکھیں۔',
    ),
    intent: t(
      'Say “likh do” for credit or “wapas” for a payment.',
      'ادھار کے لیے «لکھ دو» اور ادائیگی کے لیے «واپس» بولیں۔',
    ),
    ambiguous: t(
      'I couldn’t match one entry. Try one full name, one amount and one action.',
      'ایک پورا نام، ایک رقم اور ایک عمل بتائیں۔',
    ),
    over: t(
      'The payment exceeds this customer’s balance. Check the name and amount.',
      'رقم گاہک کے بقایا سے زیادہ ہے۔ نام اور رقم چیک کریں۔',
    ),
    stale: t(
      'The ledger changed. Reload this tab before making another entry.',
      'کھاتہ تبدیل ہو گیا ہے۔ صفحہ دوبارہ کھولیں۔',
    ),
    storage: t(
      'Could not save on this device. Check browser storage and free space.',
      'اس ڈیوائس پر محفوظ نہیں ہو سکا۔ براؤزر میں جگہ چیک کریں۔',
    ),
  }
  return code ? (
    <p className="error" role="alert">
      {messages[code] || messages.storage}
    </p>
  ) : null
}

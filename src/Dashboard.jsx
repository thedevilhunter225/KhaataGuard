import { useRef, useState } from 'react'
import {
  ArrowRight,
  UsersRound,
  Mic,
  Keyboard,
  ShieldCheck,
  CloudUpload,
  Plus,
  CalendarDays,
  BookOpen,
  Wallet,
  AudioLines,
  ChevronRight,
} from 'lucide-react'
import { useShop, Amount, Entries, fmtDate } from './ui'
import { balance, payments } from './ledger'
import { parseCommand } from './parse'

export function Wave() {
  return (
    <span className="wave" aria-hidden>
      {[6, 13, 21, 10, 26, 18, 10, 16, 6].map((height, i) => (
        <i key={i} style={{ height, animationDelay: i * 0.09 + 's' }} />
      ))}
    </span>
  )
}

function VoiceCard() {
  const { t, open, ur, book } = useShop()
  const example = t('Ali ke 450 rupay likh do', 'علی کے ۴۵۰ روپے لکھ دو')
  function tryExample() {
    const draft = parseCommand(example, book.customers)
    if (draft.ok) open('entry', { ...draft, transcript: example, source: 'example' })
    else open('voice', { text: example })
  }
  return (
    <section className="voice-card panel" aria-labelledby="voice-title">
      <img className="shop-art" src={ur ? './shop.svg#rtl' : './shop.svg'} alt="" />
      <div className="voice-copy">
        <h2 id="voice-title">{t('Voice ledger', 'آواز سے اندراج')}</h2>
        <p>{t('Record udhaar or a payment in Urdu.', 'اردو میں بول کر ادھار یا وصولی لکھیں۔')}</p>
        <div className="voice-actions">
          <button className="speak" onClick={() => open('voice', { auto: true })}>
            <Mic size={21} />
            {t('Tap to speak', 'بولنے کے لیے دبائیں')}
          </button>
          <button className="type-link" onClick={() => open('voice')}>
            <Keyboard size={19} />
            {t('Type instead', 'لکھ کر درج کریں')}
          </button>
        </div>
        <button
          className="say-example"
          onClick={tryExample}
          aria-label={t('Preview example', 'مثال دیکھیں') + ' ' + example}
        >
          <AudioLines size={20} />
          <span>
            {t('Try', 'مثال')} <bdi>“{example}”</bdi>
          </span>
        </button>
      </div>
    </section>
  )
}

function ReceiptCard() {
  const { t, open } = useShop()
  const input = useRef()
  const [drag, setDrag] = useState(false)
  function select(file) {
    setDrag(false)
    if (file) open('scan', { file })
  }
  return (
    <section className="receipt-card panel" aria-labelledby="check-title">
      <h2 id="check-title">
        <ShieldCheck size={26} />
        {t('Check a receipt', 'رسید کی جانچ')}
      </h2>
      <p>
        {t(
          'Scan an Easypaisa or JazzCash screenshot for edits.',
          'ایزی پیسہ یا جاز کیش کی رسید میں تبدیلی چیک کریں۔',
        )}
      </p>
      <input
        type="file"
        hidden
        ref={input}
        accept="image/png,image/jpeg,image/webp"
        onChange={(e) => {
          select(e.target.files[0])
          e.target.value = ''
        }}
      />
      <button
        className={'drop' + (drag ? ' drag' : '')}
        onClick={() => input.current.click()}
        onDragOver={(e) => {
          e.preventDefault()
          setDrag(true)
        }}
        onDragLeave={() => setDrag(false)}
        onDrop={(e) => {
          e.preventDefault()
          select(e.dataTransfer.files[0])
        }}
      >
        <span className="upload-symbol">
          <CloudUpload size={24} />
        </span>
        <span className="upload-info">
          <strong>
            {drag
              ? t('Drop receipt here', 'یہاں چھوڑیں')
              : t('Upload screenshot', 'اسکرین شاٹ اپ لوڈ کریں')}
          </strong>
          <small>{t('PNG, JPG or WebP · Up to 10 MB', 'PNG، JPG یا WebP ۔ 10 MB تک')}</small>
        </span>
      </button>
      <button className="sample-link link" onClick={() => open('samples')}>
        {t('Try a sample receipt', 'نمونہ رسید آزمائیں')}
        <ArrowRight className="next" size={16} />
      </button>
    </section>
  )
}

export function NewButton({ customerId }) {
  const { t, open } = useShop()
  return (
    <button className="primary" onClick={() => open('entry', { customerId })}>
      <Plus size={20} />
      {t('New entry', 'نیا اندراج')}
    </button>
  )
}

function Overview() {
  const { t, book, now, go } = useShop()
  const metrics = [
    [
      BookOpen,
      t(
        <>
          <span className="total-word">Total owed</span>
          <span className="short-word">Owed</span> to you
        </>,
        'آپ کا کل بقایا',
      ),
      <Amount value={balance(book.entries)} />,
      'credit',
      'customers/owing',
    ],
    [
      Wallet,
      t('Received today', 'آج کی وصولی'),
      <Amount value={payments(book.entries, now)} />,
      'payment',
      'history/today',
    ],
    [
      UsersRound,
      t(
        <>
          <span className="total-word">Total customers</span>
          <span className="short-word">Customers</span>
        </>,
        'کل گاہک',
      ),
      book.customers.length,
      'clients',
      'customers',
    ],
  ]
  return (
    <section className="metrics" aria-label={t('Ledger totals', 'کھاتے کا خلاصہ')}>
      {metrics.map(([Icon, label, value, tone, href]) => (
        <button className={'metric panel ' + tone} key={tone} onClick={() => go(href)}>
          <span className="metric-icon">
            <Icon size={24} />
          </span>
          <span className="metric-info">
            <span>{label}</span>
            <strong>{value}</strong>
          </span>
          <ChevronRight className="next" size={18} />
        </button>
      ))}
    </section>
  )
}

function Recent() {
  const { book, t, go } = useShop()
  const [kind, filter] = useState('')
  const entries = book.entries.filter((e) => !kind || e.kind === kind).slice(0, 5)
  const options = [
    ['', t('All', 'سب')],
    ['credit', t('Udhaar', 'ادھار')],
    ['payment', t('Payments', 'وصولیاں')],
  ]
  return (
    <section className="panel listing recent">
      <div className="section-title">
        <h2>{t('Recent entries', 'حالیہ اندراجات')}</h2>
        <div
          className="choices"
          role="group"
          aria-label={t('Show recent entries', 'حالیہ اندراجات دکھائیں')}
        >
          {options.map(([key, label]) => (
            <button key={key} aria-pressed={kind === key} onClick={() => filter(key)}>
              {label}
            </button>
          ))}
        </div>
        <button className="link view-history" onClick={() => go('history' + (kind ? '/' + kind : ''))}>
          {t('View history', 'تفصیل دیکھیں')}
          <ArrowRight size={17} className="next" />
        </button>
      </div>
      <Entries entries={entries} />
    </section>
  )
}

export default function Dashboard() {
  const { ur, t, now, book, open } = useShop()
  return (
    <div className="dashboard">
      <div className="page-head">
        <div className="intro">
          <h1>{t('Shop overview', 'دکان کا خلاصہ')}</h1>
          <div className="overview-info">
            <span className="date">
              <CalendarDays size={16} />
              {fmtDate(now, ur, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })}
            </span>
            {book.demo && (
              <button
                className="demo-indicator"
                aria-label={t('Demo ledger', 'نمونہ کھاتہ')}
                onClick={() => open('settings')}
              >
                {t('Demo', 'نمونہ')}
              </button>
            )}
          </div>
        </div>
        <NewButton />
      </div>
      <Overview />
      <div className="tools">
        <VoiceCard />
        <ReceiptCard />
      </div>
      <Recent key={book.entries[0]?.id} />
    </div>
  )
}

import { useState, useEffect, useRef } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/manrope'
import '@fontsource-variable/noto-sans-arabic'
import {
  LayoutGrid,
  UsersRound,
  History as HistoryIcon,
  ChevronDown,
  Globe,
  Store,
  CheckCircle2,
  Download,
  Check,
  Volume2,
  VolumeX,
  X,
  ArrowRight,
  LockKeyhole,
  CircleHelp,
  Settings,
} from 'lucide-react'
import Dashboard from './Dashboard'
import { Shop, Dialog, Errors, useShop } from './ui'
import { Customers, History, Detail } from './Records'
import { EntryForm, CustomerForm, Voice } from './EntryForm'
import { Samples, ReceiptDialog } from './ReceiptDialog'
import { demoLedger, emptyLedger, ledgerCsv, day } from './ledger'
import { primeAudio, playFeedback, stopFeedback } from './audio'
import './style.css'

// Each GitHub Pages project on a single host shares the same storage origin.
const storageKey = 'khaataguard.v1:' + new URL('./', location.href).pathname
const dialogs = {
  voice: Voice,
  entry: EntryForm,
  customer: CustomerForm,
  samples: Samples,
  scan: ReceiptDialog,
  detail: Detail,
  settings: ShopSettings,
  help: Help,
}
const route = () => location.hash.slice(1).split('/')
function load() {
  const initial = { demo: demoLedger(), personal: emptyLedger(), active: 'demo', ur: false }
  try {
    const raw = localStorage.getItem(storageKey)
    if (!raw) return { data: initial, raw }
    const data = JSON.parse(raw)
    if (!data[data.active]?.entries || !data.demo || !data.personal) throw Error()
    return { data, raw }
  } catch {
    return { data: initial, raw: null, broken: true }
  }
}

function ShopSettings() {
  const { t, book, commit, close, announce, switchMode } = useShop()
  const [name, setName] = useState(book.shop)
  const [sound, setSound] = useState(book.sound)
  const [error, setError] = useState('')
  function save(e) {
    e.preventDefault()
    try {
      if (!name.trim()) throw Error('shop')
      commit({ ...book, shop: name.trim(), sound })
      if (!sound) stopFeedback()
      close()
      announce(t('Settings saved', 'ترتیبات محفوظ ہو گئیں'))
    } catch (e) {
      setError(e.message)
    }
  }
  function download() {
    const a = document.createElement('a')
    const url = URL.createObjectURL(new Blob([ledgerCsv(book)], { type: 'text/csv;charset=utf-8' }))
    a.href = url
    a.download = 'khaataguard-' + (book.demo ? 'demo-' : '') + day(Date.now()) + '.csv'
    a.click()
    setTimeout(() => URL.revokeObjectURL(url), 5000)
  }
  return (
    <Dialog title={t('Shop settings', 'دکان کی ترتیبات')} icon={Settings} close={close}>
      <form className="stack" onSubmit={save}>
        <label>
          {t('Shop name', 'دکان کا نام')}
          <input
            required
            maxLength={40}
            value={name}
            onChange={(e) => setName(e.target.value)}
            dir="auto"
          />
        </label>
        <button
          className="spread toggle"
          type="button"
          role="switch"
          aria-checked={sound}
          onClick={() => setSound(!sound)}
        >
          <span>
            {sound ? <Volume2 size={19} /> : <VolumeX size={19} />}
            {t('Urdu voice feedback', 'اردو میں آواز')}
          </span>
          <i />
        </button>
        <button className="primary full">
          <Check size={18} />
          {t('Save settings', 'ترتیبات محفوظ کریں')}
        </button>
        <Errors code={error} />
      </form>
      <div className="examples">
        <h3>
          {book.demo
            ? t('You’re using the demo ledger', 'آپ نمونہ کھاتہ استعمال کر رہے ہیں')
            : t('Your own ledger', 'آپ کا اپنا کھاتہ')}
        </h3>
        <p>
          {t(
            'Demo and personal entries are stored separately in this browser. Clearing site data removes both. Export records regularly.',
            'نمونہ اور ذاتی کھاتے اسی براؤزر میں الگ محفوظ ہیں۔ ڈیٹا صاف کرنے سے دونوں مٹ جائیں گے۔ باقاعدگی سے ریکارڈ ڈاؤن لوڈ کریں۔',
          )}
        </p>
        <button className="secondary full" onClick={download}>
          <Download size={18} />
          {t('Export entries as CSV', 'سی ایس وی ڈاؤن لوڈ کریں')}
        </button>
        <button
          className="link"
          onClick={() => {
            try {
              switchMode()
            } catch (e) {
              setError(e.message)
            }
          }}
        >
          {book.demo
            ? t('Switch to my own ledger', 'اپنا کھاتہ استعمال کریں')
            : t('Switch to demo ledger', 'نمونہ کھاتہ استعمال کریں')}
          <ArrowRight className="next" size={17} />
        </button>
      </div>
    </Dialog>
  )
}

function Help() {
  const { t, close } = useShop()
  return (
    <Dialog title={t('Using KhaataGuard', 'کھاتہ گارڈ کا استعمال')} icon={CircleHelp} close={close}>
      <div className="stack help">
        <h3>{t('Record one entry at a time', 'ایک بار میں ایک اندراج')}</h3>
        <p>
          {t(
            'Say “Ali ke 450 rupay chawal ke likh do” to add credit, or “Ali ne 300 wapas kar diye” for a repayment. Review the result before saving. Open the latest entry to undo it.',
            'ادھار کے لیے «علی کے ۴۵۰ روپے چاول کے لکھ دو» یا وصولی کے لیے «علی نے ۳۰۰ واپس کر دیے» کہیں۔ محفوظ کرنے سے پہلے جانچ لیں۔ آخری اندراج کھول کر ہٹا سکتے ہیں۔',
          )}
        </p>
        <h3>{t('Microphone & privacy', 'مائیکروفون اور رازداری')}</h3>
        <p>
          {t(
            'Use Chrome on HTTPS or localhost. Your browser may send speech to its recognition service. “Type instead” works without a microphone. Entries stay in this browser and anyone with access to it may see them.',
            'کروم میں محفوظ ویب سائٹ یا لوکل ہوسٹ استعمال کریں۔ براؤزر آواز اپنی سروس کو بھیج سکتا ہے۔ آپ لکھ کر بھی درج کر سکتے ہیں۔ اس براؤزر تک رسائی رکھنے والے لوگ کھاتہ دیکھ سکتے ہیں۔',
          )}
        </p>
        <h3>{t('Check your own wallet', 'اپنا اکاؤنٹ ضرور چیک کریں')}</h3>
        <p>
          {t(
            'Receipt checks read English text and compare digits, IDs, sender numbers and timestamps on this device. Even a convincing screenshot may be fake or reused. Only your own wallet can confirm a transfer.',
            'رسید کی انگریزی تحریر، ہندسوں، آئی ڈی، نمبر اور وقت کی جانچ اسی ڈیوائس پر ہوتی ہے۔ درست نظر آنے والی رسید بھی جعلی یا پرانی ہو سکتی ہے۔ اپنی ایپ میں رقم ضرور دیکھیں۔',
          )}
        </p>
      </div>
    </Dialog>
  )
}

function App() {
  const [saved, setSaved] = useState(load)
  const { data } = saved
  const { active, ur } = data
  const book = data[active]
  const [now, setNow] = useState(Date.now)
  const [[page, sub], setPage] = useState(route)
  const [modal, setModal] = useState(null)
  const [toast, setToast] = useState(null)
  const timer = useRef()
  const sequence = useRef(0)
  const t = (en, urdu) => (ur ? urdu : en)
  const displayName = (c) => (ur && c.urdu ? c.urdu : c.name)
  const close = () => setModal(null)
  function open(type, props = {}) {
    stopFeedback()
    if (book.sound && ['scan', 'voice'].includes(type)) primeAudio()
    setToast(null)
    setModal({ ...props, type, key: ++sequence.current })
  }
  function go(path) {
    close()
    location.hash = path
    window.scrollTo({ top: 0 })
  }
  function write(next) {
    if (saved.broken) throw Error('storage')
    if (localStorage.getItem(storageKey) !== saved.raw) throw Error('stale')
    const raw = JSON.stringify(next)
    localStorage.setItem(storageKey, raw)
    setSaved({ data: next, raw })
    setNow(Date.now())
  }
  const commit = (next) => write({ ...data, [active]: next })
  function switchMode() {
    write({ ...data, active: book.demo ? 'personal' : 'demo' })
    go('dashboard')
    announce(
      book.demo ? t('Using your own ledger', 'آپ کا اپنا کھاتہ') : t('Using demo ledger', 'نمونہ کھاتہ'),
    )
  }
  function announce(message, entry, customer) {
    clearTimeout(timer.current)
    setToast({ message, entry })
    timer.current = setTimeout(() => setToast(null), 5500)
    if (entry && book.sound) {
      const c = customer || book.customers.find((c) => c.id === entry.customerId)
      playFeedback(entry.kind, { amount: entry.amount, name: c?.urdu || c?.name })
    }
  }
  useEffect(() => {
    document.documentElement.lang = ur ? 'ur' : 'en'
    document.documentElement.dir = ur ? 'rtl' : 'ltr'
  }, [ur])
  useEffect(() => {
    const onHash = () => {
      window.scrollTo({ top: 0 })
      close()
      setPage(route())
    }
    window.addEventListener('hashchange', onHash)
    const interval = setInterval(() => setNow(Date.now()), 30000)
    return () => {
      clearInterval(interval)
      window.removeEventListener('hashchange', onHash)
    }
  }, [])
  const tabs = [
    ['dashboard', LayoutGrid, t('Dashboard', 'ڈیش بورڈ')],
    ['customers', UsersRound, t('Customers', 'گاہک')],
    ['history', HistoryIcon, t('History', 'تفصیل')],
  ]
  const CurrentDialog = modal && dialogs[modal.type]
  return (
    <Shop.Provider
      value={{ open, close, modal, go, t, now, ur, book, commit, announce, displayName, switchMode }}
    >
      <header className="top">
        <div className="container toolbar">
          <a className="logo" href="#dashboard" dir="ltr">
            <img src="./shield.svg" alt="" />
            <span>
              Khaata<b>Guard</b>
            </span>
          </a>
          <nav aria-label={t('Main menu', 'مین مینو')}>
            {tabs.map(([path, Icon, label]) => (
              <a
                key={path}
                href={'#' + path}
                aria-current={path === (page || 'dashboard') ? 'page' : undefined}
              >
                <Icon size={18} />
                {label}
              </a>
            ))}
          </nav>
          <div className="settings">
            <button
              className="language"
              lang={ur ? 'en' : 'ur'}
              onClick={() => {
                try {
                  write({ ...data, ur: !ur })
                  setToast(null)
                } catch (e) {
                  announce(t('Storage changed or unavailable. Reload this tab.', 'دوبارہ کھولیں۔'))
                }
              }}
            >
              <Globe size={17} />
              {ur ? 'English' : 'اردو'}
            </button>
            <button
              type="button"
              className="sound-toggle"
              aria-label={t('Urdu voice feedback', 'اردو میں آواز')}
              aria-pressed={book.sound}
              title={
                book.sound
                  ? t('Mute Urdu audio', 'اردو میں آواز بند کریں')
                  : t('Turn on Urdu audio', 'اردو میں آواز چلائیں')
              }
              onClick={() => {
                try {
                  commit({ ...book, sound: !book.sound })
                  if (book.sound) stopFeedback()
                  announce(
                    book.sound ? t('Urdu audio off', 'آواز بند ہے') : t('Urdu audio on', 'آواز کھلی ہے'),
                  )
                } catch {
                  announce(
                    t(
                      'Can’t save the audio setting. Reload this tab.',
                      'آواز کی ترتیب محفوظ نہیں ہوئی۔ صفحہ دوبارہ کھولیں۔',
                    ),
                  )
                }
              }}
            >
              {book.sound ? <Volume2 size={20} /> : <VolumeX size={20} />}
            </button>
            <span className="divider" />
            <button
              className="profile"
              onClick={() => open('settings')}
              aria-label={t('Shop settings', 'دکان کی ترتیبات')}
            >
              <span className="profile-icon">
                <Store size={20} />
              </span>
              <span className="profile-name">
                <bdi>{book.shop}</bdi>
                <small>
                  {book.demo ? t('Demo ledger', 'نمونہ کھاتہ') : t('My ledger', 'میرا کھاتہ')}
                </small>
              </span>
              <ChevronDown size={16} />
            </button>
          </div>
        </div>
      </header>
      <main className="container" key={active}>
        {saved.broken && <Errors code="storage" />}
        {page === 'customers' ? (
          <Customers sub={sub} />
        ) : page === 'history' ? (
          <History sub={sub} />
        ) : (
          <Dashboard />
        )}
        <footer>
          <span>
            <LockKeyhole size={14} />
            {t('Ledger saved in this browser', 'کھاتہ اسی براؤزر میں محفوظ ہے')}
          </span>
          <button onClick={() => open('help')}>
            <CircleHelp size={16} />
            {t('Help & privacy', 'مدد اور رازداری')}
          </button>
        </footer>
      </main>
      {CurrentDialog && <CurrentDialog key={modal.key} />}
      {toast && (
        <div role="status" className="toast">
          <CheckCircle2 size={20} />
          <span>
            {toast.message}
            {toast.entry && (
              <>
                {' '}
                · <bdi dir="ltr">Rs {toast.entry.amount.toLocaleString('en-US')}</bdi>
              </>
            )}
          </span>
          {toast.entry && (
            <button onClick={() => open('detail', { entry: toast.entry })}>{t('View', 'دیکھیں')}</button>
          )}
          <button aria-label={t('Close', 'بند کریں')} onClick={() => setToast(null)}>
            <X size={17} />
          </button>
        </div>
      )}
    </Shop.Provider>
  )
}
createRoot(document.getElementById('root')).render(<App />)

// Only the production build generates an offline worker. Browser speech
// recognition can still require an internet connection.
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js').catch(() => {
    console.info('Offline caching is unavailable in this browser.')
  })
}

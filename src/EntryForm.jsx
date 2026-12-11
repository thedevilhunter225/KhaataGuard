import { useEffect, useRef, useState } from 'react'
import {
  Check,
  Mic,
  Square,
  ArrowRight,
  Plus,
  ArrowDownLeft,
  ArrowUpRight,
  UserRoundPlus,
  PencilLine,
  Keyboard,
  ChevronRight,
  Info,
} from 'lucide-react'
import { useShop, Amount, Dialog, Errors } from './ui'
import { addCustomer, addEntry, balance } from './ledger'
import { parseCommand } from './parse'
import { Wave } from './Dashboard'
import { primeAudio, stopFeedback } from './audio'
import './entry-form.css'

export function Voice() {
  const { book, open, t, modal, close } = useShop()
  const [text, showText] = useState(modal.text || '')
  const [error, showError] = useState('')
  const [problem, setProblem] = useState('')
  const [listening, setListening] = useState(false)
  const recognition = useRef(null)
  const textbox = useRef(null)
  const examples = [
    t('Ali ke 450 rupay chawal ke likh do', 'علی کے ۴۵۰ روپے چاول کے لکھ دو'),
    t('Ali ne 300 wapas kar diye', 'علی نے ۳۰۰ واپس کر دیے'),
  ]

  function review(value, source = 'keyboard') {
    showText(value)
    setProblem('')
    const draft = parseCommand(value, book.customers)
    if (!draft.ok) return showError(draft.error)
    open('entry', { ...draft, transcript: value, source })
  }
  function end() {
    const active = recognition.current
    recognition.current = null
    active?.abort()
    setListening(false)
  }
  function start() {
    const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition
    showError('')
    setProblem('')
    stopFeedback()
    if (!Recognition || !window.isSecureContext)
      return setProblem(
        t(
          'Voice needs a supported browser such as Chrome on HTTPS or localhost. You can type below.',
          'آواز کے لیے کروم میں محفوظ ویب سائٹ یا لوکل ہوسٹ کھولیں۔ آپ نیچے لکھ سکتے ہیں۔',
        ),
      )
    try {
      const active = new Recognition()
      recognition.current = active
      active.lang = 'ur-PK'
      active.continuous = false
      active.interimResults = true
      active.maxAlternatives = 1
      let latest = ''
      const finish = () => {
        if (recognition.current !== active) return
        end()
        if (latest.trim()) review(latest, 'speech')
        else
          setProblem(
            t(
              'No speech heard. Try again or type below.',
              'آواز سنائی نہیں دی۔ دوبارہ بولیں یا نیچے لکھیں۔',
            ),
          )
      }
      active.onresult = (e) => {
        if (recognition.current !== active) return
        latest = Array.from(e.results)
          .map((result) => result[0].transcript)
          .join(' ')
          .trim()
        showText(latest)
        if (e.results[e.results.length - 1].isFinal) finish()
      }
      active.onerror = (e) => {
        if (recognition.current !== active) return
        end()
        setProblem(
          ['not-allowed', 'service-not-allowed', 'audio-capture'].includes(e.error)
            ? t(
                'Microphone unavailable. Allow access or type your entry.',
                'مائیکروفون کی اجازت دیں یا نیچے لکھیں۔',
              )
            : t(
                'Couldn’t hear an Urdu command. Check your connection or type below.',
                'اردو سمجھ نہیں آئی۔ انٹرنیٹ چیک کریں یا نیچے لکھیں۔',
              ),
        )
      }
      active.onend = finish
      active.start()
      setListening(true)
    } catch {
      end()
      setProblem(t('Voice is unavailable. You can type below.', 'آواز دستیاب نہیں۔ نیچے لکھیں۔'))
    }
  }
  useEffect(() => {
    if (modal.auto) start()
    else textbox.current?.focus()
    return () => {
      const active = recognition.current
      recognition.current = null
      active?.abort()
    }
  }, [])
  return (
    <Dialog
      icon={modal.auto ? Mic : Keyboard}
      title={modal.auto ? t('Voice ledger', 'آواز سے اندراج') : t('Type an entry', 'لکھ کر اندراج کریں')}
      close={close}
    >
      <div className="command-entry">
        <div className={'speech-strip' + (listening ? ' live' : '')}>
          <div aria-live="polite">
            <Wave />
            <strong>
              {listening
                ? t('Listening in Urdu…', 'اردو میں سن رہے ہیں…')
                : t('Speak in Urdu', 'اردو میں بولیں')}
            </strong>
          </div>
          <button type="button" onClick={listening ? () => recognition.current?.stop() : start}>
            {listening ? (
              <>
                <Square fill="currentColor" size={14} />
                {t('Stop listening', 'روکیں')}
              </>
            ) : (
              <>
                <Mic size={18} />
                {t('Tap to speak', 'بولنے کے لیے دبائیں')}
              </>
            )}
          </button>
        </div>
        {problem ? (
          <p role="status" className="notice">
            {problem}
          </p>
        ) : (
          <small className="speech-privacy">
            <Info size={14} />
            {t(
              'Your browser may send speech to its recognition service.',
              'آپ کا براؤزر آواز اپنی سروس کو بھیج سکتا ہے۔',
            )}
          </small>
        )}
        <form
          className="stack"
          onSubmit={(e) => {
            e.preventDefault()
            end()
            review(text)
          }}
        >
          <label>
            {t('Urdu or Roman Urdu', 'اردو یا رومن اردو')}
            <textarea
              ref={textbox}
              rows={2}
              dir="auto"
              value={text}
              readOnly={listening}
              placeholder={examples[0]}
              maxLength={300}
              onChange={(e) => {
                showError('')
                setProblem('')
                showText(e.target.value)
              }}
            />
          </label>
          <Errors code={error} />
          <button className="primary full" disabled={!text.trim() || listening}>
            {t('Review entry', 'اندراج دیکھیں')} <ArrowRight className="next" size={18} />
          </button>
        </form>
        <div className="command-examples">
          <p>{t('Tap an example to preview it', 'مثال دیکھنے کے لیے دبائیں')}</p>
          {examples.map((ex, index) => {
            const Icon = index === 0 ? ArrowUpRight : ArrowDownLeft
            return (
              <button
                type="button"
                className={'example ' + (index === 0 ? 'credit' : 'payment')}
                key={ex}
                onClick={() => {
                  end()
                  review(ex, 'example')
                }}
              >
                <span className="entry-glyph">
                  <Icon size={19} />
                </span>
                <span>
                  <strong>
                    {index === 0 ? t('Give udhaar', 'ادھار دیں') : t('Receive payment', 'رقم وصول کریں')}
                  </strong>
                  <bdi>“{ex}”</bdi>
                </span>
                <ChevronRight className="next" size={17} />
              </button>
            )
          })}
        </div>
      </div>
    </Dialog>
  )
}

export function CustomerForm() {
  const { close, t, commit, book, announce } = useShop()
  const [name, setName] = useState('')
  const [error, setError] = useState('')
  function save(e) {
    e.preventDefault()
    try {
      commit(addCustomer(book, name))
      close()
      announce(t('Customer added', 'گاہک شامل ہو گیا'))
    } catch (e) {
      setError(e.message)
    }
  }
  return (
    <Dialog icon={UserRoundPlus} title={t('Add customer', 'گاہک شامل کریں')} close={close}>
      <form onSubmit={save} className="stack">
        <label>
          {t('Full name', 'پورا نام')}
          <input
            value={name}
            maxLength={50}
            dir="auto"
            onChange={(e) => setName(e.target.value)}
            required
          />
        </label>
        <Errors code={error} />
        <button className="primary full">
          <Plus size={18} />
          {t('Add customer', 'گاہک شامل کریں')}
        </button>
      </form>
    </Dialog>
  )
}

function digits(s) {
  return s.replace(/[۰-۹٠-٩]/g, (d) => String(d.charCodeAt(0) & 15))
}

export function EntryForm() {
  const { modal, close, commit, book, t, displayName, announce, open } = useShop()
  const [customerId, choose] = useState(
    modal.customerId || (book.customers.length && !modal.name ? '' : 'new'),
  )
  const [name, setName] = useState(modal.name || '')
  const [kind, setKind] = useState(modal.kind || 'credit')
  const [amount, setAmount] = useState(modal.amount?.toString() || '')
  const [note, setNote] = useState(modal.note || '')
  const [error, setError] = useState('')
  const due = balance(book.entries, customerId || 'none')
  const selected = book.customers.find((c) => c.id === customerId)
  const value = /^\d+$/.test(amount) ? Number(amount) : 0
  const validAmount = value >= 1 && value <= 9_999_999
  const next = due + (kind === 'credit' ? value : -value)
  const exceeds = !!customerId && validAmount && next < 0
  const Source = modal.source === 'speech' ? Mic : Keyboard
  const options = [
    ['credit', ArrowUpRight, t('Give udhaar', 'ادھار دیں'), t('Customer owes more', 'بقایا بڑھے گا')],
    [
      'payment',
      ArrowDownLeft,
      t('Receive payment', 'رقم وصول کریں'),
      t('Customer owes less', 'بقایا کم ہو گا'),
    ],
  ]
  const save = (e) => {
    e.preventDefault()
    try {
      const nextBook = addEntry(book, {
        customerId: customerId === 'new' ? null : customerId,
        name,
        kind,
        amount: value,
        note,
      })
      const entry = nextBook.entries[0]
      const customer = nextBook.customers.find((c) => c.id === entry.customerId)
      if (book.sound) primeAudio()
      commit(nextBook)
      close()
      announce(
        (kind === 'credit'
          ? t('Udhaar added', 'ادھار درج ہو گیا')
          : t('Payment recorded', 'وصولی درج ہو گئی')) +
          ' · ' +
          displayName(customer),
        entry,
        customer,
      )
    } catch (e) {
      setError(e.message)
    }
  }
  return (
    <Dialog
      title={modal.transcript ? t('Review entry', 'اندراج دیکھیں') : t('New entry', 'نیا اندراج')}
      icon={PencilLine}
      close={close}
    >
      <form onSubmit={save} className="stack ledger-entry" onChange={() => setError('')}>
        {modal.transcript && (
          <button
            type="button"
            className="entry-transcript"
            onClick={() => open('voice', { text: modal.transcript })}
          >
            <Source size={17} />
            <span>
              {modal.source === 'example' && <strong>{t('Example', 'مثال')} · </strong>}
              <bdi>“{modal.transcript}”</bdi>
            </span>
            <span className="edit-transcript">{t('Edit', 'بدلیں')}</span>
          </button>
        )}
        <div className="entry-options" role="group" aria-label={t('Entry type', 'اندراج کی قسم')}>
          {options.map(([type, Icon, label, hint]) => (
            <button
              type="button"
              key={type}
              className={type}
              aria-pressed={kind === type}
              aria-label={label}
              aria-describedby={'hint-' + type}
              onClick={() => {
                setKind(type)
                setError('')
              }}
            >
              <span className="entry-glyph">
                <Icon size={20} />
              </span>
              <span>
                <strong>{label}</strong>
                <small id={'hint-' + type}>{hint}</small>
              </span>
            </button>
          ))}
        </div>
        {book.customers.length > 0 && (
          <label>
            {t('Customer', 'گاہک')}
            <select value={customerId} onChange={(e) => choose(e.target.value)} required>
              <option value="" disabled>
                {t('Choose customer', 'گاہک منتخب کریں')}
              </option>
              <option value="new">{t('+ New customer', '+ نیا گاہک')}</option>
              {book.customers.map((c) => (
                <option key={c.id} value={c.id}>
                  {displayName(c)}
                </option>
              ))}
            </select>
          </label>
        )}
        {customerId === 'new' && (
          <label>
            {t('New customer name', 'نئے گاہک کا نام')}
            <input
              required
              dir="auto"
              value={name}
              maxLength={50}
              placeholder={t('Full name', 'پورا نام')}
              onChange={(e) => setName(e.target.value)}
            />
          </label>
        )}
        <div>
          <div className="entry-amount-label">
            <label htmlFor="entry-amount">{t('Amount (PKR)', 'رقم (روپے)')}</label>
            {kind === 'payment' && due > 0 && due <= 9_999_999 && (
              <button
                type="button"
                onClick={() => {
                  setAmount(String(due))
                  setError('')
                }}
              >
                {t('Use full balance', 'پوری بقایا رقم')}
              </button>
            )}
          </div>
          <div className="entry-currency" dir="ltr">
            <span aria-hidden>Rs</span>
            <input
              id="entry-amount"
              className="amount-field"
              value={amount}
              maxLength={9}
              inputMode="numeric"
              placeholder="0"
              aria-invalid={exceeds || error === 'amount'}
              onChange={(e) => setAmount(digits(e.target.value))}
              required
            />
          </div>
        </div>
        <label>
          {t('Note (optional)', 'تفصیل (اختیاری)')}
          <input
            dir="auto"
            value={note}
            placeholder={t('e.g. Rice, stitching, cash', 'مثلاً چاول، سلائی، نقد')}
            maxLength={100}
            onChange={(e) => setNote(e.target.value)}
          />
        </label>
        {(selected || customerId === 'new') && (
          <div className={'entry-balance ' + kind} aria-live="polite" aria-atomic="true">
            <div>
              <small>{t('Owed now', 'موجودہ بقایا')}</small>
              <strong>
                <Amount value={due} />
              </strong>
            </div>
            <ArrowRight className="next" size={19} />
            <div>
              <small>{t('Owed after saving', 'اندراج کے بعد بقایا')}</small>
              <strong>{validAmount && !exceeds ? <Amount value={next} /> : '—'}</strong>
            </div>
          </div>
        )}
        <Errors code={error || (exceeds ? 'over' : '')} />
        <button className="primary full">
          <Check size={19} />
          {t('Save entry', 'محفوظ کریں')}
        </button>
      </form>
    </Dialog>
  )
}

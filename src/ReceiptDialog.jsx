import { useState, useEffect, useRef } from 'react'
import {
  ShieldCheck,
  ShieldAlert,
  ShieldQuestion,
  CheckCircle2,
  CircleHelp,
  TriangleAlert,
  ScanLine,
  Volume2,
  ImageUp,
  ChevronRight,
  LockKeyhole,
  Maximize2,
  ZoomIn,
  ZoomOut,
  X,
} from 'lucide-react'
import { useShop, Amount, Dialog } from './ui'
import { playFeedback, primeAudio, stopFeedback } from './audio'
import './receipt-dialog.css'

export function Samples() {
  const { t, close, open } = useShop()
  return (
    <Dialog title={t('Try a sample receipt', 'نمونہ رسید آزمائیں')} icon={ScanLine} close={close}>
      <div className="receipt-samples">
        <p>
          {t(
            'Choose a practice screenshot to check. No money was sent.',
            'جانچ کے لیے ایک نمونہ چنیں۔ یہ اصل ادائیگیاں نہیں ہیں۔',
          )}
        </p>
        {[
          ['alert', 'Easypaisa', t('Edited screenshot', 'تبدیل شدہ اسکرین شاٹ')],
          ['standard', 'JazzCash', t('Comparison screenshot', 'موازنے کے لیے اسکرین شاٹ')],
        ].map(([file, wallet, desc]) => (
          <button className="sample" key={file} onClick={() => open('scan', { sample: file })}>
            <img src={'./samples/' + file + '.png'} alt="" />
            <span>
              <strong>{wallet}</strong>
              <small>{desc}</small>
            </span>
            <ChevronRight size={19} className="next" />
          </button>
        ))}
      </div>
    </Dialog>
  )
}

function ReceiptPreview({ src }) {
  const { t } = useShop()
  const viewer = useRef()
  const [zoom, setZoom] = useState(false)
  const title = t('View screenshot', 'اسکرین شاٹ دیکھیں')
  return (
    <>
      <button
        className="receipt-thumbnail"
        aria-label={title}
        aria-haspopup="dialog"
        onClick={() => viewer.current.showModal()}
      >
        <img src={src} alt="" />
        <span>
          <Maximize2 size={16} />
          <span>{title}</span>
        </span>
      </button>
      <dialog
        ref={viewer}
        className="receipt-viewer"
        aria-label={title}
        onCancel={(event) => event.stopPropagation()}
        onClose={() => setZoom(false)}
        onClick={(event) => {
          if (event.target === viewer.current) viewer.current.close()
        }}
      >
        <header>
          <strong>{t('Screenshot', 'اسکرین شاٹ')}</strong>
          <button
            aria-label={zoom ? t('Zoom out', 'چھوٹا کریں') : t('Zoom in', 'بڑا کریں')}
            onClick={() => setZoom(!zoom)}
          >
            {zoom ? <ZoomOut /> : <ZoomIn />}
          </button>
          <button
            aria-label={t('Close screenshot', 'اسکرین شاٹ بند کریں')}
            onClick={() => viewer.current.close()}
          >
            <X />
          </button>
        </header>
        <div className={zoom ? 'zoomed' : ''} dir="ltr" key={String(zoom)} tabIndex={0}>
          <img src={src} alt={t('Payment screenshot', 'ادائیگی کا اسکرین شاٹ')} />
        </div>
      </dialog>
    </>
  )
}

function Report({ result, src }) {
  const { t, ur } = useShop()
  const [blocked, setBlocked] = useState(false)
  const { risk, checks, provider, amount, paymentWarning, sender, transactionId, timestamp } = result
  const [Icon, title] = {
    high: [ShieldAlert, t('Suspicious receipt', 'رسید مشکوک ہے')],
    review: [ShieldQuestion, t('Needs review', 'مزید جانچ ضروری ہے')],
    low: [ShieldCheck, t('No obvious edits found', 'کوئی واضح تبدیلی نہیں ملی')],
  }[risk]
  const names = {
    type: t('Number style', 'ہندسوں کی لکھائی'),
    id: t('Transaction ID', 'ٹرانزیکشن آئی ڈی'),
    time: t('Date & time', 'تاریخ اور وقت'),
    sender: t('Sender details', 'بھیجنے والے کی تفصیل'),
  }
  return (
    <>
      <div className={'receipt-verdict risk ' + risk}>
        <Icon size={29} />
        <div role="status">
          <h3>{title}</h3>
          <p>
            {t(
              'A screenshot can’t confirm payment. Check the amount, sender and time in your own wallet first.',
              'اسکرین شاٹ ادائیگی کا ثبوت نہیں۔ پہلے اپنے اکاؤنٹ میں رقم، بھیجنے والا اور وقت چیک کریں۔',
            )}
          </p>
        </div>
        <button className="receipt-replay" onClick={async () => setBlocked(!(await playFeedback(risk)))}>
          <Volume2 size={19} />
          {t('Listen in Urdu', 'اردو میں سنیں')}
        </button>
      </div>
      {blocked && (
        <p role="alert" className="notice">
          {t(
            'Check your browser sound settings and try again.',
            'براؤزر میں آواز کی سیٹنگ چیک کر کے دوبارہ کوشش کریں۔',
          )}
        </p>
      )}
      {paymentWarning && (
        <p className="error">
          {t(
            'The text suggests an incomplete or reversed payment.',
            'رسید کے مطابق ادائیگی نامکمل یا واپس ہو سکتی ہے۔',
          )}
        </p>
      )}
      <div className="receipt-body">
        <ReceiptPreview src={src} />
        <div className="receipt-amount">
          <strong>{provider === 'Unknown' ? t('Unknown wallet', 'نامعلوم سروس') : provider}</strong>
          {amount ? <Amount value={amount} /> : <small>{t('Unreadable amount', 'نامعلوم رقم')}</small>}
        </div>
        <ul className="receipt-evidence">
          {checks.map(({ id, status, detail, detailUr }) => {
            const Status = { warn: TriangleAlert, pass: CheckCircle2, unknown: CircleHelp }[status]
            const value = { id: transactionId, sender, time: timestamp }[id]
            return (
              <li key={id} className={status}>
                <Status
                  size={19}
                  role="img"
                  aria-label={
                    {
                      warn: t('Warning', 'انتباہ'),
                      pass: t('Passed', 'درست'),
                      unknown: t('Unclear', 'غیر واضح'),
                    }[status]
                  }
                />
                <div>
                  <div className="receipt-field">
                    <strong>{names[id]}</strong>
                    {value && <bdi>{value}</bdi>}
                  </div>
                  <p>{ur ? detailUr : detail}</p>
                </div>
              </li>
            )
          })}
        </ul>
      </div>
    </>
  )
}

export function ReceiptDialog() {
  const { t, close, modal, book, open } = useShop()
  const input = useRef()
  const [progress, setProgress] = useState(0)
  const [result, setResult] = useState(null)
  const [error, setError] = useState('')
  const { file, sample } = modal

  useEffect(() => {
    let active = true
    let preview
    async function analyze() {
      if (
        file &&
        (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 10 * 1024 * 1024)
      ) {
        return setError(
          t(
            'Choose a PNG, JPG or WebP image up to 10 MB.',
            'دس ایم بی تک کی PNG، JPG یا WebP تصویر استعمال کریں۔',
          ),
        )
      }
      try {
        const image = file || (await fetch('./samples/' + sample + '.png').then((res) => res.blob()))
        const { analyzeReceipt } = await import('./receipt')
        if (!active) return
        const data = await analyzeReceipt(image, (value) => {
          if (active) setProgress(value)
        })
        if (!active) return
        preview = URL.createObjectURL(image)
        setResult({ data, preview })
        if (book.sound) playFeedback(data.risk)
      } catch {
        if (active)
          setError(
            t(
              'Couldn’t read this image. Try a clear screenshot and check that the app has loaded.',
              'تصویر پڑھی نہیں جا سکی۔ صاف اسکرین شاٹ استعمال کریں اور ایپ دوبارہ کھولیں۔',
            ),
          )
      }
    }
    analyze()
    return () => {
      active = false
      if (preview) URL.revokeObjectURL(preview)
      stopFeedback()
    }
  }, [])
  return (
    <Dialog
      title={t('Receipt check', 'رسید کی جانچ')}
      icon={ScanLine}
      close={close}
      wide={Boolean(result)}
    >
      <div className="receipt-result">
        {result ? (
          <Report result={result.data} src={result.preview} />
        ) : error ? (
          <p role="alert" className="error">
            {error}
          </p>
        ) : (
          <div className="receipt-scanning" role="status">
            <ScanLine size={46} />
            <strong>{t('Checking screenshot…', 'اسکرین شاٹ چیک ہو رہا ہے…')}</strong>
            <progress aria-label={t('Scan progress', 'جانچ کی پیش رفت')} value={progress} max={1} />
            <small>{Math.floor(progress * 100)}%</small>
          </div>
        )}
        <div className="receipt-options">
          <small>
            <LockKeyhole size={15} />
            {t(
              'Checked on this device. No image saved.',
              'تصویر یہیں چیک ہوتی ہے اور محفوظ نہیں کی جاتی۔',
            )}
          </small>
          {(result || error) && (
            <>
              <button className="secondary" onClick={() => open('samples')}>
                {t('Try samples', 'نمونہ دیکھیں')}
              </button>
              <button
                className="primary"
                onClick={() => {
                  if (book.sound) primeAudio()
                  input.current.click()
                }}
              >
                <ImageUp size={18} />
                {t('Upload another', 'مزید اپ لوڈ کریں')}
              </button>
              <input
                hidden
                type="file"
                ref={input}
                accept="image/png,image/jpeg,image/webp"
                onChange={(e) => {
                  if (e.target.files[0]) open('scan', { file: e.target.files[0] })
                }}
              />
            </>
          )}
        </div>
      </div>
    </Dialog>
  )
}

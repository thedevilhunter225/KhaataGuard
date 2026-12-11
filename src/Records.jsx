import { useState } from 'react'
import {
  ArrowLeft,
  ArrowUpRight,
  ArrowDownLeft,
  ChevronRight,
  Plus,
  Search,
  ReceiptText,
  Volume2,
  Undo2,
} from 'lucide-react'
import { useShop, Entries, Empty, Amount, Avatar, When, Dialog, Type, Errors } from './ui'
import { NewButton } from './Dashboard'
import { balance, day, undoLast } from './ledger'
import { normalizeName } from './parse'
import { playFeedback, stopFeedback } from './audio'

function SearchBar({ query, setQuery, placeholder }) {
  return (
    <div className="search">
      <Search size={19} />
      <input
        type="search"
        value={query}
        aria-label={placeholder}
        placeholder={placeholder}
        onChange={(e) => setQuery(e.target.value)}
      />
    </div>
  )
}

export function Customers({ sub }) {
  const { t, book, go, open, displayName } = useShop()
  const [query, setQuery] = useState('')
  const c = book.customers.find((c) => c.id === sub)
  if (c) {
    const entries = book.entries.filter((item) => item.customerId === c.id)
    const due = balance(entries)
    // The newest entry is first. Reverse each change to show the previous balance.
    let current = due
    const balances = entries.map((entry) => {
      const after = current
      current += entry.kind === 'payment' ? entry.amount : -entry.amount
      return after
    })
    return (
      <>
        <button className="link back" onClick={() => go('customers')}>
          <ArrowLeft className="next" size={17} />
          {t('Customers', 'گاہک')}
        </button>
        <div className="page-head account-head">
          <div className="person">
            <Avatar customer={c} />
            <h1>
              <bdi>{displayName(c)}</bdi>
            </h1>
          </div>
        </div>
        <section className="panel account-balance">
          <div className="account-total">
            <span>{t('Outstanding balance', 'کل بقایا')}</span>
            <strong>{due ? <Amount value={due} /> : t('Settled', 'حساب صاف')}</strong>
          </div>
          <div className="account-actions">
            <button
              className="secondary"
              onClick={() => open('entry', { kind: 'credit', customerId: c.id })}
            >
              <ArrowUpRight size={18} />
              {t('Give udhaar', 'ادھار دیں')}
            </button>
            <button
              className="primary"
              disabled={!due}
              onClick={() => open('entry', { kind: 'payment', customerId: c.id })}
            >
              <ArrowDownLeft size={18} />
              {t('Receive payment', 'رقم وصول کریں')}
            </button>
          </div>
        </section>
        <section className="panel listing">
          <div className="section-title">
            <h2>{t('Account history', 'کھاتے کی تفصیل')}</h2>
          </div>
          <Entries entries={entries} balances={balances} />
        </section>
      </>
    )
  }
  const owing = sub === 'owing'
  const accounts = new Map()
  for (const entry of book.entries) {
    if (!accounts.has(entry.customerId)) accounts.set(entry.customerId, { last: entry.at, due: 0 })
    accounts.get(entry.customerId).due += entry.kind === 'credit' ? entry.amount : -entry.amount
  }
  const results = book.customers
    .filter((c) => normalizeName(c.name + ' ' + (c.urdu || '')).includes(normalizeName(query)))
    .map((c) => ({ ...c, due: 0, ...accounts.get(c.id) }))
    .filter((c) => !owing || c.due > 0)
    .sort((a, b) => b.due - a.due || a.name.localeCompare(b.name))
  return (
    <>
      <div className="page-head">
        <h1>{t('Customers', 'گاہک')}</h1>
        <button className="primary" onClick={() => open('customer')}>
          <Plus size={19} />
          {t('Add customer', 'گاہک شامل کریں')}
        </button>
      </div>
      <section className="panel listing">
        <div className="filters">
          <SearchBar
            query={query}
            setQuery={setQuery}
            placeholder={t('Search customers', 'گاہک تلاش کریں')}
          />
          <div className="choices">
            <button aria-pressed={!owing} onClick={() => go('customers')}>
              {t('All', 'سب')}
            </button>
            <button aria-pressed={owing} onClick={() => go('customers/owing')}>
              {t('With udhaar', 'ادھار والے')}
            </button>
          </div>
        </div>
        {results.length ? (
          <>
            <div className="customer-row account-row labels">
              <span>{t('Customer', 'گاہک')}</span>
              <span className="last-action">{t('Last entry', 'آخری اندراج')}</span>
              <span>{t('Balance due', 'بقایا')}</span>
            </div>
            {results.map((c) => (
              <button
                className="customer-row account-row"
                key={c.id}
                onClick={() => go('customers/' + c.id)}
              >
                <span className="person">
                  <Avatar customer={c} />
                  <bdi>{displayName(c)}</bdi>
                </span>
                <span className="last-action">
                  {c.last ? <When at={c.last} /> : t('No entries yet', 'ابھی کوئی اندراج نہیں')}
                </span>
                <strong>
                  {c.due ? (
                    <Amount value={c.due} />
                  ) : (
                    <span className="tag payment">{t('Settled', 'حساب صاف')}</span>
                  )}
                </strong>
                <ChevronRight size={17} className="next" />
              </button>
            ))}
          </>
        ) : (
          <Empty>
            {query
              ? t('No matching customers.', 'کوئی گاہک نہیں ملا۔')
              : owing
                ? t('No unpaid balances.', 'کوئی بقایا نہیں۔')
                : t('Add a customer to start their ledger.', 'کھاتہ شروع کرنے کے لیے گاہک شامل کریں۔')}
          </Empty>
        )}
      </section>
    </>
  )
}

export function History({ sub }) {
  const { t, book, go, now } = useShop()
  const [query, setQuery] = useState('')
  const entries = book.entries.filter((entry) => {
    if (sub === 'today' && (entry.kind !== 'payment' || day(entry.at) !== day(now))) return false
    if (['credit', 'payment'].includes(sub) && entry.kind !== sub) return false
    const customer = book.customers.find((c) => c.id === entry.customerId)
    return normalizeName(
      [customer.name, customer.urdu, entry.note, entry.noteUr, entry.amount].join(' '),
    ).includes(normalizeName(query))
  })
  return (
    <>
      <div className="page-head">
        <h1>{t('History', 'حساب کی تفصیل')}</h1>
        <NewButton />
      </div>
      <section className="panel listing">
        <div className="filters">
          <SearchBar
            query={query}
            setQuery={setQuery}
            placeholder={t('Search name, amount or note', 'نام، رقم یا تفصیل تلاش کریں')}
          />
          <select
            value={sub || ''}
            aria-label={t('Entry type', 'اندراج کی قسم')}
            onChange={(e) => go(e.target.value ? 'history/' + e.target.value : 'history')}
          >
            <option value="">{t('All entries', 'تمام اندراجات')}</option>
            <option value="credit">{t('Udhaar', 'ادھار')}</option>
            <option value="payment">{t('Payments', 'وصولیاں')}</option>
            <option value="today">{t('Received today', 'آج کی وصولی')}</option>
          </select>
        </div>
        {entries.length > 0 && ['credit', 'payment', 'today'].includes(sub) && (
          <div className="filtered-total">
            <span>
              {sub === 'credit'
                ? t('Total udhaar given', 'کل دیا گیا ادھار')
                : t('Total payments received', 'کل وصول شدہ رقم')}
            </span>
            <strong>
              <Amount value={entries.reduce((sum, item) => sum + item.amount, 0)} />
            </strong>
          </div>
        )}
        <Entries entries={entries} />
      </section>
    </>
  )
}

export function Detail() {
  const { t, ur, book, commit, displayName, modal, close, go, announce } = useShop()
  const { entry } = modal
  const [confirm, setConfirm] = useState(false)
  const [error, setError] = useState('')
  const c = book.customers.find((c) => c.id === entry.customerId)
  function undo() {
    try {
      commit(undoLast(book, entry.id))
      stopFeedback()
      close()
      announce(t('Last entry undone', 'آخری اندراج ہٹا دیا گیا'))
    } catch (e) {
      setError(e.message)
    }
  }
  return (
    <Dialog title={t('Entry details', 'اندراج کی تفصیلات')} icon={ReceiptText} close={close}>
      <div className="stack">
        <button className="customer-row" onClick={() => go('customers/' + c.id)}>
          <span className="person">
            <Avatar customer={c} />
            <bdi>{displayName(c)}</bdi>
          </span>
          <ChevronRight size={18} className="next" />
        </button>
        <div className="spread">
          <Type kind={entry.kind} />
          <strong className="large">
            <Amount value={entry.amount} />
          </strong>
        </div>
        <div className="spread">
          <span>{t('Date & time', 'تاریخ اور وقت')}</span>
          <When at={entry.at} />
        </div>
        {entry.note && (
          <div className="spread">
            <span>{t('Note', 'تفصیل')}</span>
            <bdi>{(ur && entry.noteUr) || entry.note}</bdi>
          </div>
        )}
        <div className="spread">
          <span>{t('Current balance', 'موجودہ بقایا')}</span>
          <Amount value={balance(book.entries, c.id)} />
        </div>
        <button
          className="link"
          onClick={() => playFeedback(entry.kind, { amount: entry.amount, name: c.urdu || c.name })}
        >
          <Volume2 size={18} />
          {t('Listen in Urdu', 'اردو میں سنیں')}
        </button>
        {book.entries[0]?.id === entry.id && (
          <>
            {confirm ? (
              <div className="notice">
                <p>
                  {t(
                    'Remove this entry and reverse its effect on the balance?',
                    'یہ اندراج ہٹا کر پچھلا حساب بحال کریں؟',
                  )}
                </p>
                <div className="form-buttons">
                  <button className="secondary" onClick={() => setConfirm(false)}>
                    {t('Cancel', 'منسوخ')}
                  </button>
                  <button className="danger" onClick={undo}>
                    {t('Undo entry', 'اندراج ہٹائیں')}
                  </button>
                </div>
              </div>
            ) : (
              <button className="secondary" onClick={() => setConfirm(true)}>
                <Undo2 size={17} />
                {t('Undo last entry', 'آخری اندراج ہٹائیں')}
              </button>
            )}
          </>
        )}
        <Errors code={error} />
      </div>
    </Dialog>
  )
}

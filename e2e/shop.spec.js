import { test, expect } from '@playwright/test'
import { readFile } from 'node:fs/promises'

const button = (container, name) => container.getByRole('button', { name })

// Force the bundled fallback even on machines with an installed Urdu voice.
// Observe real Web Audio playback after decoding, without replacing the player.
async function monitorAudio(page) {
  await page.addInitScript(() => {
    Object.defineProperty(window, 'speechSynthesis', { value: undefined })
    window.playedClips = 0
    const start = AudioBufferSourceNode.prototype.start
    AudioBufferSourceNode.prototype.start = function (...args) {
      start.apply(this, args)
      if (this.buffer?.duration > 0) window.playedClips++
    }
  })
  return (count) => expect.poll(() => page.evaluate(() => window.playedClips)).toBe(count)
}

test('Urdu speech result and typed repayment update one account after review', async ({ page }) => {
  const played = await monitorAudio(page)
  // Substitute only recognition. No microphone or remote speech service is needed.
  await page.addInitScript(() => {
    window.SpeechRecognition = class {
      start() {
        window.recognitionLanguage = this.lang
        const result = [{ transcript: 'علی کے چار سو پچاس روپے چاول کے لکھ دو' }]
        result.isFinal = true
        queueMicrotask(() => this.onresult({ results: [result] }))
      }
      abort() {}
    }
  })
  await page.goto('/')
  await button(page, 'Tap to speak').click()
  const dialog = page.getByRole('dialog', { name: 'Review entry' })
  await expect(dialog).toBeVisible()
  expect(await page.evaluate(() => window.recognitionLanguage)).toBe('ur-PK')
  await expect(dialog.locator('option:checked')).toHaveText('Ali Khan')
  await expect(dialog.getByLabel('Amount (PKR)')).toHaveValue('450')
  await expect(dialog.getByLabel('Note (optional)')).toHaveValue('چاول')
  await expect(button(dialog, 'Give udhaar')).toHaveAttribute('aria-pressed', 'true')
  await button(dialog, 'Save entry').click()
  await played(1)

  await button(page, 'Type instead').click()
  await page.getByLabel('Urdu or Roman Urdu').fill('Ali ne 300 wapas kar diye')
  await button(page, 'Review entry').click()
  await expect(button(dialog, 'Receive payment')).toHaveAttribute('aria-pressed', 'true')
  await expect(dialog.getByLabel('Amount (PKR)')).toHaveValue('300')
  await button(dialog, 'Save entry').click()
  await played(2)
  await page.reload()
  await page.getByRole('link', { name: 'Customers' }).click()
  await expect(page.getByRole('heading', { name: 'Customers', exact: true })).toBeVisible()
  // Demo Ali starts with Rs 2,950 and now owes 2,950 + 450 - 300.
  await expect(button(page, /Ali Khan/)).toContainText('3,100')
})

test('Urdu personal ledger stays separate, rejects overpayment and exports a CSV', async ({ page }) => {
  await page.goto('/')
  await button(page, 'Shop settings').click()
  await button(page, 'Switch to my own ledger').click()
  await button(page, 'اردو').click()
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl')
  await button(page, 'نیا اندراج').click()
  const dialog = page.getByRole('dialog')
  await dialog.getByLabel('نئے گاہک کا نام').fill('بشریٰ')
  await dialog.getByLabel('رقم (روپے)').fill('۷۵۰')
  await dialog.getByLabel('تفصیل (اختیاری)').fill('سلائی')
  await button(dialog, 'محفوظ کریں').click()
  await expect(button(page, /بشریٰ/)).toContainText('750')
  await page.reload()
  await expect(page.locator('html')).toHaveAttribute('lang', 'ur')
  await button(page, 'English').click()
  await button(page, 'New entry').click()
  await button(dialog, 'Receive payment').click()
  await dialog.getByRole('combobox').selectOption({ label: 'بشریٰ' })
  await dialog.getByLabel('Amount (PKR)').fill('751')
  await button(dialog, 'Save entry').click()
  await expect(dialog.getByRole('alert')).toContainText('exceeds')
  await button(dialog, 'Close').click()

  await button(page, 'Shop settings').click()
  const exporting = page.waitForEvent('download')
  await button(dialog, /Export.*CSV/).click()
  const csv = await readFile(await (await exporting).path(), 'utf8')
  expect(csv).toContain('"بشریٰ","credit","750","سلائی"')
  expect(csv).not.toContain('Ali Khan')
  expect(csv).not.toContain('"payment"')
  await button(dialog, 'Switch to demo ledger').click()
  await expect(button(page, /Ali Khan/)).toBeVisible()
  await expect(button(page, /بشریٰ/)).toHaveCount(0)
})

test('actual local OCR screens a sample and an uploaded image and plays Urdu alerts', async ({
  page,
}) => {
  test.setTimeout(90000)
  const played = await monitorAudio(page)
  const network = []
  page.on('request', (req) => network.push({ url: new URL(req.url()), method: req.method() }))
  await page.goto('/')
  await button(page, 'Try a sample receipt').click()
  const dialog = page.getByRole('dialog')
  await button(dialog, /JazzCash/).click()
  await expect(dialog.getByRole('status')).toContainText('No obvious edits found', { timeout: 40000 })
  await expect(dialog).toContainText('1,250')
  await played(1)

  const choosing = page.waitForEvent('filechooser')
  await button(dialog, 'Upload another').click()
  await (await choosing).setFiles('public/samples/alert.png')
  await expect(dialog.getByRole('status')).toContainText('Suspicious receipt', { timeout: 40000 })
  await expect(dialog).toContainText('4,500')
  await expect(dialog.getByRole('listitem')).toHaveCount(4)
  await expect(dialog.getByRole('status')).toContainText('your own wallet')
  await played(2)

  await button(dialog, 'View screenshot').click()
  const viewer = page.getByRole('dialog', { name: 'View screenshot' })
  const image = viewer.getByRole('img', { name: 'Payment screenshot' })
  await expect(image).toBeVisible()
  const width = () => image.evaluate((img) => img.clientWidth)
  const originalWidth = await width()
  await button(viewer, 'Zoom in').click()
  await expect.poll(width).toBeGreaterThan(originalWidth)
  await button(viewer, 'Zoom out').click()
  await expect.poll(width).toBe(originalWidth)
  await button(viewer, 'Close screenshot').click()
  await expect(dialog.getByRole('status')).toContainText('Suspicious receipt')

  const origin = new URL(page.url()).origin
  const http = network.filter(({ url }) => url.protocol.startsWith('http'))
  expect(http.every(({ url, method }) => url.origin === origin && method === 'GET')).toBe(true)
  const paths = http.map(({ url }) => url.pathname)
  expect(paths).toEqual(
    expect.arrayContaining(['/ocr/worker.min.js', '/audio/low.mp3', '/audio/high.mp3']),
  )
})

test('View history keeps the selected recent entry type', async ({ page }) => {
  for (const [label, kind, match, excluded] of [
    ['Payments', 'payment', 'Payment received', 'Udhaar given'],
    ['Udhaar', 'credit', 'Udhaar given', 'Payment received'],
  ]) {
    await page.goto('/')
    const filters = page.getByRole('group', { name: 'Show recent entries' })
    await button(filters, label).click()
    await expect(button(filters, label)).toHaveAttribute('aria-pressed', 'true')
    await expect(button(page, match).first()).toBeVisible()
    await expect(button(page, excluded)).toHaveCount(0)
    await button(page, 'View history').click()
    await expect(page.getByRole('combobox', { name: 'Entry type' })).toHaveValue(kind)
    await expect(button(page, match).first()).toBeVisible()
    await expect(button(page, excluded)).toHaveCount(0)
  }
})

test('the dashboard example opens an editable review and full payment settles the account', async ({
  page,
}) => {
  await page.goto('/')
  await button(page, 'Preview example').click()
  const review = page.getByRole('dialog', { name: 'Review entry' })
  await expect(review.locator('option:checked')).toHaveText('Ali Khan')
  await expect(review.getByLabel('Amount (PKR)')).toHaveValue('450')
  await expect(button(review, 'Give udhaar')).toHaveAttribute('aria-pressed', 'true')
  await button(review, 'Receive payment').click()
  await button(review, 'Use full balance').click()
  // The unsaved example must not have changed the demo account's original balance.
  await expect(review.getByLabel('Amount (PKR)')).toHaveValue('2950')
  await button(review, 'Save entry').click()
  await page.getByRole('link', { name: 'Customers' }).click()
  await expect(page.getByRole('heading', { name: 'Customers', exact: true })).toBeVisible()
  await expect(button(page, 'Ali Khan')).toContainText('Settled')
})

test('blocked microphone allows typing and the last entry can be undone', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.addInitScript(() => {
    window.SpeechRecognition = class {
      start() {
        queueMicrotask(() => this.onerror({ error: 'not-allowed' }))
      }
      abort() {}
    }
  })
  await page.goto('/')
  await button(page, 'Tap to speak').click()
  const dialog = page.getByRole('dialog')
  await expect(dialog.getByRole('status')).toContainText('Microphone unavailable')
  await dialog.getByLabel('Urdu or Roman Urdu').fill('Ali ke 530 rupay likh do')
  await button(dialog, 'Review entry').click()
  await button(dialog, 'Save entry').click()
  const entry = button(page, /Ali Khan.*530/)
  await entry.click()
  await button(dialog, 'Undo last entry').click()
  await button(dialog, 'Undo entry').click()
  await expect(dialog).not.toBeVisible()
  await page.reload()
  await expect(button(page, /Ali Khan.*450/)).toBeVisible()
  await expect(entry).toHaveCount(0)
})

test('a previously used app can reopen offline and scan another receipt', async ({ page, context }) => {
  test.setTimeout(90000)
  await page.goto('/')
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready
    if (!navigator.serviceWorker.controller) {
      await new Promise((resolve) =>
        navigator.serviceWorker.addEventListener('controllerchange', resolve, { once: true }),
      )
    }
  })
  await button(page, 'Try a sample receipt').click()
  await button(page, /Easypaisa/).click()
  await expect(page.getByRole('status')).toContainText('Suspicious receipt', { timeout: 40000 })
  await context.setOffline(true)
  await page.reload()
  await button(page, 'Try a sample receipt').click()
  await button(page.getByRole('dialog'), /JazzCash/).click()
  await expect(page.getByRole('status')).toContainText('No obvious edits found', { timeout: 40000 })
})

test('customer shortcuts show the updated and previous balance on a small screen', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 690 })
  await page.goto('/')
  await button(page, 'Demo ledger').click()
  await button(page.getByRole('dialog'), 'Close').click()
  await page.getByRole('link', { name: 'Customers' }).click()
  await button(page, 'Ali Khan').click()
  await button(page, 'Receive payment').click()
  const dialog = page.getByRole('dialog')
  await expect(dialog.locator('option:checked')).toHaveText('Ali Khan')
  await expect(button(dialog, 'Receive payment')).toHaveAttribute('aria-pressed', 'true')
  await dialog.getByLabel('Amount (PKR)').fill('300')
  await button(dialog, 'Save entry').click()
  await expect(page.locator('.account-total')).toContainText('2,650')
  await expect(page.locator('.row-balance').nth(0)).toContainText('2,650')
  await expect(page.locator('.row-balance').nth(1)).toContainText('2,950')
  await expect(page.locator('.row-balance').nth(2)).toContainText('2,500')
  await button(page, 'اردو').click()
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl')
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320)
  await page.locator('nav a[href="#dashboard"]').click()
  await expect(page.locator('.speak')).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320)
})

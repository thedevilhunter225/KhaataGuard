import { createWorker, OEM, PSM } from 'tesseract.js'
import { inspectReceipt } from './receiptChecks.js'
import { inspectLayout } from './receiptVision.js'

async function readImage(file) {
  const bitmap = await createImageBitmap(file)
  try {
    // Keep the OCR canvas small enough for mobile. Enlarge tiny text when possible.
    const scale = Math.min(Math.max(1, 800 / bitmap.width), 2, 1400 / bitmap.width, 2200 / bitmap.height)
    const canvas = document.createElement('canvas')
    canvas.width = Math.max(1, Math.round(bitmap.width * scale))
    canvas.height = Math.max(1, Math.round(bitmap.height * scale))
    const context = canvas.getContext('2d', { willReadFrequently: true })
    context.fillStyle = 'white'
    context.fillRect(0, 0, canvas.width, canvas.height)
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
    return context
  } finally {
    bitmap.close()
  }
}

export async function analyzeReceipt(file, onProgress = () => {}) {
  const assets = new URL(import.meta.env.BASE_URL + 'ocr/', document.baseURI).href
  const context = await readImage(file)
  const { canvas } = context
  onProgress(0.04)
  let worker, timeout
  // Race the worker against a failure signal, including startup errors reported
  // via errorHandler before Tesseract has returned the initialized worker.
  let fail
  const failure = new Promise((_, reject) => {
    fail = reject
    timeout = setTimeout(() => reject(new Error('Receipt scan timed out')), 60000)
  })
  try {
    worker = await Promise.race([
      createWorker('eng', OEM.LSTM_ONLY, {
        workerPath: assets + 'worker.min.js',
        corePath: assets,
        langPath: assets,
        workerBlobURL: false,
        errorHandler: fail,
        logger({ status, progress }) {
          if (status === 'loading tesseract core') onProgress(0.05 + progress * 0.1)
          if (status === 'loading language traineddata') onProgress(0.16 + progress * 0.13)
          if (status === 'recognizing text') onProgress(0.32 + progress * 0.62)
        },
      }),
      failure,
    ])
    const { data } = await Promise.race([
      worker.recognize(
        canvas,
        { tessedit_pageseg_mode: PSM.SINGLE_BLOCK },
        { text: true, tsv: true, box: true },
      ),
      failure,
    ])
    const pixels = context.getImageData(0, 0, canvas.width, canvas.height)
    const layout = inspectLayout(data.tsv ?? '', pixels, data.box ?? '')
    const result = inspectReceipt({ text: data.text, confidence: data.confidence, ...layout })
    onProgress(1)
    return result
  } finally {
    clearTimeout(timeout)
    await worker?.terminate()
    canvas.width = canvas.height = 0
  }
}

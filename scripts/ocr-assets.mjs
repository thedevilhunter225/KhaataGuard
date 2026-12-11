// Copy the OCR worker, the two LSTM builds selected by Tesseract, and fast
// English data into the served tree. No CDN is needed at runtime.
import { copyFile, mkdir } from 'node:fs/promises'
import { resolve } from 'node:path'
const dest = resolve('public/ocr')
await mkdir(dest, { recursive: true })
for (const [origin, name] of [
  ['tesseract.js/dist/worker.min.js', 'worker.min.js'],
  ['tesseract.js-core/tesseract-core-lstm.wasm.js', 'tesseract-core-lstm.wasm.js'],
  ['tesseract.js-core/tesseract-core-simd-lstm.wasm.js', 'tesseract-core-simd-lstm.wasm.js'],
  ['@tesseract.js-data/eng/4.0.0_best_int/eng.traineddata.gz', 'eng.traineddata.gz'],
  ['tesseract.js/dist/worker.min.js.LICENSE.txt', 'worker.min.js.LICENSE.txt'],
  ['tesseract.js-core/LICENSE', 'LICENSE.txt'],
])
  await copyFile(resolve('node_modules', origin), resolve(dest, name))

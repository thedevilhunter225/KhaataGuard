import { createHash } from 'node:crypto'
import { readdir, readFile, writeFile } from 'node:fs/promises'
import { resolve, sep } from 'node:path'

const root = resolve('docs')
const assets = (await readdir(root, { recursive: true, withFileTypes: true }))
  .filter((f) => f.isFile() && !f.name.endsWith('.txt'))
  .map((f) =>
    resolve(f.parentPath, f.name)
      .slice(root.length + 1)
      .split(sep)
      .join('/'),
  )
  .sort()
const code = await readFile('scripts/offline-worker.js', 'utf8')
const digest = createHash('sha256').update(code)
for (const asset of assets) digest.update(asset).update(await readFile(resolve(root, asset)))
const version = digest.digest('hex').slice(0, 16)
await writeFile(
  resolve(root, 'sw.js'),
  'const VERSION = ' +
    JSON.stringify(version) +
    '\nconst ASSETS = ' +
    JSON.stringify(assets) +
    '\n' +
    code,
)
await writeFile(resolve(root, '.nojekyll'), '')

const licenses = [
  'react/LICENSE',
  'react-dom/LICENSE',
  'scheduler/LICENSE',
  'lucide-react/LICENSE',
  '@fontsource-variable/manrope/LICENSE',
  '@fontsource-variable/noto-sans-arabic/LICENSE',
  'tesseract.js/LICENSE.md',
  'tesseract.js-core/LICENSE',
  'idb-keyval/LICENCE',
  'regenerator-runtime/LICENSE',
  'wasm-feature-detect/LICENSE',
  'is-url/LICENSE-MIT',
  'zlibjs/LICENSE',
  'bmp-js/LICENSE',
  'tesseract.js/dist/worker.min.js.LICENSE.txt',
]
let notices = 'Third-party software and fonts used by KhaataGuard\n'
for (const file of licenses) {
  notices += '\n--- ' + file + ' ---\n' + (await readFile(resolve('node_modules', file), 'utf8')) + '\n'
}
await writeFile(resolve(root, 'THIRD-PARTY.txt'), notices)

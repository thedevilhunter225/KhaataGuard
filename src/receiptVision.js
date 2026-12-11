// Tesseract TSV word boxes provide coordinates, not a font-family identifier.
// Compare the pixels within each box so a large title or price isn't our baseline.
function wordsFromTsv(tsv) {
  const rows = new Map()
  for (const line of tsv.split('\n')) {
    const [level, page, block, para, row, , x, y, w, h, confidence, text] = line.split('\t')
    if (level !== '5' || !text || +confidence < 40 || +h < 5 || +w < 2) continue
    const key = [page, block, para, row].join('-')
    if (!rows.has(key)) rows.set(key, [])
    rows.get(key).push({ x: +x, y: +y, w: +w, h: +h, text })
  }
  return [...rows.values()]
}

function measure({ data, width, height }, box) {
  const { x, y, w, h } = box
  if (x < 0 || y < 0 || x + w > width || y + h > height) return null

  // Estimate stroke coverage at the midpoint of this word's luminance range.
  const values = new Uint8Array(w * h)
  let darkest = 255
  let lightest = 0
  for (let i = 0; i < h; i++) {
    for (let j = 0; j < w; j++) {
      const pixel = ((y + i) * width + x + j) * 4
      const gray = (data[pixel] + 2 * data[pixel + 1] + data[pixel + 2]) >> 2
      darkest = Math.min(darkest, gray)
      lightest = Math.max(lightest, gray)
      values[i * w + j] = gray
    }
  }
  if (lightest - darkest < 55) return null
  const threshold = (darkest + lightest) / 2
  let strokes = 0
  let top = h
  let bottom = 0
  for (let i = 0; i < values.length; i++) {
    if (values[i] > threshold) continue
    const row = Math.floor(i / w)
    strokes++
    top = Math.min(top, row)
    bottom = Math.max(bottom, row)
  }
  const glyphHeight = bottom - top + 1
  if (glyphHeight < 6) return null
  return { height: glyphHeight, center: y + (bottom + top) / 2, density: strokes / (w * glyphHeight) }
}

function median(values) {
  values.sort((a, b) => a - b)
  const middle = Math.floor(values.length / 2)
  return (values[middle] + values[values.length - 1 - middle]) / 2
}

// Word boxes use top-left coordinates. Character boxes start at bottom-left.
// Ignore decimal places, which are often styled smaller in wallet apps.
function inconsistentAmount(word, boxes, height) {
  const integer = word.text.split('.')[0].replace(/\D/g, '')
  if (integer.length < 3) return false
  const digits = boxes
    .filter(([char, x0, y0, x1, y1]) => {
      const x = (+x0 + +x1) / 2
      const y = height - (+y0 + +y1) / 2
      return (
        /\d/.test(char) && x >= word.x && x <= word.x + word.w && y >= word.y && y <= word.y + word.h
      )
    })
    .slice(0, integer.length)
  if (digits.map((d) => d[0]).join('') !== integer) return false
  const heights = digits.map((d) => d[4] - d[2])
  const typical = median(heights)
  return heights.some((h) => h > 1.35 * typical || h < 0.72 * typical)
}

export function inspectLayout(tsv, pixels, boxes = '') {
  const metrics = []
  let misaligned = false
  let amountAnomaly = false
  const characters = boxes
    .trim()
    .split('\n')
    .map((line) => line.split(' '))
  for (const row of wordsFromTsv(tsv)) {
    const line = row.map((word) => word.text).join(' ')
    if (/\b(?:rs|pkr|amount|rupees)\b/i.test(line)) {
      amountAnomaly ||= row.some((word) => inconsistentAmount(word, characters, pixels.height))
      continue
    }
    if (
      !/\b(?:txn|transaction|tid|trx|reference|ref|sender|from|mobile|number|phone|date|time|to|receiver)\b/i.test(
        line,
      )
    )
      continue
    const digits = row.filter((word) => /^\d[\d:/.-]*\d$/.test(word.text))
    if (!digits.length) continue
    const longest = digits.reduce((a, b) => (a.text.length >= b.text.length ? a : b))
    const sample = measure(pixels, longest)
    if (!sample) continue
    metrics.push(sample)

    const label = row.find((word) => /^(?:date|time):?$/i.test(word.text))
    if (!label) continue
    const position = measure(pixels, label)
    if (position && Math.abs(position.center - sample.center) > 0.48 * position.height) {
      misaligned = true
    }
  }
  if (amountAnomaly) return { typography: 'warn', misaligned }
  if (metrics.length < 3) return { typography: 'unknown', misaligned }
  const height = median(metrics.map((m) => m.height))
  const density = median(metrics.map((m) => m.density))
  const atypical = metrics.some(
    (m) =>
      m.height > height * 1.35 ||
      m.height < height * 0.72 ||
      m.density > density * 1.65 ||
      m.density < density * 0.55,
  )
  return { typography: atypical ? 'warn' : 'pass', misaligned }
}

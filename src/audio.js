const phrases = {
  credit: 'ادھار لکھ لیا ہے۔',
  payment: 'رقم کی واپسی لکھ لی ہے۔',
  high: 'ہوشیار! یہ رسید جعلی ہو سکتی ہے۔ پہلے اپنے کھاتے میں رقم چیک کریں۔',
  review: 'رسید کی تصدیق نہیں ہو سکی۔ اپنے کھاتے میں رقم چیک کریں۔',
  low: 'کوئی غلطی نظر نہیں آئی۔ اپنے کھاتے میں رقم ضرور چیک کریں۔',
}

let context
let current = 0
let cancel = null

// Call during the click or tap, before waiting for transcription or OCR.
export function primeAudio() {
  try {
    window.speechSynthesis?.getVoices()
    context ??= new (window.AudioContext || window.webkitAudioContext)()
    if (context.state !== 'running') context.resume().catch(() => {})
  } catch {
    // Some browsers only support HTML audio.
  }
}

export function stopFeedback() {
  current++
  cancel?.()
  cancel = null
}

function message(event, name, amount) {
  if (!['credit', 'payment'].includes(event) || !Number.isSafeInteger(amount) || amount <= 0) {
    return phrases[event]
  }
  const account = name ? `${name} کے کھاتے میں، ` : ''
  const action = event === 'credit' ? 'کا ادھار لکھ لیا ہے۔' : 'کی واپسی لکھ لی ہے۔'
  return `${account}${amount} روپے ${action}`
}

// Never send a customer's name or amount to a remote speech synthesis service.
function speakLocal(text) {
  const synth = window.speechSynthesis
  const voice = synth?.getVoices().find((v) => v.localService && /^ur([-_]|$)/i.test(v.lang))
  if (!voice) return false
  const utterance = new SpeechSynthesisUtterance(text)
  utterance.lang = voice.lang
  utterance.voice = voice
  utterance.rate = 0.94

  return new Promise((resolve) => {
    // An installed voice can be listed but unavailable. Fall back if it fails to start.
    const timeout = setTimeout(() => {
      finish(false)
      synth.cancel()
    }, 1800)
    function finish(started) {
      clearTimeout(timeout)
      resolve(started)
    }
    utterance.onstart = () => finish(true)
    utterance.onerror = () => finish(false)
    utterance.onend = () => finish(true)
    cancel = () => {
      finish(false)
      synth.cancel()
    }
    synth.speak(utterance)
  })
}

async function playClip(event, id) {
  const url = `${import.meta.env.BASE_URL}audio/${event}.mp3`
  if (context?.state === 'running') {
    try {
      const response = await fetch(url)
      if (!response.ok) return false
      const buffer = await context.decodeAudioData(await response.arrayBuffer())
      if (id !== current) return false
      const source = context.createBufferSource()
      source.buffer = buffer
      source.connect(context.destination)
      cancel = () => source.stop()
      source.start()
      return true
    } catch {
      // Fall through if the browser's Web Audio decoder rejected the MP3.
    }
  }
  if (id !== current) return false
  const audio = new Audio(url)
  cancel = () => audio.pause()
  await audio.play()
  return id === current
}

// Returns true once playback starts. A newer request supersedes any in flight.
export async function playFeedback(event, { name, amount } = {}) {
  if (!Object.hasOwn(phrases, event)) return false
  stopFeedback()
  const id = current
  primeAudio()
  try {
    if (await speakLocal(message(event, name, amount))) return id === current
  } catch {
    if (id === current) cancel?.()
  }
  if (id !== current) return false
  try {
    return await playClip(event, id)
  } catch {
    return false
  }
}

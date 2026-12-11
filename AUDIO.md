# Spoken Urdu feedback

Call `primeAudio()` during the initiating tap or click. `playFeedback(event, {name, amount})` resolves to a boolean indicating whether playback started. `stopFeedback()` stops the active voice or clip and invalidates any pending request.

The app selects a local Urdu voice from the browser's speech synthesis API. This gives a spoken name and amount for whole-rupee ledger entries. Devices lacking a usable local Urdu voice play one of five bundled clips. These clips confirm the type of entry or announce the receipt result. They contain no names or amounts. If the browser blocks audio, try playing the result again after a tap. This describes speech **output** only. Microphone transcription depends separately on the browser's speech recognition service.

| File in `public/audio` | Spoken message |
| --- | --- |
| credit.mp3 | ادھار لکھ لیا ہے۔ |
| payment.mp3 | رقم کی واپسی لکھ لی ہے۔ |
| high.mp3 | ہوشیار! یہ رسید جعلی ہو سکتی ہے۔ پہلے اپنے کھاتے میں رقم چیک کریں۔ |
| review.mp3 | رسید کی تصدیق نہیں ہو سکی۔ اپنے کھاتے میں رقم چیک کریں۔ |
| low.mp3 | کوئی غلطی نظر نہیں آئی۔ اپنے کھاتے میں رقم ضرور چیک کریں۔ |

The clips are synthetic speech. They were generated locally from these fixed Urdu prompts, transliterated for the Hindi voice `hf_alpha` of [Kokoro-82M](https://huggingface.co/hexgrad/Kokoro-82M) using its [ONNX conversion](https://huggingface.co/onnx-community/Kokoro-82M-v1.0-ONNX) (Apache 2.0) and eSpeak NG for phonemes. Only the resulting MP3s ship with the app. There is no speech synthesis model to install or API key to provide.

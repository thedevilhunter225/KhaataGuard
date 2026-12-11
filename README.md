# KhaataGuard · کھاتہ گارڈ

KhaataGuard helps a kiryana owner or home-based tailor record **udhaar** in spoken Urdu and check a mobile-wallet screenshot before handing over goods. It runs in a browser. No subscription, API token, wallet login or database setup is required.

![KhaataGuard dashboard with the voice ledger, receipt check, totals and recent entries](media/dashboard.png)

## Run the downloaded project

1. Extract the ZIP. Open a terminal in the folder containing `package.json`.
2. With **Node.js 22.12+** installed (Node 24 recommended), run `npm start`.
3. Open **http://127.0.0.1:3000** in Chrome. Keep the terminal open. Press Ctrl+C to stop.

The `docs/` folder contains a complete prebuilt site, including OCR files and Urdu speech clips. This quick start does not require `npm install`. If you already have Python 3 instead, run `python -m http.server 3000 --bind 127.0.0.1 --directory docs` and use the same address. Opening HTML by double-clicking it will break browser worker and speech features.

## Try both features

The first launch has fictional entries. Allow microphone access, turn up the volume and run a sample scan once before your live demo. The first scan loads the OCR engine and language data. Timing varies with the device and connection.

1. Press **Tap to speak** and say “Ali ke 450 rupay chawal ke likh do” (علی کے چار سو پچاس روپے چاول کے لکھ دو). Check **Ali Khan**, **Give udhaar** and **450**, then press **Save entry**. The shop total rises from Rs 12,450 to Rs 12,900. An Urdu confirmation plays.
2. Press **Try a sample receipt → Easypaisa**. A red **Suspicious receipt** alert and spoken Urdu warning should follow. Alternatively, choose **Upload screenshot** and pick [alert.png](public/samples/alert.png). Both paths use the same OCR and pixel checks.
3. To check repayment, say “Ali ne 300 wapas kar diye” (علی نے تین سو واپس کر دیے). After saving, Ali's balance goes from Rs 3,400 to Rs 3,100. The shop total is Rs 12,600.
4. Run [standard.png](public/samples/standard.png) for comparison. Expected result is **No obvious edits found**. Both samples are synthetic. They represent no real transfer.

For a quick trial without a microphone, tap **Try “Ali ke 450 rupay likh do”** on the dashboard. You can edit the result, then save it or close it. **Type instead** accepts a command in Urdu or Roman Urdu. Use **New entry** to fill out the form directly.

Switch to the right-to-left interface with **اردو**. Tap the speaker in the header to mute or restore spoken feedback. To review a receipt, select **View screenshot**, zoom in and compare its details with the warnings. **Listen in Urdu** replays the result.

![Example edited receipt, four flagged checks and a wallet verification reminder](media/receipt-check.png)

## Upload to GitHub and test on a phone

1. Create an empty repository. Upload the **contents** of the extracted folder. Keep `package.json`, `src/`, `public/` and `docs/` at the repository root. Do not upload just the ZIP. Alternatively, run these commands from the extracted folder with your own repository URL.

   ```sh
   git init
   git add .
   git commit -m "Add KhaataGuard prototype"
   git branch -M main
   git remote add origin https://github.com/YOUR-USERNAME/khaataguard.git
   git push -u origin main
   ```

2. In **Settings → Pages**, set **Source** to **Deploy from a branch**, then choose **main** and **/docs**. Save. The prebuilt site is ready to publish without a build service.
3. Once GitHub shows the site link, open it directly in Chrome on your phone over HTTPS. Grant microphone permission. If the browser offers **Install app** or **Add to Home screen**, you can use it from there.

GitHub Pages can make the site and all its bundled files public. Only fictional records and samples belong in the repository. Keep exported CSV files and screenshots containing private information out of Git.

## Using your own ledger

- Select the shop icon in the header, then **Switch to my own ledger**. The demo ledger remains separate. Use the settings to change the shop name, turn Urdu audio on or off, and export the current ledger as CSV.
- Tap a dashboard total to see customers who owe money, today’s payments or all customers. Choose **Udhaar** or **Payments** under **Recent entries**, then **View history** to see the matching total. Search by name, note or amount to narrow the results.
- **Customers** lists the highest balances first. Select a name to see the balance after each entry. Choose **Give udhaar** to increase what the customer owes or **Receive payment** to lower it. Use **Use full balance** for a complete repayment. Check the before and after amounts, then save. To fix a mistake, open the most recent entry in the ledger and confirm **Undo last entry**.
- Each entry accepts whole rupees from 1 to 9,999,999. Repayments above the outstanding balance are blocked. Dates and daily totals use Pakistan time. CSV timestamps use UTC.
- Entries are in local browser storage. A different browser, device, URL or port can show a different ledger. Data is unencrypted and accessible to other users of the browser profile. Clearing site data, using private browsing or losing the device can erase it. Use one tab, export regularly and keep exports private. There is no account, cross-device sync or CSV restore function.
- In a supported browser, the production site caches the app and bundled audio. To prepare for offline use, load it online, reload and scan a sample. The receipt engine downloads on first use. Browser storage limits or eviction may require another online visit.

## What the prototype checks

**Voice.** The browser's speech recognizer runs with `ur-PK`. Depending on browser and platform it may send audio to the browser provider and require internet access. KhaataGuard does not record audio files. A local rule-based parser extracts a customer, whole-rupee amount, direction and note. It accepts one command at a time, resolves unique first names, and has a finite Urdu/Roman Urdu name and number dictionary. Check every draft, especially unfamiliar names and numbers. A local Urdu system voice can read a name and amount. Otherwise the app uses [bundled spoken prompts](AUDIO.md) for the action or result.

**Receipts.** PNG, JPEG and WebP files up to 10 MB are processed locally. The browser runs Tesseract.js with the English LSTM model, reads bounding boxes and compares image pixels. User images and OCR text are neither uploaded nor added to the ledger. A scan never marks a debt as paid.

| Check | What can trigger a warning |
| --- | --- |
| Font consistency | Unusual digit height or ink coverage in detail rows, or inconsistent digit heights within an amount |
| Transaction ID | Conflicting IDs, repeated identical digits, or a value outside a broad 8–20 numeric digit pattern |
| Date and time | Invalid date or time, timestamp more than 10 minutes ahead of Pakistan time, or vertical misalignment with its label |
| Sender | Contradictory numbers or an unexpected Pakistani mobile format. Missing or masked numbers remain unknown |

These are illustrative heuristics, independent of any official wallet format. Two or more warnings on a recognized wallet with sufficient OCR confidence give a red alert. A single warning, missing evidence, poor OCR, an unclear provider or incomplete payment wording requires review. A low-risk result requires a readable positive amount, a recognized provider and four passing checks.

**Always confirm the incoming transaction in your own wallet.** Compare the amount, sender, time and transaction ID. A convincing edit, an old valid screenshot or a reused receipt can pass all checks. Genuine layouts can also trigger warnings. The prototype has no access to Easypaisa or JazzCash records. Its accuracy has not been measured on a representative set of real receipts. The included examples demonstrate behavior only.

## Development and testing

Use Node 24 or a supported Node 22 release. The project uses React, Vite, Lucide, Manrope, Noto Sans Arabic and Tesseract.js. Third-party license information is in [docs/THIRD-PARTY.txt](docs/THIRD-PARTY.txt).

| Command | Purpose |
| --- | --- |
| `npm ci` | Install pinned dependencies for development or tests |
| `npm run dev` | Serve source with live reload. Stop the quick-start server first |
| `npm test` | Run parser, ledger, image measurement and receipt rule tests |
| `npx playwright install chromium` | Install a test browser once |
| `npm run test:browser` | Rebuild and run Chromium flows, including real receipt OCR, audio decoding and offline reload |
| `npm run build` | Regenerate the **entire** `docs/` website from source |
| `npm start` | Serve the current `docs/` on localhost without dependencies |

Commit the refreshed `docs/` after changing the source. Keep handwritten files outside that generated directory. The included GitHub Actions workflow runs tests on pushes and pull requests. It does not publish your repository. If a previously installed site shows an old version, close all its tabs and reopen it after the update downloads. Avoid clearing storage when you have unexported entries.

The automated voice input tests supply a simulated Urdu transcript and a microphone-denied error. Test actual microphone recognition and audio volume on your target device. A local system Chromium can be selected with `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH`.

- `src/parse.js` and `src/ledger.js` handle command interpretation and financial calculations.
- `src/receipt.js`, `src/receiptChecks.js` and `src/receiptVision.js` implement local OCR, text checks and visual measurements.
- `src/audio.js` handles Urdu speech synthesis and fallback clips in `public/audio/`.
- `src/*.jsx` and `src/style.css` implement the bilingual interface.
- `scripts/` prepares local assets, offline caching and the prebuilt server.

## Measuring cost saved

The proposed **PKR 3,000–8,000 per shop per month** is a pilot hypothesis. It has not been verified. For a field test, compare a baseline month with a month using the app. Record confirmed uncollected credit and confirmed transfer losses, adjust for sales volume and subtract any extra operating costs. Keep disputed or unconfirmed cases separate. Do not count a warning or a recorded debt as money saved.

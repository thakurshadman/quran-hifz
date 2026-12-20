# M0 · Live Al-Fatiha practice

Memorize shows the current ayah and highlights the last word the tracker matched.
Exam hides the text. Choose live review prompts or wait until you tap Finish.
A pause never ends the session. Confirmed alerts are suggestions. A blank report
does not prove you finished or recited correctly.

## Run locally

Use Node 22.12+, Rust stable, Bash, curl and sha256sum.

```sh
rustup target add wasm32-unknown-unknown
npm ci
npm test
npm run build
npm run preview -- --port 4180
```

Open http://localhost:4180 in Chrome. Phones need HTTPS.
In another terminal run `node smoke.mjs` with Chromium installed.
Set CHROME to the browser executable if needed. Set AUDIO to an absolute
path to a public 48 kHz mono WAV to simulate recitation.

Try both exam choices. Check that a breath leaves the mic on, Finish
turns it off and no text or prompts appear early in delayed mode.
Test permission denial and retry. Phone testing is still needed.

## Why this experiment uses Tilawa

Tilawa Lite tracks words as you speak. HisnLabs worked on recorded clips
and needs separate streaming tests. The browser captures sound with automatic
gain, echo cancellation and noise suppression requested off. Audio goes to
Tilawa in this tab. Telemetry is off. Only the models and page files are
downloaded. No audio upload or recording storage is implemented.

Rust runs the feedback timing rules in WebAssembly. The Tilawa web SDK uses
ONNX Runtime Web to run the models. Vite builds the static files and Playwright
tests Chromium. These tools are open source with no service fee. Keep the lockfile
and model checksums current and review upstream updates before shipping.
The first load is large. Serve from a trusted origin and keep the credits.
This prototype does not provide offline page reopening or a numerical grade.

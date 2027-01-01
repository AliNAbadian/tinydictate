# TinyDictate 🎙️
Private Chrome MV3 extension prototype. Local voice-to-text for a selected input, textarea or supported contenteditable on a web page. No paid API or audio upload. Persian, English; only the selected language pack downloads on first use (about 34 / 32 MiB), verifies SHA-256 and caches locally.

## Windows / Chrome setup

```bat
git clone -b develop https://github.com/AliNAbadian/tinydictate.git
cd tinydictate
bun install
bun run build
```

Alternatively `npm ci` and `npm run build` (Node.js 24). Build packages the checked executable WASM; model weights are browser-downloaded data. Open `chrome://extensions`, turn on Developer mode, select **Load unpacked**, choose the generated `dist` folder. Pin TinyDictate and open it using the toolbar icon. Click a writable field, choose a language, and Start dictation in the side panel. Allow microphone access if prompted. Click another writable field in the same tab to switch the dictation destination without closing the panel. Speech capture is paused briefly while starting a fresh recognition segment, so earlier text stays in the old field. Selecting a non-writable or sensitive field pauses dictation until a writable field is selected. Changing tabs stops recording. Existing content is preserved; only the selected span is replaced. Do not dictate sensitive information or use it to enter passwords, OTPs or payments. It never clicks Send or submits forms. If browser cannot reach GitHub for model data, `bun run setup:models` then `bun run build` and reload the extension packages model weights for offline use. The first run may require microphone permission via the extension's permission page.

## Limitations
Standard top-frame inputs, textareas and supported contenteditable fields; restricted browser pages and cross-origin frames are not supported. Sites with custom rich-text editors may reject programmatic edits or rerender the target; the extension stops rather than overwriting an unrelated field. Verify on Gmail, ChatGPT and LinkedIn on your own browser; do not assume all websites. Chrome extension runtime installation was blocked by the test environment's OS process-socket restrictions. The built content script ran in a real Chromium fixture, and actual local TinyASR synthetic audio updated a real textarea using mocked Chrome tab messaging. No paid AI service used. Real Persian speech and the real toolbar/side-panel Chrome integration are still to be verified locally.

## Development
React, TypeScript, Vite, Tailwind4, Base Nova UI primitives. Feature slices for field targeting and local speech; `src/app` composes side panel. `public/manifest.json` binds background, content and side panel. TinyASR WASM and code are packaged, not fetched at runtime. Pinned upstream Apache-2.0: https://github.com/dkaraush/tinyasr; model card https://huggingface.co/TelegramMessenger/TinyASR; Silero VAD MIT. See LICENSE-TinyASR.txt and THIRD_PARTY_NOTICES.md.

```sh
npm test
npm run lint
npm run build
CHROMIUM_PATH=/path/to/chromium node tests/content-browser.mjs
```

For integration fixture: `npm run setup:models && npm run build`, run `npm run dev -- --port 5187`, then `CHROMIUM_PATH=/path/to/chromium VOICE_FIXTURE=/path/to/english.wav node tests/dictation-browser.mjs`. It mocks Chrome tab messaging only, uses the real browser ASR and DOM. For a minimal extension package, keep only `public/asr/tinyasr.wasm` and rebuild; model weights download on use.

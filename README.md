# TinyDictate 🎙️

![TinyDictate — Speak it. Type it. A lime-green microphone keycap beside an audio waveform.](docs/tinydictate-thumbnail.png)

Public beta Chrome MV3 extension prototype. Local voice-to-text for a selected input, textarea or supported contenteditable on a web page. No paid API or audio upload. Persian, English; only the selected language pack downloads on first use (about 34 / 32 MiB), verifies SHA-256 and caches locally.

## Try the beta

This project is open source under Apache-2.0 and available publicly for early testers. It is not yet a Chrome Web Store release.

1. Open the TinyDictate installation guide and click **Download TinyDictate.zip**. If you have the source checkout, run `npm ci` and `npm run build:guide` with Node.js 24, then open `install-guide/index.html`. The GitHub source ZIP cannot be loaded directly.
2. Extract it into its own folder.
3. Open `chrome://extensions`, enable Developer mode, select **Load unpacked**, and choose the folder containing `manifest.json`.
4. Open TinyDictate on an ordinary webpage, enable its microphone permission, and select a writable text field. Choose a language and start dictation. The first use downloads the selected model.

Share bugs and feedback in GitHub Issues; use non-sensitive sample text while testing. You can also build from source below.

## Building the installation guide

`npm run build:guide` builds the extension and produces a standalone page and matching ZIP in `install-guide/`. Keep both files together. Test the guide locally with `node tests/guide-browser.mjs` using Chrome or set `CHROMIUM_PATH`. This checks the download and walkthrough but does not install the extension.

### Publish the documentation on GitHub Pages

After approval, merge the site and workflow into the default branch. In repository **Settings ? Pages**, choose **GitHub Actions** as the source. In **Actions ? Publish installation docs ? Run workflow**, select the reviewed branch and run it. The deployment summary provides the live URL. The expected project URL is https://alinabadian.github.io/tinydictate/.

Deployment is manual. Repeat the workflow for each update. It builds and tests the guide and matching extension ZIP together. Only the generated `install-guide/` directory is uploaded.

## Windows / Chrome setup

```bat
git clone -b develop https://github.com/AliNAbadian/tinydictate.git
cd tinydictate
bun install
bun run build
```

Alternatively `npm ci` and `npm run build` (Node.js 24). Build packages the checked executable WASM and fixed VAD graph; only language weights are browser-downloaded data. Open `chrome://extensions`, turn on Developer mode, select **Load unpacked**, choose the generated `dist` folder. Pin TinyDictate and open it using the toolbar icon. Click a writable field, choose a language, and Start dictation in the side panel. On opening the side panel, TinyDictate checks microphone access using the Permissions API. If it is not granted, the setup dialog blocks recording and offers Enable microphone. Click it to open the extension permission tab, click Allow microphone, approve Chrome’s prompt, then Return to website. The panel unlocks automatically when the grant is confirmed. Already-granted access skips setup; revocation locks the panel again. Start dictation explicitly after setup. Click another writable field in the same tab to switch the dictation destination without closing the panel. Speech capture is paused briefly while starting a fresh recognition segment, so earlier text stays in the old field. Selecting a non-writable or sensitive field pauses dictation until a writable field is selected. Changing tabs stops recording. Existing content is preserved; only the selected span is replaced. Do not dictate sensitive information or use it to enter passwords, OTPs or payments. It never clicks Send or submits forms. If browser cannot reach GitHub for model data, `bun run setup:models` then `bun run build` and reload the extension packages model weights for offline use. If permission is denied or dismissed, use Enable microphone in the setup dialog. If Chrome no longer prompts, open chrome://extensions → TinyDictate → Details → Site settings → Microphone → Allow, and check Windows microphone privacy settings. A missing page script is re-injected only if Chrome already granted activeTab; for a different origin, click the toolbar icon there.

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

For integration fixture: `npm run setup:models && npm run build`, run `npm run dev -- --port 5187`, then `CHROMIUM_PATH=/path/to/chromium VOICE_FIXTURE=/path/to/english.wav node tests/dictation-browser.mjs`. It mocks Chrome tab messaging only, uses the real browser ASR and DOM. For a minimal extension package, keep only `public/asr/tinyasr.wasm` and `public/asr/silero_vad.onnx.gz` and rebuild; model weights download on use.


## Chrome extension development rules

- Manifest V3; minimum Chrome 116. Use the toolbar action as the explicit gesture for the Side Panel and temporary activeTab grant. No persistent all-sites permission, no privilege escalation or internal-page injection. Reconnect a missing content script only where Chrome permits it.
- Get the initial microphone permission through a visible, regular extension tab via getUserMedia on click. Stop the permission-check stream immediately. Never auto-record merely because permission is granted; the user starts dictation explicitly.
- Capture PCM with the packaged AudioWorkletNode, not the deprecated ScriptProcessorNode. Audio is batched locally and the worklet discards prior-field buffers on destination switches. See [Chrome AudioWorklet guidance](https://developer.chrome.com/blog/audio-worklet).
- Keep WASM, workers, JavaScript and the fixed VAD graph inside the built extension. Only fixed SHA-256-verified speech language weights are fetched from the pinned upstream assets. No remote script execution; no audio upload, no form submission, no password/OTP input.
- Read Chrome's [activeTab guide](https://developer.chrome.com/docs/extensions/develop/concepts/activeTab), [scripting API](https://developer.chrome.com/docs/extensions/reference/api/scripting), [Side Panel API](https://developer.chrome.com/docs/extensions/reference/api/sidePanel), and [MV3 remote-hosted code guidance](https://developer.chrome.com/docs/extensions/develop/migrate/remote-hosted-code). The [Chromium extensions team discussion on microphone capture](https://groups.google.com/a/chromium.org/g/chromium-extensions/c/V09VMCLzvWM) describes the initial permission limitation.
- Chrome Web Store approval and real Windows Chrome permission UX must be verified separately; passing fixture tests does not establish approval.

## Contributing

Fork the repository, create a feature branch from `develop`, and submit a pull request targeting `develop`. Contributions are reviewed by the maintainer before merging. See [CONTRIBUTING.md](CONTRIBUTING.md).

## License

TinyDictate is licensed under [Apache-2.0](LICENSE). Third-party code, models, and fonts retain their respective licenses; see [NOTICE](NOTICE), [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md), and the upstream license files.

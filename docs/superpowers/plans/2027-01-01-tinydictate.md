# TinyDictate Implementation Plan
> **For agentic workers:** use superpowers:executing-plans.

**Goal:** local speech-to-text in a deliberately chosen web field, with minimal permissions and no submission.

**Architecture:** MV3 service worker injects content script upon toolbar click; side panel locks a target and owns the audio lifecycle; packaged worker executes TinyASR with lazy, checksum-verified model assets; content script owns field operations.

**Tech Stack:** React, TypeScript, Vite, Tailwind4, Chrome scripting/sidePanel APIs, packaged WASM, node tests, Playwright.

**Spec:** `docs/superpowers/specs/2027-01-01-tinydictate.md`

## Tasks
- [ ] RED/GREEN pure insertion tests: keep prefix/suffix, update transcript span, reject changes and sensitive types.
- [ ] Content-script lock/update/release and browser fixture tests for input, textarea, contenteditable, change/invalid target, no submit.
- [ ] Package MV3, side panel, local speech integration and language cache, verify worker locally with synthetic audio; no remote executable code.
- [ ] Build/test and deliver unpacked folder archive and instructions. Distinguish real extension install, actual speech and fixtures from untested websites.

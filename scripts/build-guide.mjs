import { build } from 'vite'
import { zipSync } from 'fflate'
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'

const output = 'install-guide'
mkdirSync(output, { recursive: true })
const files = {}
for (const entry of readdirSync('dist', { recursive: true, withFileTypes: true })) {
  if (!entry.isFile()) continue
  const path = entry.parentPath.replaceAll('\\', '/') + '/' + entry.name
  files[path.slice('dist/'.length)] = readFileSync(path)
}
for (const name of ['LICENSE', 'LICENSE-TinyASR.txt', 'NOTICE', 'THIRD_PARTY_NOTICES.md']) {
  files[name] = readFileSync(name)
}
writeFileSync(output + '/TinyDictate.zip', zipSync(files))

// Inline the guide so it also opens directly from disk without a server.
const bundle = await build({
  publicDir: false,
  build: {
    write: false, cssCodeSplit: false,
    assetsInlineLimit: 200000,
    rolldownOptions: { input: 'src/features/install/Guide.tsx', output: { format: 'iife' } }
  }
})
const js = bundle.output.find(item => item.type === 'chunk').code
const css = bundle.output.find(item => item.fileName.endsWith('.css')).source
writeFileSync(output + '/index.html', `<!doctype html>
<html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Install TinyDictate for Chrome</title><style>${css}</style>
<div id="root"></div><script>${js.replaceAll(/<\/script/gi, '<\\/script')}</script></html>`)



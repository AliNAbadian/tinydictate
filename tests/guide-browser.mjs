import { chromium } from 'playwright-core'
import { unzipSync } from 'fflate'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

import { createServer } from 'node:http'

const server = createServer((request, response) => {
  const name = request.url === '/tinydictate/' ? 'index.html' :
    request.url === '/tinydictate/TinyDictate.zip' ? 'TinyDictate.zip' : null
  if (!name) return response.writeHead(404).end()
  response.setHeader('Content-Type', name.endsWith('zip') ? 'application/zip' : 'text/html')
  response.end(readFileSync('install-guide/' + name))
})

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH, channel: process.env.CHROMIUM_PATH ? undefined : 'chrome' })
try {
  const page = await browser.newPage({ viewport: { width: 360, height: 800 } })
  page.setDefaultTimeout(4000)
  page.on('pageerror', console.error)
  await page.goto(new URL('../install-guide/index.html', import.meta.url).href)
  await page.getByText(/offline guide/).waitFor()
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve))
  await page.goto('http://127.0.0.1:' + server.address().port + '/tinydictate/')
  const download = page.waitForEvent('download')
  await page.getByRole('link', {name: /Download/}).click()
  const files = unzipSync(readFileSync(await (await download).path()))
  assert.equal(JSON.parse(Buffer.from(files['manifest.json']).toString()).name, 'TinyDictate')
  for (const path of ['content.js', 'background.js', 'asr/tinyasr.wasm', 'index.html']) {
    assert.ok(readFileSync('dist/' + path).equals(files[path]))
  }
  await page.getByText(/extracted the folder/).click()
  await page.evaluate(() => Object.defineProperty(navigator, 'clipboard', {value: undefined}))
  await page.getByText('Copy', {exact:true}).click()
  await page.getByRole('status').getByText(/manually/).waitFor()
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
  await page.getByText(/I see TinyDictate/).click()
  await page.getByText('Try your first dictation').waitFor()
  await page.getByRole('link', {name: 'First dictation'}).click()
  assert.ok(page.url().endsWith('/tinydictate/#first-use'))
  await page.getByRole('textbox').fill('Hello world')
  await page.setViewportSize({width:1280, height:800})
  await page.getByText('No text appears').click()
  await page.getByText(/embedded editors/).waitFor()
  console.log('PASS guide download, ZIP, clipboard fallback, narrow layout and completion')
} finally {
  server.close()
  await browser.close()
}

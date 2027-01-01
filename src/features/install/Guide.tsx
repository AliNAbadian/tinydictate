import { useState } from 'react'
import { createRoot } from 'react-dom/client'
import { AudioLines, ArrowRight, Check, Copy, Download, FileArchive, FolderOpen, FileJson, ToggleRight } from 'lucide-react'
import { Button, buttonVariants } from '@/components/ui/button'
import '../../index.css'

const address = 'chrome://extensions'
const steps = ['Download', 'Extract', 'Load in Chrome']

function Guide() {
  const [step, setStep] = useState(0)
  const [status, setStatus] = useState('')
  async function copyAddress() {
    try {
      await navigator.clipboard.writeText(address)
      setStatus('Copied. Paste into a new tab and press Enter.')
    } catch {
      setStatus('Select the address above and copy it manually.')
    }
  }

  return <>
    <header className="border-b border-border">
      <div className="mx-auto flex max-w-5xl items-center gap-2 px-5 py-5 font-semibold">
        <AudioLines className="text-primary" /> TinyDictate
        <span className="border-l border-border pl-3 text-sm font-normal text-secondary-text">Docs</span>
        <a className="ml-auto text-sm hover:text-primary" href="https://github.com/AliNAbadian/tinydictate">GitHub ↗</a>
      </div>
    </header>
    <div className="mx-auto grid max-w-5xl items-start gap-8 px-5 py-7 md:grid-cols-[12rem_1fr] md:py-14">
    <nav aria-label="Documentation" className="flex flex-wrap gap-4 text-sm text-secondary-text md:sticky md:top-10 md:flex-col [&_a:hover]:text-primary">
      <strong className="hidden text-foreground md:block">Getting started</strong>
      <a href="#install">Installation</a>
      <a href="#first-use">First dictation</a>
      <a href="#updates">Updates</a>
      <a href="#help">Troubleshooting</a>
    </nav>
    <main className="min-w-0 max-w-2xl [&_h2]:text-xl [&_h2]:font-semibold [&_section]:scroll-mt-8">
    <section id="install">
    <div className="flex items-center justify-between gap-3">
      <div>
        <p className="text-sm font-medium text-primary">Desktop Chrome 116+ · Public beta</p>
        <h1 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">Install TinyDictate</h1>
      </div>
      <div aria-hidden="true" className="hidden items-center gap-1 sm:flex">
        {[8,16,30,18,42,64,32,14,24,48,76,54,24,38,18,10,20,8].map((height,i) =>
          <span key={i} style={{height, opacity: .35 + height / 120}} className="w-1.5 rounded-full bg-primary" />)}
      </div>
    </div>
    <p className="mt-4 leading-7 text-secondary-text">Dictate in English or Persian directly into a text field. Speech recognition runs on your device. You can install the beta without a developer account.</p>
    <nav aria-label="Installation steps" className="my-7 flex justify-between gap-2">
      {steps.map((label, i) => <button key={label} aria-current={step === i ? 'step' : undefined}
        onClick={() => setStep(i)} className={`flex flex-1 cursor-pointer flex-col gap-2 border-t-2 pt-3 text-left text-sm sm:flex-row ${step >= i ? 'border-primary text-primary' : 'border-border text-secondary-text'}`}>
        <span>0{i+1}</span>{label}
      </button>)}
    </nav>
    <section aria-live="polite" className="space-y-5 rounded-2xl border border-border bg-surface p-5 sm:p-8 [&_h2]:text-xl [&_h2]:font-semibold [&_p]:text-secondary-text">
      {step === 0 && <>
        <h2>Get the extension ZIP</h2>
        <p>This beta hasn’t been reviewed by the Chrome Web Store. Only install it from a source you trust.</p>
        <a className={buttonVariants()} href="./TinyDictate.zip" download onClick={() => setStep(1)}>
          <Download /> Download TinyDictate.zip
        </a>
      </>}
      {step === 1 && <>
        <h2>Unpack the ZIP</h2>
        <p>In Downloads, right-click TinyDictate.zip and choose Extract All on Windows. On Mac, double-click the ZIP.</p>
        <div className="space-y-2 rounded-xl bg-raised p-4 text-sm [&_div]:flex [&_div]:gap-2 [&_svg]:size-5">
          <div><FileArchive /> TinyDictate.zip</div>
          <div className="ml-4 text-primary"><FolderOpen /> TinyDictate</div>
          <div className="ml-8"><FileJson /> manifest.json</div>
        </div>
        <p>Move the extracted folder somewhere permanent, like Documents. Chrome needs it to stay there.</p>
        <Button onClick={() => setStep(2)}>I’ve extracted the folder <ArrowRight /></Button>
      </>}
      {step === 2 && <>
        <h2>Load the folder in Chrome</h2>
        <p>Paste this address into a new Chrome tab and press Enter.</p>
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-raised p-3">
          <code className="select-all text-sm">{address}</code>
          <Button variant="outline" onClick={copyAddress}><Copy /> Copy</Button>
        </div>
        {status && <p role="status">{status}</p>}
        <div className="flex items-center justify-end gap-2 rounded-t-xl bg-raised p-3 text-sm">Developer mode <ToggleRight className="text-primary" /></div>
        <div className="-mt-5 rounded-b-xl border border-border p-3"><span className="inline-block rounded-full border border-primary px-3 py-1 text-sm text-primary">Load unpacked</span></div>
        <p>Turn on Developer mode at the top right. Click Load unpacked and select the extracted folder containing manifest.json.</p>
        <Button onClick={() => setStep(3)}><Check /> I see TinyDictate in Chrome</Button>
      </>}
      {step === 3 && <>
        <h2>Try your first dictation</h2>
        <p>On a regular website, open Chrome’s Extensions menu, pin TinyDictate and click its icon. Enable the microphone, allow access, then return to the website.</p>
        <p>Click a non-sensitive text field, choose English or Persian and start dictation. The first run downloads about 32–34 MiB. Speech stays on your device.</p>
        <a href="#first-use" className={buttonVariants({variant:'outline'})}>Test dictation below ↓</a>
      </>}
    </section>
    </section>
    <div className="mt-12 space-y-10 leading-7 [&_p]:text-secondary-text [&_section]:space-y-4">
      <section id="first-use">
        <h2>Make your first dictation</h2>
        <p>Open Chrome’s Extensions menu and pin TinyDictate. On this website, click its toolbar icon, choose Enable microphone, approve the prompt and return to this tab.</p>
        <p>Click the practice field, choose English or Persian in the side panel and start dictation. The first download takes about 32–34 MiB. Say “Hello world” and stop recording.</p>
        {location.protocol === 'file:' ?
          <p>For this offline guide, practice on a regular HTTPS website instead. Chrome restricts extensions on local files.</p> :
          <label className="block text-sm">Practice field · Use sample text only
            <textarea dir="auto" autoComplete="off" spellCheck={false} rows={3}
              className="mt-2 block w-full rounded-xl border border-border bg-surface p-4 text-base focus:border-primary focus:outline-none"
              placeholder="Your words will appear here…" />
          </label>}
        <p>Switching tabs stops recording. Avoid passwords, verification codes and payment details.</p>
      </section>
      <section id="updates">
        <h2>Update TinyDictate</h2>
        <p>Unpacked extensions need manual updates. Download the new ZIP from step 1, extract it and replace the files in the original extension folder. Open chrome://extensions and click Reload on the TinyDictate card. Refresh your website before dictating again.</p>
      </section>
      <section id="help" className="[&_details]:border-b [&_details]:border-border [&_details]:pb-4 [&_summary]:cursor-pointer [&_p]:mt-2">
        <h2>Troubleshooting</h2>
        <details><summary>Chrome can’t find the manifest</summary><p>Select the extracted folder that directly contains manifest.json. GitHub’s source code ZIP won’t work.</p></details>
        <details><summary>Developer mode is unavailable</summary><p>Use desktop Chrome. If your browser is managed, ask your administrator whether unpacked extensions are allowed.</p></details>
        <details><summary>Chrome blocked the microphone</summary><p>Open chrome://extensions, find TinyDictate and open Details → Site settings. Allow microphone access and check your operating system’s microphone settings.</p></details>
        <details><summary>No text appears</summary><p>Open TinyDictate from the toolbar on the current website and select a plain text field. Wait for the language download to finish. Chrome settings pages and some embedded editors are unsupported.</p></details>
        <a className="inline-block text-sm text-primary hover:underline" href="https://github.com/AliNAbadian/tinydictate/issues">Report an issue on GitHub ↗</a>
      </section>
    </div>
    </main>
    </div>
  </>
}

createRoot(document.getElementById('root')!).render(<Guide />)

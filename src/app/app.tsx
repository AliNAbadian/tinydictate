import {CheckCircle2,LoaderCircle,Mic,ShieldCheck,Square} from 'lucide-react';
import {Button} from '@/components/ui/button';
import {BrandHeader} from '@/components/brand-header';
import {CreatorFooter} from '@/components/creator-footer';
import {MicrophoneGate} from '@/features/dictation/components/microphone-gate';
import {MicrophonePermissionPage} from '@/features/dictation/components/permission-page';
import {useDictation} from './use-dictation';

export function App() {
  return new URLSearchParams(location.search).has('permission')
    ? <MicrophonePermissionPage />
    : <MicrophoneGate><DictationPanel /></MicrophoneGate>;
}

function DictationPanel() {
  const d=useDictation(),s=d.speech;
  const preparing=d.locking||s.loading;
  const selected=d.targetLabel.includes('selected');
  const recording=s.recording&&!preparing;

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-xl flex-col px-4 py-4">
      <BrandHeader />
      <section className="pb-5 pt-5">
        <h2 className="text-2xl font-medium leading-8">Voice typing</h2>
        <p className="mt-2 text-sm leading-5 text-secondary-text">
          Speak into any writable text field. Choose a field on the webpage, then start dictation.
        </p>
      </section>
      <section className="space-y-4 rounded-xl border border-hairline bg-surface p-3" aria-label="Dictation controls">
        <div className="flex min-h-10 items-center justify-between gap-3">
          <label htmlFor="language" className="text-sm text-secondary-text">Language</label>
          <select
            id="language"
            value={d.language}
            disabled={preparing||s.recording}
            onChange={event=>d.setLanguage(event.target.value as 'fa'|'en')}
            className="h-10 min-w-24 rounded-lg border border-hairline bg-raised px-3 text-sm text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            <option value="fa" lang="fa">فارسی</option>
            <option value="en">English</option>
          </select>
        </div>
        <div className="flex min-h-10 items-center gap-2 rounded-lg bg-raised px-3 py-2 text-sm text-secondary-text">
          <CheckCircle2 size={16} strokeWidth={1.5} className={selected?'shrink-0 text-primary':'shrink-0 text-muted-foreground'} aria-hidden="true"/>
          <span>{d.targetLabel}</span>
        </div>
        <Button
          aria-label={s.recording?'Stop recording':'Start recording'}
          disabled={preparing}
          onClick={()=>s.recording?d.stop():void d.start()}
          className={`h-12 w-full gap-2 rounded-lg text-sm font-medium transition-colors duration-150 ${recording?'border border-red-400/35 bg-[#392324] text-[#ffcccc] hover:bg-[#462a2b]':'bg-primary text-primary-foreground hover:bg-[#b9e77a]'}`}
        >
          {preparing?<LoaderCircle className="animate-spin" size={16} strokeWidth={1.5}/>:recording?<Square size={16} strokeWidth={1.5}/>:<Mic size={16} strokeWidth={1.5}/>}
          <span>{preparing?'Preparing TinyASR…':recording?'Stop recording':'Start dictation'}</span>
        </Button>
        {s.progress&&<div className="space-y-2">
          <p className="flex justify-between gap-2 text-xs tabular-nums text-secondary-text">
            <span>{s.progress.phase==='cached'?'Cached model':'Downloading model'}</span>
            <span>{(s.progress.loaded/1048576).toFixed(1)} / {(s.progress.total/1048576).toFixed(1)} MB</span>
          </p>
          <progress aria-label="Model download" className="h-2 w-full accent-primary" max={s.progress.total} value={s.progress.loaded}/>
        </div>}
        <p role="status" className="flex items-center gap-2 text-xs leading-4 text-secondary-text">
          <span aria-hidden="true" className={`size-2 shrink-0 rounded-full ${recording?'bg-primary':'bg-muted-foreground'}`}/>
          <span>{s.status}</span>
        </p>
        {d.error&&<p role="alert" className="text-sm leading-5 text-[#ffb4b4]">{d.error}</p>}
      </section>
      <section className="mt-5 space-y-3" aria-label="Live transcript">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-sm font-medium">Live transcript</h3>
          <span className="text-xs text-muted-foreground">{d.language==='fa'?'Persian':'English'}</span>
        </div>
        <div
          dir="auto"
          lang={d.transcript?d.language:'en'}
          aria-live="polite"
          className={`min-h-28 whitespace-pre-wrap break-words rounded-xl border bg-surface p-4 text-[15px] leading-7 text-foreground [unicode-bidi:plaintext] ${recording?'border-primary/40':'border-hairline'}`}
        >
          {d.transcript||<span className="text-sm leading-5 text-muted-foreground">Your words appear here as you speak</span>}
        </div>
        <p className="text-xs leading-5 text-secondary-text">Click another field in the same tab to switch while recording.</p>
      </section>
      <div className="mt-5 flex items-start gap-2 text-xs leading-5 text-secondary-text">
        <ShieldCheck size={16} strokeWidth={1.5} className="mt-0.5 shrink-0" aria-hidden="true"/>
        <p>Local TinyASR. No audio upload or automatic form submission.</p>
      </div>
      <CreatorFooter />
    </main>
  );
}

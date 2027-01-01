import {useState,type ReactNode} from 'react';
import {Dialog} from '@base-ui/react/dialog';
import {AudioLines,Mic,ShieldCheck,LoaderCircle,ArrowUpRight} from 'lucide-react';
import {Button} from '@/components/ui/button';
import {useMicrophoneAccess} from '../hooks/use-microphone-access';
import {openMicrophonePermissionPage} from '../model/microphone';

export function MicrophoneGate({children}:{children:ReactNode}) {
  const {access,refresh}=useMicrophoneAccess();
  const [opened,setOpened]=useState(false);
  const [error,setError]=useState('');
  async function enable() {
    setError('');
    try {
      await openMicrophonePermissionPage();
      setOpened(true);
    } catch {
      setError('Could not open the permission tab. Try again.');
    }
  }
  if(access==='granted')return children;
  if(access==='checking')return <main className="grid min-h-screen place-items-center p-6">
    <p role="status" className="flex items-center gap-2 text-sm text-muted-foreground"><LoaderCircle className="size-4 animate-spin"/>Checking microphone access…</p>
  </main>;

  return <main className="min-h-screen p-4">
    <header className="flex items-center gap-3 border-b border-white/10 pb-4 opacity-60">
      <div className="grid size-10 place-items-center rounded-xl bg-primary text-primary-foreground"><AudioLines size={23}/></div>
      <div><h1 className="text-lg font-semibold">TinyDictate</h1><p className="text-xs text-muted-foreground">Your voice. Any text field.</p></div>
    </header>
    <Dialog.Root open modal disablePointerDismissal>
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 bg-black/65 backdrop-blur-sm"/>
        <Dialog.Viewport className="fixed inset-0 grid place-items-center overflow-y-auto p-4">
          <Dialog.Popup className="w-full max-w-sm space-y-4 rounded-2xl border border-white/10 bg-[#181a21] p-5 shadow-xl outline-none">
            <div className="grid size-14 place-items-center rounded-2xl bg-primary/15 text-primary"><Mic size={27}/></div>
            <div className="space-y-2">
              <p className="text-[10px] font-semibold uppercase tracking-[.2em] text-primary">One-time setup</p>
              <Dialog.Title className="text-xl font-semibold tracking-tight">Enable your microphone</Dialog.Title>
              <Dialog.Description className="text-sm leading-6 text-zinc-400">TinyDictate needs microphone access to turn your speech into text on your device. Chrome opens a separate permission tab for this step.</Dialog.Description>
            </div>
            {access==='denied'&&<p role="status" className="rounded-lg border border-amber-400/20 bg-amber-400/10 p-3 text-xs leading-5 text-amber-200">Microphone access is blocked. If Chrome doesn't prompt, open TinyDictate's extension Details → Site settings and allow Microphone.</p>}
            {opened&&<p role="status" className="text-xs leading-5 text-muted-foreground">Complete the permission request in the new tab. This dialog will close when access is granted.</p>}
            {error&&<p role="alert" className="text-xs text-red-300">{error}</p>}
            <Button className="h-11 w-full rounded-xl bg-primary text-primary-foreground" onClick={()=>void enable()}>Enable microphone <ArrowUpRight size={16}/></Button>
            <Button variant="ghost" className="w-full" onClick={refresh}>Check again</Button>
            <div className="flex items-start gap-2 border-t border-white/10 pt-3 text-xs leading-5 text-muted-foreground"><ShieldCheck size={17} className="mt-0.5 shrink-0 text-primary"/>No audio is uploaded. Recording only starts when you choose Start dictation.</div>
          </Dialog.Popup>
        </Dialog.Viewport>
      </Dialog.Portal>
    </Dialog.Root>
  </main>;
}

import {useState,type ReactNode} from 'react';
import {Dialog} from '@base-ui/react/dialog';
import {Mic,ShieldCheck,LoaderCircle,ArrowUpRight} from 'lucide-react';
import {Button} from '@/components/ui/button';
import {BrandHeader} from '@/components/brand-header';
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
  if(access==='checking')return <main className="grid min-h-screen place-items-center p-4">
    <p role="status" className="flex items-center gap-2 text-sm text-secondary-text"><LoaderCircle className="size-4 animate-spin" strokeWidth={1.5}/>Checking microphone access…</p>
  </main>;

  return <main className="min-h-screen p-4">
    <BrandHeader/>
    <Dialog.Root open modal disablePointerDismissal>
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 bg-black/60"/>
        <Dialog.Viewport className="fixed inset-0 grid place-items-center overflow-y-auto p-4">
          <Dialog.Popup className="w-full max-w-sm space-y-4 rounded-xl border border-hairline bg-surface p-4 outline-none">
            <div className="flex items-center gap-2 text-xs leading-4 text-secondary-text"><Mic size={16} strokeWidth={1.5}/>One-time setup</div>
            <div className="space-y-2">
              <Dialog.Title className="text-xl font-medium leading-7">Enable your microphone</Dialog.Title>
              <Dialog.Description className="text-sm leading-5 text-secondary-text">TinyDictate converts speech on your device. Chrome opens a separate tab to request microphone permission.</Dialog.Description>
            </div>
            {access==='denied'&&<p role="status" className="rounded-lg border border-amber-400/20 bg-[#29241a] p-3 text-xs leading-5 text-amber-200">Microphone access is blocked. If Chrome doesn't prompt, open TinyDictate's extension Details → Site settings and allow Microphone.</p>}
            {opened&&<p role="status" className="text-xs leading-5 text-secondary-text">Complete the request in the new tab. This dialog closes when access is granted.</p>}
            {error&&<p role="alert" className="text-xs text-[#ffb4b4]">{error}</p>}
            <Button className="h-12 w-full rounded-lg bg-primary text-primary-foreground" onClick={()=>void enable()}>Enable microphone <ArrowUpRight size={16} strokeWidth={1.5}/></Button>
            <Button variant="ghost" className="h-10 w-full rounded-lg" onClick={refresh}>Check again</Button>
            <div className="flex items-start gap-2 border-t border-hairline pt-3 text-xs leading-5 text-secondary-text"><ShieldCheck size={16} strokeWidth={1.5} className="mt-0.5 shrink-0"/>Audio stays on your device. Recording starts only when you choose Start dictation.</div>
          </Dialog.Popup>
        </Dialog.Viewport>
      </Dialog.Portal>
    </Dialog.Root>
  </main>;
}

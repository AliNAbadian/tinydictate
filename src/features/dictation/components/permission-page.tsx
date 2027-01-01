import {useState} from 'react';
import {Button} from '@/components/ui/button';
import {microphoneError} from '../model/microphone';

export function MicrophonePermissionPage() {
  const [state,setState]=useState<'ready'|'asking'|'granted'|'error'>('ready');
  const [message,setMessage]=useState('');
  async function allow() {
    setState('asking');
    try {
      const media=await navigator.mediaDevices.getUserMedia({audio:true});
      media.getTracks().forEach(track=>track.stop());
      setState('granted');
      void chrome.runtime?.sendMessage?.({type:'tiny-microphone-verified'}).catch(()=>{});
      setMessage('Microphone enabled. Return to the website and start dictation.');
    } catch (error) {
      setState('error');
      setMessage(microphoneError(error));
    }
  }
  async function close() {
    const tab=await chrome.tabs.getCurrent();
    if(tab?.id!==undefined) await chrome.tabs.remove(tab.id);
  }
  return <main className="mx-auto max-w-lg space-y-5 p-8">
    <h1 className="text-2xl font-semibold">Enable TinyDictate microphone</h1>
    <p className="text-sm leading-6 text-zinc-400">Chrome asks for microphone access in a regular extension tab, not in the side panel. Choose Allow when prompted. This quick permission check stops the microphone immediately; no audio is stored or uploaded.</p>
    {state!=='granted'&&<Button disabled={state==='asking'} onClick={()=>void allow()}>{state==='asking'?'Waiting for permission…':'Allow microphone'}</Button>}
    {message&&<p role={state==='error'?'alert':'status'} className="text-sm leading-6">{message}</p>}
    {state==='error'&&<p className="text-sm text-zinc-400">If Chrome no longer prompts: Manage extensions → TinyDictate → Details → Site settings → Microphone → Allow. On Windows also check Settings → Privacy & security → Microphone.</p>}
    {state==='granted'&&<Button onClick={()=>void close()}>Return to website</Button>}
  </main>;
}

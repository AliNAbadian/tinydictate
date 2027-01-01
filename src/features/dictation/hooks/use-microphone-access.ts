import {useEffect,useRef,useState} from 'react';

export type MicrophoneAccess = PermissionState | 'checking' | 'unknown';

export function useMicrophoneAccess() {
  const [access,setAccess]=useState<MicrophoneAccess>('checking');
  const refreshRef=useRef<()=>void>(()=>{});
  useEffect(()=>{
    let alive=true,sequence=0;
    let watched:PermissionStatus|undefined;
    let confirmedInPermissionTab=false;
    const apply=()=>{
      if(!alive||!watched)return;
      if(watched.state!=='granted')confirmedInPermissionTab=false;
      setAccess(watched.state);
    };
    async function refresh(){
      const request=++sequence;
      try{
        const permission=await navigator.permissions.query({name:'microphone' as PermissionName});
        if(!alive||request!==sequence)return;
        watched?.removeEventListener('change',apply);
        watched=permission;
        watched.addEventListener('change',apply);
        apply();
      }catch{
        if(alive&&request===sequence)setAccess(confirmedInPermissionTab?'granted':'unknown');
      }
    }
    const focus=()=>{void refresh()};
    const visibility=()=>{if(document.visibilityState==='visible')void refresh()};
    const message=(event:{type?:string},sender:chrome.runtime.MessageSender)=>{
      // Only a successful check on our own extension's permission page can
      // resolve a browser without the microphone Permissions API.
      if(event.type==='tiny-microphone-verified'&&sender.id===chrome.runtime.id&&
        sender.url===chrome.runtime.getURL('index.html?permission=1')){
        confirmedInPermissionTab=true;
        void refresh();
      }
    };
    refreshRef.current=focus;
    window.addEventListener('focus',focus);
    document.addEventListener('visibilitychange',visibility);
    chrome.runtime.onMessage?.addListener(message);
    void refresh();
    return()=>{
      alive=false;
      watched?.removeEventListener('change',apply);
      window.removeEventListener('focus',focus);
      document.removeEventListener('visibilitychange',visibility);
      chrome.runtime.onMessage?.removeListener(message);
    };
  },[]);
  return {access,refresh:()=>refreshRef.current()};
}

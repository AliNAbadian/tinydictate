import assert from 'node:assert/strict';
import {chromium} from 'playwright-core';
const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/tmp/chromium',headless:true,args:['--no-sandbox']});
try {
 const p=await b.newPage();
 await p.addInitScript(()=>{
   window.permissionRequests=0;window.stopped=0;window.closedTab=0;window.granted=false;
   Object.defineProperty(navigator,'mediaDevices',{value:{getUserMedia:async()=>{window.permissionRequests++;if(!window.granted)throw new DOMException('Permission dismissed','NotAllowedError');return {getTracks:()=>[{stop:()=>window.stopped++}]}}}});
   window.chrome={tabs:{getCurrent:async()=>({id:42}),remove:async id=>{window.closedTab=id}}};
 });
 await p.goto('http://127.0.0.1:5187/?permission=1');
 assert.equal(await p.evaluate(()=>window.permissionRequests),0);
 await p.getByRole('button',{name:'Allow microphone'}).click();
 await p.getByRole('alert').getByText(/Microphone access was not granted/).waitFor();
 await p.evaluate(()=>window.granted=true);
 await p.getByRole('button',{name:'Allow microphone'}).click();
 await p.getByText('Microphone enabled. Return to the website and start dictation.').waitFor();
 assert.equal(await p.evaluate(()=>window.stopped),1);
 await p.getByRole('button',{name:'Return to website'}).click();
 assert.equal(await p.evaluate(()=>window.closedTab),42);
 console.log('PASS dedicated permission tab: explicit request, dismissal recovery, granted-track cleanup, return to website');
} finally {await b.close()}

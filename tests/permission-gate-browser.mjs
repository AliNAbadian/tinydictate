import assert from 'node:assert/strict';
import {chromium} from 'playwright-core';
const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/tmp/chromium',headless:true,args:['--no-sandbox']});
try {
 const p=await b.newPage({viewport:{width:340,height:650}});
 await p.addInitScript(()=>{
   const perm=new EventTarget();
   perm.state=sessionStorage.getItem('mock-mic')||'prompt';
   navigator.permissions.query=async()=>perm;
   window.setPermission=state=>{perm.state=state;sessionStorage.setItem('mock-mic',state);perm.dispatchEvent(new Event('change'))};
   window.micCalls=0;window.opened=[];
   Object.defineProperty(navigator,'mediaDevices',{value:{getUserMedia:async()=>{window.micCalls++;throw new Error('Should require explicit Start')} }});
   window.chrome={runtime:{getURL:p=>p,onMessage:{addListener(){},removeListener(){}}},tabs:{query:async()=>[{id:1}],sendMessage:async()=>({ok:true,available:true}),create:async opts=>window.opened.push(opts.url),onActivated:{addListener(){},removeListener(){}}}};
 });
 await p.goto('http://127.0.0.1:5187');
 const dialog=p.getByRole('dialog',{name:'Enable your microphone'});
 await dialog.waitFor({timeout:3000});
 assert.equal(await p.getByRole('button',{name:'Start recording'}).count(),0);
 await p.keyboard.press('Escape');
 assert.equal(await dialog.isVisible(),true);
 assert.equal(await p.evaluate(()=>window.micCalls),0);
 await dialog.getByRole('button',{name:'Enable microphone'}).click();
 assert.deepEqual(await p.evaluate(()=>window.opened),['index.html?permission=1']);
 await p.evaluate(()=>window.setPermission('granted'));
 await p.getByRole('button',{name:'Start recording'}).waitFor();
 assert.equal(await dialog.count(),0);
 assert.equal(await p.evaluate(()=>window.micCalls),0);
 await p.reload();
 await p.getByRole('button',{name:'Start recording'}).waitFor();
 assert.equal(await dialog.count(),0);
 await p.evaluate(()=>window.setPermission('denied'));
 await dialog.waitFor();
 assert.equal(await p.getByRole('button',{name:'Start recording'}).count(),0);
 assert.equal(await p.evaluate(()=>window.micCalls),0);
 await p.screenshot({path:'/tmp/tinydictate-microphone-gate.png',fullPage:true});
 console.log('PASS microphone gate: modal before app, no automatic capture, permission change, remembered grant, revocation locks again');
}finally{await b.close()}

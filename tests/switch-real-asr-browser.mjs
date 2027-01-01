import {chromium} from 'playwright-core';
import assert from 'node:assert/strict';
import {resolve} from 'node:path';
const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/tmp/chromium',headless:true,args:['--no-sandbox','--use-fake-ui-for-media-stream','--use-fake-device-for-media-stream','--use-file-for-fake-audio-capture='+process.env.VOICE_FIXTURE]});
try {
 const c=await b.newContext();
 const field=await c.newPage(); await field.goto('about:blank');
 await field.setContent('<input id="first" value="one: "><textarea id="second">two: </textarea>');
 await field.evaluate(()=>{window.chrome={runtime:{onMessage:{addListener:fn=>{window.messageHandler=fn}},sendMessage:msg=>window.notifyPanel(msg)}};window.send=msg=>new Promise(resolve=>window.messageHandler(msg,{},resolve));});
 const p=await c.newPage();
 await field.exposeFunction('notifyPanel',msg=>p.evaluate(msg=>window.notifyField(msg),msg));
 await p.exposeFunction('sendToField',msg=>field.evaluate(msg=>window.send(msg),msg));
 await p.addInitScript(()=>{
  AudioContext.prototype.createScriptProcessor=function(){throw new Error('Legacy ScriptProcessorNode must not be used');};
  navigator.permissions.query=async()=>Object.assign(new EventTarget(),{state:'granted'});
  const listeners=new Set();
  window.notifyField=msg=>{for(const listener of listeners)listener(msg,{tab:{id:1}})};
  window.chrome={tabs:{query:async()=>[{id:1}],sendMessage:async(_id,msg)=>window.sendToField(msg),onActivated:{addListener(){},removeListener(){}},create:async()=>{}},runtime:{getURL:s=>s,onMessage:{addListener:fn=>listeners.add(fn),removeListener:fn=>listeners.delete(fn)}}};
 });
 await field.addScriptTag({path:resolve('dist/content.js')});
 await p.goto('http://127.0.0.1:5187');
 await p.getByLabel('Language').selectOption('en');
 await field.locator('#first').evaluate(e=>{e.setSelectionRange(e.value.length,e.value.length);e.focus()});
 await p.getByRole('button',{name:'Start recording'}).click();
 await Promise.race([p.getByText('Listening locally…',{exact:true}).waitFor({timeout:90000}),p.getByText('Legacy ScriptProcessorNode must not be used',{exact:true}).waitFor({timeout:90000}).then(()=>{throw new Error('Deprecated capture API was invoked')})]);
 await field.waitForFunction(()=>document.querySelector('#first').value.toLowerCase().includes('background'),{},{timeout:20000});
 await field.locator('#second').evaluate(e=>{e.setSelectionRange(e.value.length,e.value.length);e.focus()});
 await field.waitForFunction(()=>document.querySelector('#second').hasAttribute('data-tinydictate-active'),{},{timeout:2500});
 const first=await field.locator('#first').inputValue();
 await field.waitForFunction(()=>document.querySelector('#second').value.toLowerCase().includes('background'),{},{timeout:25000});
 assert.equal(await field.locator('#first').inputValue(),first);
 assert.match(await field.locator('#second').inputValue(),/^two: /);
 await p.getByRole('button',{name:'Stop recording'}).click();
 await p.getByText('Speech processed locally.',{exact:false}).waitFor();
 console.log('PASS real TinyASR reset while microphone remains active; both fields preserved:',first,await field.locator('#second').inputValue());
} finally { await b.close(); }

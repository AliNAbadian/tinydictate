import {chromium} from 'playwright-core';
import assert from 'node:assert/strict';
import {resolve} from 'node:path';
const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/tmp/chromium',headless:true,args:['--no-sandbox','--use-fake-ui-for-media-stream','--use-fake-device-for-media-stream']});
try {
 const c=await b.newContext();
 const field=await c.newPage();
 await field.goto('about:blank');
 await field.setContent('<button id="outside">Outside</button><input id="first" value="one: "><textarea id="second">two: </textarea><input id="password" type="password">');
 await field.evaluate(()=>{window.chrome={runtime:{onMessage:{addListener:fn=>{window.messageHandler=fn}},sendMessage:msg=>window.notifyPanel(msg)}};window.send=msg=>new Promise(resolve=>window.messageHandler(msg,{},resolve));});
 const p=await c.newPage();
 await field.exposeFunction('notifyPanel',msg=>p.evaluate(msg=>window.notifyField(msg),msg));
 await p.exposeFunction('sendToField',msg=>field.evaluate(msg=>window.send(msg),msg));
 await p.addInitScript(()=>{
  navigator.permissions.query=async()=>Object.assign(new EventTarget(),{state:'granted'});
  const listeners=new Set();
  window.notifyField=msg=>{for(const listener of listeners)listener(msg,{tab:{id:1}})};
  window.chrome={tabs:{query:async()=>[{id:1}],sendMessage:async(_id,msg)=>window.sendToField(msg),onActivated:{addListener(){},removeListener(){}},create:async()=>{}},runtime:{getURL:s=>s,onMessage:{addListener:fn=>listeners.add(fn),removeListener:fn=>listeners.delete(fn)}}};
  window.Worker=class {constructor(){window.testWorker=this}postMessage(m){if(m.type==='start')queueMicrotask(()=>this.onmessage({data:{type:'ready'}}));if(m.type==='reset')queueMicrotask(()=>{this.onmessage({data:{type:'reset-done',id:m.id}});window.resetDone=m.id});if(m.type==='stop')queueMicrotask(()=>this.onmessage({data:{type:'stopped'}}));}terminate(){}};
  window.say=text=>window.testWorker.onmessage({data:{type:'events',events:[{type:'partial',open:[{text}],tail:[]}]}});
 });
 await field.addScriptTag({path:resolve('dist/content.js')});
 await p.goto('http://127.0.0.1:5187');
 // Open the panel before focusing a field.
 await field.locator('#first').focus();
 await field.locator('#first').evaluate(e=>e.setSelectionRange(e.value.length,e.value.length));
 await p.getByRole('button',{name:'Start recording'}).click();
 await p.getByText('Listening locally…',{exact:true}).waitFor();
 await p.evaluate(()=>window.say('alpha'));
 await field.waitForFunction(()=>document.querySelector('#first').value==='one: alpha');
 await field.locator('#second').evaluate(e=>{e.setSelectionRange(e.value.length,e.value.length);e.focus()});
 await field.waitForFunction(()=>document.querySelector('#second').hasAttribute('data-tinydictate-active'),{},{timeout:2500});
 await p.waitForFunction(()=>window.resetDone===1,{},{timeout:2500});
 await p.evaluate(()=>window.say('beta'));
 await field.waitForFunction(()=>document.querySelector('#second').value.includes('beta'),{},{timeout:2500});
 assert.equal(await field.locator('#second').inputValue(),'two: beta');
 assert.equal(await field.locator('#first').inputValue(),'one: alpha');
 await field.locator('#password').focus();
 await field.waitForFunction(()=>!document.querySelector('#second').hasAttribute('data-tinydictate-active'));
 await p.evaluate(()=>window.say('do not type'));
 assert.equal(await field.locator('#password').inputValue(),'');
 assert.equal(await field.locator('#second').inputValue(),'two: beta');
 console.log('PASS open panel first; switch while recording; old text preserved; password blocked');
} finally { await b.close(); }

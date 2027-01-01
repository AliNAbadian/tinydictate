import assert from 'node:assert/strict';
import {chromium} from 'playwright-core';
const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/tmp/chromium',headless:true,args:['--no-sandbox']});
try {
 const p=await b.newPage({viewport:{width:320,height:640}});
 await p.addInitScript(()=>{
   navigator.permissions.query=async()=>Object.assign(new EventTarget(),{state:'granted'});
   window.chrome={runtime:{getURL:p=>p,onMessage:{addListener(){},removeListener(){}}},tabs:{query:async()=>[{id:1}],sendMessage:async()=>({ok:true,available:true}),onActivated:{addListener(){},removeListener(){}}}};
 });
 await p.goto('http://127.0.0.1:5187');
 await p.getByRole('heading',{name:'Voice typing',exact:true}).waitFor({timeout:3000});
 const record=p.getByRole('button',{name:'Start recording'});
 const rect=await record.boundingBox();
 assert.ok(rect.height>=44&&rect.height<=56,'Record control should be compact and accessible');
 assert.equal(await p.getByText('Speak naturally',{exact:true}).count(),0);
 assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
 await p.getByRole('contentinfo').scrollIntoViewIfNeeded();
 assert.equal(await p.getByRole('link',{name:/Coffee Bede/}).isVisible(),true);
 await p.screenshot({path:'/tmp/tinydictate-unslop-panel.png',fullPage:true});
 console.log('PASS narrow panel design: compact primary action, accurate heading, no clipping, creator links');
}finally{await b.close()}

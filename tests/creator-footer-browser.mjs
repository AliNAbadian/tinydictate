import assert from 'node:assert/strict';
import {chromium} from 'playwright-core';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/tmp/chromium',headless:true,args:['--no-sandbox']});
try {
 const page=await browser.newPage({viewport:{width:340,height:780}});
 await page.addInitScript(()=>{
   navigator.permissions.query=async()=>Object.assign(new EventTarget(),{state:'granted'});
   window.chrome={runtime:{getURL:p=>p,onMessage:{addListener(){},removeListener(){}}},tabs:{query:async()=>[{id:1}],sendMessage:async()=>({ok:true,available:true}),onActivated:{addListener(){},removeListener(){}}}};
 });
 await page.goto('http://127.0.0.1:5187');
 const footer=page.getByRole('contentinfo');
 await footer.getByText('Ali N. Abadian',{exact:true}).waitFor({timeout:3000});
 for(const [name,url] of [['LinkedIn','https://www.linkedin.com/in/alinagshriz/'],['GitHub','https://github.com/AliNAbadian'],['Coffee Bede','https://www.coffeebede.com/zprey']]){
   const link=footer.getByRole('link',{name,exact:false});
   assert.equal(await link.getAttribute('href'),url);
   assert.equal(await link.getAttribute('target'),'_blank');
   assert.match(await link.getAttribute('rel'),/noopener/);
 }
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
 await page.screenshot({path:'/tmp/tinydictate-creator-footer.png',fullPage:true});
 console.log('PASS creator footer: exact requested links, safe new tab, narrow side panel');
}finally{await browser.close()}

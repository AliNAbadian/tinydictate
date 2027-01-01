import test from 'node:test';
import assert from 'node:assert/strict';
import {activeTarget} from '../src/features/field/model/target.ts';

test('a missing content script is reinjected into the same granted tab before locking', async () => {
  let injected=false, calls=0;
  Object.defineProperty(globalThis,'chrome',{configurable:true,value:{
    tabs:{query:async()=>[{id:9,url:'https://example.com/'}],sendMessage:async(tab:number,msg:{type:string})=>{
      assert.equal(tab,9);assert.equal(msg.type,'tiny-lock');calls++;
      if(!injected)throw new Error('Could not establish connection. Receiving end does not exist.');
      return {ok:true,kind:'input'};
    }},
    scripting:{executeScript:async(details:unknown)=>{assert.deepEqual(details,{target:{tabId:9},files:['content.js']});injected=true;}}
  }});
  const result=await activeTarget();
  assert.equal(result.tabId,9);assert.equal(calls,2);assert.equal(injected,true);
});
test('a restricted tab is not injected or treated as a text field', async () => {
  let injected=false;
  Object.defineProperty(globalThis,'chrome',{configurable:true,value:{
    tabs:{query:async()=>[{id:9,url:'chrome://extensions/'}],sendMessage:async()=>{throw new Error('blocked')}},
    scripting:{executeScript:async()=>{injected=true}}
  }});
  await assert.rejects(activeTarget(),/regular website/i);
  assert.equal(injected,false);
});

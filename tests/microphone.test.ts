import test from 'node:test';
import assert from 'node:assert/strict';
import {microphonePermission,microphoneError} from '../src/features/dictation/model/microphone.ts';
test('permission preflight distinguishes prompt, denied, granted, and unknown',async()=>{
 for(const state of ['prompt','denied','granted']) {
   Object.defineProperty(globalThis,'navigator',{configurable:true,value:{permissions:{query:async (options:unknown)=>{assert.deepEqual(options,{name:'microphone'});return {state}}}}});
   assert.equal(await microphonePermission(),state);
 }
 Object.defineProperty(globalThis,'navigator',{configurable:true,value:{permissions:{query:async()=>{throw new Error('unsupported')}}}});
 assert.equal(await microphonePermission(),'unknown');
});
test('permission dismissal has actionable recovery instead of an opaque browser error',()=>{
 assert.match(microphoneError(new DOMException('Permission dismissed','NotAllowedError')),/Enable microphone/);
 assert.match(microphoneError(new DOMException('not found','NotFoundError')),/No microphone/);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import {loadModelAsset} from '../src/features/dictation/api/model-loader.ts';

test('VAD model graph is a bundled asset, not remote executable logic',async()=>{
 const original=globalThis.fetch;
 const requests:string[]=[];
 globalThis.fetch=async (input)=>{requests.push(String(input));return new Response('missing',{status:404})};
 try {
  await assert.rejects(loadModelAsset('silero_vad.onnx.gz',()=>{}),/packaged/i);
  assert.deepEqual(requests,['/asr/silero_vad.onnx.gz']);
 } finally {globalThis.fetch=original;}
});

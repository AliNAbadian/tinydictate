import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const source=readFileSync(new URL('../public/audio/pcm-worklet.js',import.meta.url),'utf8');

test('worklet batches variable render quantum sizes and drops buffered prior-field audio',()=>{
 const messages:{epoch:number;samples:Float32Array}[]=[];
 let Processor:any;
 class MockAudioWorkletProcessor {
   port={onmessage:(_event:unknown)=>{},postMessage:(value:{epoch:number;samples:Float32Array},transfer:ArrayBuffer[])=>{
     assert.equal(transfer[0],value.samples.buffer);
     messages.push(value);
   }};
 }
 runInNewContext(source,{AudioWorkletProcessor:MockAudioWorkletProcessor,registerProcessor:(name:string,impl:unknown)=>{assert.equal(name,'tinydictate-pcm');Processor=impl},sampleRate:1000,Float32Array});
 const processor=new Processor({processorOptions:{epoch:1,enabled:true}});
 processor.process([[new Float32Array(40).fill(1)]]);
 processor.port.onmessage({data:{type:'capture',epoch:2,enabled:false}});
 processor.process([[new Float32Array(150).fill(2)]]);
 assert.equal(messages.length,0);
 processor.port.onmessage({data:{type:'capture',epoch:2,enabled:true}});
 processor.process([[new Float32Array(37).fill(3)]]);
 processor.process([[new Float32Array(63).fill(3)]]);
 assert.equal(messages.length,1);
 assert.equal(messages[0].epoch,2);
 assert.equal(messages[0].samples.length,100);
 assert.ok(messages[0].samples.every(value=>value===3));
});

import assert from 'node:assert/strict'
import {connect} from './bridge.js'
const messages=[]
globalThis.Worker=class {
 postMessage(m){
   messages.push(m)
   if(m.type==='init')this.onmessage({data:{verses:[]}})
   if(m.type==='end')this.onmessage({data:{done:true}})
 }
}
const model=await connect('',()=>{},()=>{},()=>assert.fail())
const session=model.start(false)
await session.pushAudio(new Float32Array(3180),16000)
await session.pushAudio(new Float32Array(80),16000)
await session.end()
assert.deepEqual(messages.map(m=>m.type),['init','start','audio','audio','end'])
assert.deepEqual(messages.filter(m=>m.samples).map(m=>m.samples.length),[3200,60])

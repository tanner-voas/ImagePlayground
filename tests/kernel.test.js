import test from 'node:test'
import assert from 'node:assert/strict'
import {convolve,presets,checkKernel} from '../src/kernel.js'
import {connectCloud} from '../src/cloud.js'
test('all presets valid, identity preserves bytes',()=>{
 Object.values(presets).forEach(checkKernel)
 const d=Uint8ClampedArray.of(15,20,25,30)
 convolve(d,1,1,presets.Identity)
 assert.deepEqual([...d],[15,20,25,30])
 assert.throws(()=>checkKernel({...presets.Identity,divisor:0}))
})
test('rectangular kernel clamps borders and preserves alpha',()=>{
 const d=Uint8ClampedArray.of(5,6,7,8,9,10,11,12)
 convolve(d,2,1,{width:2,height:1,values:[1,0],bias:0,divisor:1})
 assert.deepEqual([...d],[5,6,7,8,5,6,7,12])
})
test('Drive profile guard is initialized on first push',async()=>{
 const c=await connectCloud({id:'p'},{sync:{createSyncScheduler:()=>({now:()=>42})},profiles:{status:async()=>({connected:true}),remoteProfiles:async()=>[{id:'p'}]},binary:{}},()=>{})
 assert.equal(await c.push(),42)
})

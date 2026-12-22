import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createCodec} from '../src/codec.js';
import {createProject,add,parameters,step,plan} from '../src/project.js';
const checksum=async value=>createHash('sha256').update(value).digest('hex');
const describeBinaryAsset=async blob=>({hash:await checksum(Buffer.from(await blob.arrayBuffer())),size:blob.size,type:blob.type});
const codec=createCodec({checksum,describeBinaryAsset});
test('mixed snapshots deduplicate exact bytes and preserve independent histories',async()=>{
 const p=createProject('project','Original','source');add(p,'layer','brightness',{amount:1});parameters(p,'layer',{amount:2});p.results.push({id:'result',name:'Result.png'});
 const blob=new Blob(['png'],{type:'image/png'}),b=await codec.splitBackup({projects:[p],blobs:new Map([['source',blob],['result',blob]])});
 assert.equal(Object.keys(b.assets).length,1);assert.equal(Object.keys(b.sections).length,2);
 const r={format:1,sections:b.sections,meta:b.meta,assets:b.assets};
 const entries=Object.fromEntries(Object.entries(b.sections).map(([k,h])=>[k,JSON.parse(b.payloads[h])]));
 const restored=codec.reconstructBackup(r,entries);
 assert.deepEqual(restored.projects,[p]);assert.equal(restored.files.get('source').hash,restored.files.get('result').hash);
 step(restored.projects[0],'layer','undo');assert.equal(plan(restored.projects[0])[0].params.amount,1);
 assert.throws(()=>codec.reconstructBackup({...r,assets:{}},entries),/Missing image descriptor/);
});
test('missing local image fails before a cloud commit',async()=>{await assert.rejects(codec.splitBackup({projects:[createProject('p','P','s')],blobs:new Map()}),/Missing local image/);});

import {initial} from '../src/lab.js'
test('reference photos remain available across backup and undo',async()=>{
 const p=createProject('art','Hybrid','original')
 p.inputs=['old','new']
 add(p,'l','hybrid',{...initial('hybrid'),inputs:['old']})
 parameters(p,'l',{...initial('hybrid'),inputs:['new']})
 const blobs=new Map(['original','old','new'].map(id=>[id,new Blob([id],{type:'image/png'})]))
 const b=await codec.splitBackup({projects:[p],blobs})
 const entries=Object.fromEntries(Object.entries(b.sections).map(([k,h])=>[k,JSON.parse(b.payloads[h])]))
 const restored=codec.reconstructBackup({format:1,sections:b.sections,meta:b.meta,assets:b.assets},entries)
 assert.equal(restored.files.size,3)
 step(restored.projects[0],'l','undo')
 assert.deepEqual(restored.projects[0].layers.l.params.inputs,['old'])
})

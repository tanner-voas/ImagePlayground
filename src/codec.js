// One manifest section per project, plus a catalog. Binary bytes are separate.
import {toys,validate} from './toys.js';
const ID=/^[A-Za-z0-9_-]{1,80}$/;
const HASH=/^[a-f0-9]{64}$/;
export const APP_ID='imageplayground';
function checkProject(p){
 if(!p||p.schemaVersion!==1||!ID.test(p.id)||!ID.test(p.source)||typeof p.name!=='string'||!Array.isArray(p.order)||!p.layers||!Array.isArray(p.results)||!p.global)throw Error('Invalid project');
 if(new Set(p.order).size!==p.order.length||p.order.some(id=>!Object.hasOwn(p.layers,id)))throw Error('Invalid layer order');
 for(const [id,l] of Object.entries(p.layers)){if(!ID.test(id)||l.id!==id||!Object.hasOwn(toys,l.toy)||l.version!==1||typeof l.enabled!=='boolean'||typeof l.name!=='string')throw Error('Invalid layer');validate(l.toy,l.params);checkHistory(l.history,x=>validate(l.toy,x));}
 checkHistory(p.global,s=>{if(!s||!Array.isArray(s.order)||!s.flags||s.order.some(id=>!Object.hasOwn(p.layers,id))||Object.keys(s.flags).some(id=>!Object.hasOwn(p.layers,id)))throw Error('Invalid structural history');});
 if(p.results.some(r=>!ID.test(r.id)||typeof r.name!=='string'))throw Error('Invalid result');
 if(p.inputs!==undefined&&(!Array.isArray(p.inputs)||p.inputs.some(x=>typeof x!=='string'||!ID.test(x))))throw Error('Invalid reference list');
 for(const l of Object.values(p.layers))for(const q of [l.params,...[...l.history.undo,...l.history.redo].flatMap(e=>[e.before,e.after])])if(q.inputs?.some(id=>!p.inputs?.includes(id)))throw Error('Missing reference');
 return p;
}
function checkHistory(h,validateState){if(!h||!Array.isArray(h.undo)||!Array.isArray(h.redo)||h.undo.length>100||h.redo.length>100)throw Error('Invalid history');for(const e of [...h.undo,...h.redo]){validateState(e.before);validateState(e.after);}}
const required=p=>[p.source,...(p.inputs||[]),...p.results.map(r=>r.id)];
export function createCodec({checksum,describeBinaryAsset}){
 return {appId:APP_ID,validateRevision(r){
  if(r?.format!==1||r.meta?.schema!==1||r.meta?.appId!==APP_ID||!r.sections||!r.assets||!Object.hasOwn(r.sections,'catalog'))throw Error('Unsupported ImagePlayground backup');
  for(const h of Object.values(r.sections))if(!HASH.test(h))throw Error('Invalid section hash');
 },async splitBackup(backup){
  const sections={},payloads={},assets={},byHash=new Map(),catalog={projects:[],files:{}};
  async function section(key,value){const content=JSON.stringify(value),hash=await checksum(content);sections[key]=hash;payloads[hash]=content;}
  for(const p of backup.projects){checkProject(p);catalog.projects.push(p.id);await section('p_'+p.id,p);for(const id of required(p)){if(Object.hasOwn(catalog.files,id))continue;const blob=backup.blobs.get(id);if(!blob)throw Error('Missing local image: '+id);const a=await describeBinaryAsset(blob);if(a.size>20*1024*1024)throw Error('Image exceeds Drive 20 MiB limit');catalog.files[id]=a.hash;assets[a.hash]=a;byHash.set(a.hash,blob);}}
  await section('catalog',catalog);return {sections,payloads,assets,meta:{schema:1,appId:APP_ID},readAsset:h=>byHash.get(h),stats:{hashed:Object.keys(sections).length,reusedHashes:0,serialized:Object.keys(sections).length,identityReused:0}};
 },reconstructBackup(revision,entries){
  this.validateRevision(revision);const c=entries.catalog;if(!c||!Array.isArray(c.projects)||!c.files||new Set(c.projects).size!==c.projects.length)throw Error('Invalid catalog');
  const projects=c.projects.map(id=>{if(!ID.test(id))throw Error('Invalid project ID');const p=checkProject(entries['p_'+id]);if(p.id!==id)throw Error('Project identity mismatch');return p;});
  const files=new Map();for(const p of projects)for(const id of required(p)){const h=c.files[id],a=revision.assets[h];if(!HASH.test(h)||!a||a.hash!==h)throw Error('Missing image descriptor');files.set(id,a);}
  return {projects,files};
 }};
}

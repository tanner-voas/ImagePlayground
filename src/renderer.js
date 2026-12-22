import {render} from './render.js';
let worker,sequence=0;const pending=new Map();
function reset(error){worker?.terminate();worker=null;for(const {reject} of pending.values())reject(error);pending.clear();}
export async function renderImage(blob,project,target,max=1024,type='image/png'){
 if(typeof Worker==='undefined'||typeof OffscreenCanvas==='undefined'){const c=await render(blob,project,target,max);return c.convertToBlob?c.convertToBlob({type,quality:.92}):new Promise((resolve,reject)=>c.toBlob(b=>b?resolve(b):reject(Error('Encoding failed')),type,.92));}
 if(!worker){worker=new Worker(new URL('./render-worker.js',import.meta.url),{type:'module'});worker.onmessage=({data})=>{const p=pending.get(data.id);if(!p)return;pending.delete(data.id);data.error?p.reject(Error(data.error)):p.resolve(data.result);};worker.onerror=e=>reset(Error(e.message||'Render worker failed'));}
 return new Promise((resolve,reject)=>{const id=++sequence;pending.set(id,{resolve,reject});worker.postMessage({id,blob,project,target,max,type});});
}
export function cancelRendering(){reset(Error('Render superseded'));}

let profile='standalone';
export function useProfile(id){if(!/^[A-Za-z0-9_-]{1,80}$/.test(id))throw Error('Invalid profile');profile=id;}
const open=()=>new Promise((resolve,reject)=>{const r=indexedDB.open('imageplayground-'+profile,1);r.onupgradeneeded=()=>{r.result.createObjectStore('projects',{keyPath:'id'});r.result.createObjectStore('assets');r.result.createObjectStore('meta');};r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});
async function transaction(stores,mode,fn){const db=await open();try{return await new Promise((resolve,reject)=>{const tx=db.transaction(stores,mode);let result;try{result=fn(tx);}catch(e){tx.abort();reject(e);return;}tx.oncomplete=()=>resolve(typeof result==='function'?result():result?.result);tx.onabort=tx.onerror=()=>reject(tx.error||Error('Storage transaction failed'));});}finally{db.close();}}
function bump(tx){const s=tx.objectStore('meta'),r=s.get('revision');r.onsuccess=()=>s.put((r.result||0)+1,'revision');}
export const list=()=>transaction(['projects'],'readonly',tx=>tx.objectStore('projects').getAll());
export const asset=id=>transaction(['assets'],'readonly',tx=>tx.objectStore('assets').get(id));
export const save=(p,assets=[])=>transaction(['projects','meta','assets'],'readwrite',tx=>{bump(tx);for(const [id,data] of assets)tx.objectStore('assets').put(data,id);return tx.objectStore('projects').put(structuredClone(p));});
export const importProject=(p,blob)=>transaction(['projects','assets','meta'],'readwrite',tx=>{bump(tx);tx.objectStore('assets').put(blob,p.source);return tx.objectStore('projects').add(p);});
export const saveResult=(p,id,blob)=>transaction(['projects','assets','meta'],'readwrite',tx=>{bump(tx);tx.objectStore('assets').put(blob,id);return tx.objectStore('projects').put(structuredClone(p));});
export const snapshot=()=>transaction(['projects','assets','meta'],'readonly',tx=>{const p=tx.objectStore('projects').getAll(),a=tx.objectStore('assets').getAll(),k=tx.objectStore('assets').getAllKeys(),r=tx.objectStore('meta').get('revision');return ()=>({revision:r.result||0,projects:p.result,blobs:new Map(k.result.map((id,i)=>[id,a.result[i]]))});});
export const restore=(data,expected)=>transaction(['projects','assets','meta'],'readwrite',tx=>{const m=tx.objectStore('meta'),r=m.get('revision');r.onsuccess=()=>{if((r.result||0)!==expected){tx.abort();return;}const p=tx.objectStore('projects'),a=tx.objectStore('assets');p.clear();a.clear();for(const x of data.projects)p.put(x);for(const [id,blob] of data.blobs)a.put(blob,id);m.put(expected+1,'revision');};});

// Source and result IDs are unique to an imported project. Deletions are
// atomic and remain recoverable from retained cloud revisions.
export const deleteProject=p=>transaction(['projects','assets','meta'],'readwrite',tx=>{bump(tx);const a=tx.objectStore('assets');a.delete(p.source);for(const id of p.inputs||[])a.delete(id);for(const r of p.results)a.delete(r.id);return tx.objectStore('projects').delete(p.id);});
export const deleteResult=(p,id)=>transaction(['projects','assets','meta'],'readwrite',tx=>{bump(tx);tx.objectStore('assets').delete(id);return tx.objectStore('projects').put(structuredClone(p));});

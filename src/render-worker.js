import {render} from './render.js';
self.onmessage=async ({data:{id,blob,project,target,max,type}})=>{try{const canvas=await render(blob,project,target,max);const result=await canvas.convertToBlob({type:type||'image/png',quality:.92});self.postMessage({id,result});}catch(e){self.postMessage({id,error:e.message});}};

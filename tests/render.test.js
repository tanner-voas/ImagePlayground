import test from 'node:test';
import assert from 'node:assert/strict';
import {previewScale} from '../src/render.js';
test('resizing a tiny input to a large output still bounds intermediate preview resolution',()=>{
 assert.equal(previewScale(80,60,[{toy:'resize',params:{width:4096,height:2048}}],1024),.25);
 assert.equal(previewScale(80,60,[],1024),1);
 assert.equal(previewScale(80,60,[{toy:'resize',params:{width:4096,height:2048}}],Infinity),1);
});

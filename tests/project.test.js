import {modes} from '../src/lab.js';
import test from 'node:test';import assert from 'node:assert/strict';import {createProject,add,parameters,structural,step,plan} from '../src/project.js';import {defaults,validate,toys} from '../src/toys.js';
test('independent histories and downstream definitions',()=>{const p=createProject('p','test',{});add(p,'a','saturation',{amount:1});add(p,'b','brightness',{amount:1});parameters(p,'a',{amount:2});structural(p,()=>p.order.reverse());step(p,'a','undo');assert.deepEqual(p.order,['b','a']);assert.equal(p.layers.a.params.amount,1);step(p,null,'undo');assert.deepEqual(p.order,['a','b']);step(p,'a','redo');assert.equal(plan(p)[0].params.amount,2);});
test('deleted layer retains history',()=>{const p=createProject('p','test',{});add(p,'a','saturation',{amount:1});parameters(p,'a',{amount:2});structural(p,()=>p.order=[]);step(p,null,'undo');step(p,'a','undo');assert.equal(p.layers.a.params.amount,1);});
test('all default parameters validate',()=>{for(const id of Object.keys(toys)){const q=defaults(id);if(modes[id]?.[4]){assert.throws(()=>validate(id,q),/reference photos/);q.inputs=['photo'];}validate(id,q);}assert.throws(()=>validate('crop',{x:.5,y:0,width:1,height:1}));});
test('editing layer two preserves all later layers and both independent histories',()=>{
 const p=createProject('p','test','source');for(let i=0;i<5;i++)add(p,'l'+i,'brightness',{amount:1});
 parameters(p,'l1',{amount:1.5});assert.equal(plan(p).length,5);assert.equal(plan(p,'l1').length,2);
 assert.equal(plan(p,'source').length,0);step(p,null,'undo');assert.equal(plan(p).length,4);assert.equal(p.layers.l1.params.amount,1.5);
 step(p,'l1','undo');assert.equal(p.layers.l1.params.amount,1);step(p,null,'redo');assert.equal(plan(p).length,5);
});

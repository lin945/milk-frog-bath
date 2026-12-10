import assert from 'node:assert/strict';
import {test} from 'node:test';
import {washMarks,percentClean,insideBath} from '../src/wash.js';
test('spray removes only a reachable mark',()=>{
 const m=[{left:1,reach:.22},{left:1,reach:.22},{left:1,reach:.22}];
 for(let i=0;i<50;i++)washMarks(m,.02,true,[0,.23,Infinity]);
 assert.deepEqual(m.map(x=>x.left),[0,1,1]);assert.equal(percentClean(m),33);
});
test('no spray, invalid frame length, and misses do not award progress',()=>{
 const m=[{left:1,reach:.22}];
 washMarks(m,1,false,[0]);washMarks(m,NaN,true,[0]);washMarks(m,1,true,[NaN]);
 assert.equal(m[0].left,1);assert.equal(percentClean(m),0);
});
test('all marks yield exactly 100 percent and cannot overclean',()=>{
 const m=[{left:.01,reach:.22},{left:0,reach:.22}];
 assert.equal(washMarks(m,.05,true,[0,0]),1);assert.equal(percentClean(m),100);
 assert.equal(washMarks(m,.05,true,[0,0]),0);
});
test('movement keeps camera in front and out of the basin',()=>{
 for(const [x,z] of [[0,0],[5,-5],[-3,2],[.3,25],[-18,-.1]]){
  const p=insideBath(x,z),r=Math.hypot(...p);
  assert.ok(r>=1.7299&&r<=4.4501&&p[1]>0);
 }
});

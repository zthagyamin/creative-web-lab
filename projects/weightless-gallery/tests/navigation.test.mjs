import {test} from 'node:test';
import assert from 'node:assert/strict';
import {PerspectiveCamera,Vector3} from 'three';
import {followPose,exploreTarget} from '../src/navigation.mjs';
import {WORKS,moveObserver,nearestWork} from '../src/data.mjs';
test('a direct arrival frames the full sculpture vertically, not only the observer',()=>{
 for(const w of WORKS){const p={x:w.pos[0]+1,z:w.pos[2]+8.7},camera=new PerspectiveCamera(45,1440/900,.1,220);camera.position.copy(followPose(p,.18,.42));camera.lookAt(exploreTarget(p,.18));camera.updateMatrixWorld();for(const y of [1.3,8.3]){const projected=new Vector3(w.pos[0],y,w.pos[2]).project(camera);assert(projected.y>-.85&&projected.y<.85,`${w.id} sculpture height ${y} projected at ${projected.y}`);} }
});
test('arrival belongs to the same actionable work',()=>{for(const w of WORKS){const n=nearestWork(w.pos[0]+1,w.pos[2]+8.7);assert.equal(n.work.id,w.id);assert(n.distance<12);}});
test('observer moves in viewing direction and cannot pass through the central sculpture',()=>{
 const w=WORKS[0],p={x:w.pos[0],z:w.pos[2]+9},v={x:0,z:0};for(let i=0;i<600;i++)moveObserver(p,v,new Set(['KeyW']),0,1/60);assert(Math.hypot(p.x-w.pos[0],p.z-w.pos[2])>=4.89);
 const q={x:28,z:10},u={x:0,z:0};for(let i=0;i<90;i++)moveObserver(q,u,new Set(['KeyW']),Math.PI/2,1/60);assert(q.x<23);assert(Math.abs(q.z-10)<.01);
});
test('releasing movement settles without a full metre of unwanted sliding',()=>{
 for(const hz of [30,60,144]){const p={x:28,z:10},v={x:0,z:0};for(let i=0;i<hz*1.5;i++)moveObserver(p,v,new Set(['KeyW']),0,1/hz);const releasedZ=p.z;for(let i=0;i<hz;i++)moveObserver(p,v,new Set(),0,1/hz);assert(releasedZ-p.z<.8,'release travel at '+hz+'Hz: '+(releasedZ-p.z));assert(Math.hypot(v.x,v.z)<.01);}
});

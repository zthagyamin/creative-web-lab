import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Group,Mesh,BufferGeometry,Float32BufferAttribute,MeshBasicMaterial,Vector3} from 'three';
import {findSurfaceAnchor,readSurfaceAnchor} from '../src/surface-anchor.mjs';
function fixture(){const group=new Group();group.position.set(10,5,-3);const geometry=new BufferGeometry();geometry.setAttribute('position',new Float32BufferAttribute([0,0,0,1,0,0,0,1,0],3));const object=new Mesh(geometry,new MeshBasicMaterial());object.position.y=2;object.rotation.z=Math.PI/2;object.scale.set(2,.5,1);group.add(object);return {group,object};}
test('part marker binds to a transformed surface instead of an arbitrary world offset',()=>{
 const {group}=fixture();const anchor=findSurfaceAnchor(group,new Vector3(0,3.9,0));assert(anchor);assert.equal(anchor.index,1);const point=readSurfaceAnchor(anchor);assert(point.distanceTo(new Vector3(10,9,-3))<1e-6);
});
test('part marker follows later geometry deformation and parent movement',()=>{
 const {group,object}=fixture();const anchor=findSurfaceAnchor(group,new Vector3(0,3.9,0));object.geometry.attributes.position.setY(anchor.index,2);group.position.x+=3;const point=readSurfaceAnchor(anchor);assert(point.distanceTo(new Vector3(12,9,-3))<1e-6);
});
test('missing display geometry has no fabricated surface anchor',()=>{assert.equal(findSurfaceAnchor(new Group(),new Vector3()),null);assert.equal(readSurfaceAnchor(null),null);});

import {Vector3} from 'three';

// Bind to a real vertex once; reading the current attribute keeps deforming art attached.
export function findSurfaceAnchor(group,localTarget){
 group.updateWorldMatrix(true,true);
 const target=group.localToWorld(localTarget.clone()),point=new Vector3();
 let best=null,distance=Infinity;
 group.traverse(object=>{
  if(!object.isMesh||object.isInstancedMesh)return;
  const positions=object.geometry?.attributes.position;if(!positions)return;
  for(let index=0;index<positions.count;index++){
   point.fromBufferAttribute(positions,index).applyMatrix4(object.matrixWorld);
   const d=point.distanceToSquared(target);if(Number.isFinite(d)&&d<distance){distance=d;best={object,index};}
  }
 });
 return best;
}
export function readSurfaceAnchor(anchor,target=new Vector3()){
 if(!anchor)return null;
 anchor.object.updateWorldMatrix(true,false);
 return target.fromBufferAttribute(anchor.object.geometry.attributes.position,anchor.index).applyMatrix4(anchor.object.matrixWorld);
}

import * as T from 'three';
/** Local mesh bounds preserve cutaways; a whole-room AABB invents a front roof. */
export function visibleGeometryCorners(scene:T.Object3D){const points:T.Vector3[]=[];scene.updateMatrixWorld(true);scene.traverseVisible(node=>{if(!(node instanceof T.Mesh))return;const g=node.geometry;if(!g.boundingBox)g.computeBoundingBox();const b=g.boundingBox;if(!b)return;for(const x of [b.min.x,b.max.x])for(const y of [b.min.y,b.max.y])for(const z of [b.min.z,b.max.z])points.push(new T.Vector3(x,y,z).applyMatrix4(node.matrixWorld))});return points}
export function fitRoomCamera(camera:T.PerspectiveCamera,controls:{target:T.Vector3;update:()=>unknown},width:number,height:number,angle:number,scene:T.Object3D){
 const points=visibleGeometryCorners(scene);if(!points.length)return;camera.aspect=width/height;camera.clearViewOffset();camera.updateProjectionMatrix();const focus=new T.Vector3(0,1.3,0),projected=()=>points.map(p=>p.clone().project(camera));
 const position=(r:number)=>{camera.position.set(focus.x+Math.sin(angle)*r,focus.y+r*.66,focus.z+Math.cos(angle)*r);camera.lookAt(focus);camera.updateMatrixWorld()};
 let distance=14;
 for(let pass=0;pass<4;pass++){
  let low=5,high=28;for(let i=0;i<24;i++){const r=(low+high)*.5;position(r);const p=projected(),xs=p.map(v=>v.x),ys=p.map(v=>v.y);if(Math.max(...xs)-Math.min(...xs)>1.92||Math.max(...ys)-Math.min(...ys)>1.92)low=r;else high=r}distance=high;position(distance);
  const p=projected(),xs=p.map(v=>v.x),ys=p.map(v=>v.y),cx=(Math.max(...xs)+Math.min(...xs))*.5,cy=(Math.max(...ys)+Math.min(...ys))*.5;const center=new T.Vector3(cx,cy,focus.clone().project(camera).z).unproject(camera);focus.copy(center);
 }
 position(distance);controls.target.copy(focus);controls.update();camera.updateMatrixWorld();const final=projected();camera.userData.framing={pointCount:points.length,minX:Math.min(...final.map(p=>p.x)),maxX:Math.max(...final.map(p=>p.x)),minY:Math.min(...final.map(p=>p.y)),maxY:Math.max(...final.map(p=>p.y))};
}

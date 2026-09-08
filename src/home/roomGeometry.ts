import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import type {RoomObject} from './fengShui';
export const ROOM={width:6.8,depth:6.2,height:2.9};
export function objectTransform(o:RoomObject){return {x:(o.x/100-.5)*ROOM.width,z:(o.y/100-.5)*ROOM.depth,width:Math.max(.2,o.w/100*ROOM.width),depth:Math.max(.12,o.d/100*ROOM.depth),angle:-o.rotation*Math.PI/180}}
export type RoomMaterials=ReturnType<typeof makeMaterials>;
export function makeMaterials(textures:Partial<Record<'wood'|'linen'|'plaster'|'bedding',T.Texture>>={}){
 const mat=(color:string,roughness=.8,map?:T.Texture)=>{const material=new T.MeshStandardMaterial({color,roughness,map:map||null,bumpMap:map||null,bumpScale:map?.name==='bedding'?.0008:map?.name==='linen'?.0015:.003});if(map?.name==='wood'){material.onBeforeCompile=shader=>{shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\n diffuseColor.rgb = mix(vec3(dot(diffuseColor.rgb, vec3(0.2126,0.7152,0.0722))), diffuseColor.rgb, 0.48);')};material.customProgramCacheKey=()=> 'desaturated-wood-v2'}return material};
 return {bedding:mat('#f0ede5',.95,textures.bedding),wood:mat('#b3afa5',.6,textures.wood),darkWood:mat('#716a60',.68,textures.wood),floor:mat('#b7b3a5',.64,textures.wood),linen:mat('#ece6d9',.96,textures.linen),sheet:mat('#faf6ee',.9,textures.linen),throw:mat('#9b8e7d',1,textures.linen),rug:mat('#b5ac99',1,textures.linen),plaster:mat('#bdbbb3',.98,textures.plaster),dark:mat('#353a31'),brass:new T.MeshStandardMaterial({color:'#bc9960',metalness:.65,roughness:.33}),mirror:new T.MeshStandardMaterial({color:'#b9c6bc',metalness:.92,roughness:.12}),glass:new T.MeshPhysicalMaterial({color:'#cfdbd1',transparent:true,opacity:.2,roughness:.09,metalness:.1}),leaf:mat('#51684a',.85),leaf2:mat('#788469',.9),ceramic:mat('#b5b6a5',.7),curtain:new T.MeshStandardMaterial({color:'#e3ded1',roughness:1,map:textures.linen||null,side:T.DoubleSide}),light:new T.MeshStandardMaterial({color:'#ffebbb',emissive:'#ffd49a',emissiveIntensity:2.2}),outdoor:new T.MeshBasicMaterial({color:'#b1bcb1',toneMapped:false})};
}
function mesh(g:T.BufferGeometry,m:T.Material,x=0,y=0,z=0){const v=new T.Mesh(g,m);v.position.set(x,y,z);v.castShadow=true;v.receiveShadow=true;return v}
function box(g:T.Group,w:number,h:number,d:number,x:number,y:number,z:number,m:T.Material,r=.015){const v=mesh(new RoundedBoxGeometry(w,h,d,2,Math.min(r,w/3,h/3,d/3)),m,x,y,z);g.add(v);return v}
function rod(g:T.Group,a:T.Vector3,b:T.Vector3,r:number,m:T.Material){const delta=b.clone().sub(a),v=mesh(new T.CylinderGeometry(r,r,delta.length(),8),m);v.position.copy(a).add(b).multiplyScalar(.5);v.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),delta.normalize());g.add(v);return v}
/** Continuous deformed fabric; dimensions derive from the same RoomObject as the bed. */
export function clothGeometry(w:number,d:number,y:number,drop=.32,phase=0){
 const g=new T.PlaneGeometry(w,d,70,70);g.rotateX(-Math.PI/2);const p=g.attributes.position;
 for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i),u=x/(w/2),v=z/(d/2);const edge=Math.pow(Math.max(0,(Math.abs(u)-.73)/.27),1.25),foot=Math.pow(Math.max(0,(v-.79)/.21),1.2);const folds=.003*Math.sin(x*13+z*4+phase)+.004*Math.sin(z*9-x*5)+.006*Math.sin(x*4-z*3);p.setXYZ(i,x*(1-edge*.075),y+folds-drop*Math.max(edge,foot),z-foot*.05)}
 g.computeVertexNormals();return g;
}
function pillow(g:T.Group,w:number,d:number,x:number,y:number,z:number,m:T.Material,angle=0){const geo=new T.SphereGeometry(1,40,24);const p=geo.attributes.position;for(let i=0;i<p.count;i++){const a=p.getX(i),b=p.getY(i),c=p.getZ(i);const pinch=1-.14*Math.pow(Math.abs(a),4);p.setXYZ(i,Math.sign(a)*Math.pow(Math.abs(a),.43)*w*.5,b*.18*pinch+.001*Math.sin(a*23+c*16),Math.sign(c)*Math.pow(Math.abs(c),.4)*d*.5)}geo.computeVertexNormals();const v=mesh(geo,m,x,y,z);v.rotation.set(-.13,angle,0);g.add(v)}
function bed(g:T.Group,w:number,d:number,m:RoomMaterials){
 box(g,w+.75,.022,d+.68,0,.028,.18,m.rug,.006);
 for(const x of [-w*.39,w*.39])for(const z of [-d*.38,d*.38])box(g,.11,.24,.11,x,.14,z,m.darkWood);
 box(g,w+.04,.27,d+.08,0,.34,0,m.darkWood,.05);box(g,w,.24,d,0,.555,0,m.sheet,.095);
 box(g,w+.11,1.05,.14,0,.68,-d*.5,m.throw,.045);
 
 const duvet=mesh(clothGeometry(w+.32,d*.85,.78,.28),m.bedding,0,0,d*.13);g.add(duvet);
 const fold=mesh(clothGeometry(w+.31,.36,.8,.26,2),m.sheet,0,0,-d*.235);g.add(fold);
 const throwMesh=mesh(clothGeometry(w+.38,d*.32,.84,.39,7),m.throw,0,0,d*.32);throwMesh.rotation.y=.025;g.add(throwMesh);
 for(const x of [-w*.25,w*.25]){pillow(g,w*.45,.6,x,.8,-d*.33,m.bedding,x<0?-.055:.06);pillow(g,w*.39,.52,x,.84,-d*.18,m.bedding,x<0?.035:-.04)}
 // Small bedside furnishings are attached illustrative accessories, never detected objects.
 for(const x of [-w*.5-.36,w*.5+.36]){box(g,.55,.42,.5,x,.36,-d*.32,m.wood,.025);box(g,.59,.055,.55,x,.6,-d*.32,m.darkWood);box(g,.28,.015,.13,x,.63,-d*.29,m.linen);for(const sx of [-.2,.2])for(const sz of [-.18,.18])box(g,.035,.16,.035,x+sx,.09,-d*.32+sz,m.darkWood)}
 const x=-w*.5-.36,z=-d*.32;rod(g,new T.Vector3(x,2.65,z),new T.Vector3(x,1.75,z),.009,m.dark);const bulb=mesh(new T.SphereGeometry(.1,24,16),m.light,x,1.63,z);g.add(bulb);const shade=mesh(new T.ConeGeometry(.23,.17,32,1,true),m.brass,x,1.75,z);g.add(shade);const glow=new T.PointLight('#ffd5a2',4,2.4,2);glow.position.set(x,1.5,z);g.add(glow);
}
function curtain(g:T.Group,x:number,z:number,height:number,width:number,m:T.Material){const geo=new T.PlaneGeometry(width,height,48,48),p=geo.attributes.position;for(let i=0;i<p.count;i++){const u=p.getX(i),v=p.getY(i);p.setZ(i,.045*Math.sin(u/width*Math.PI*9)+.005*Math.sin(v*3+u*3));p.setX(i,u*(1+.045*(1-v/height)))}geo.computeVertexNormals();g.add(mesh(geo,m,x,height*.5+.08,z))}
function windowObject(g:T.Group,w:number,m:RoomMaterials){const h=2.15,bottom=.48;box(g,w+.12,h+.12,.1,0,bottom+h*.5,0,m.linen);box(g,w-.04,h-.06,.13,0,bottom+h*.5,-.015,m.outdoor);box(g,w-.1,h-.1,.02,0,bottom+h*.5,.095,m.glass);for(const x of [-w*.5,0,w*.5])box(g,.038,h,.035,x,bottom+h*.5,.12,m.darkWood);box(g,w,.03,.035,0,bottom+h*.48,.13,m.darkWood);box(g,w+.24,.04,.28,0,bottom-.035,.07,m.plaster);rod(g,new T.Vector3(-w*.65,2.82,.2),new T.Vector3(w*.65,2.82,.2),.012,m.darkWood);curtain(g,-w*.5,.2,2.7,w*.33,m.curtain);curtain(g,w*.5,.2,2.7,w*.33,m.curtain)}
function plant(g:T.Group,m:RoomMaterials){const pot=mesh(new T.CylinderGeometry(.24,.18,.49,32),m.ceramic,0,.26,0);g.add(pot);g.add(mesh(new T.CylinderGeometry(.215,.215,.015,32),m.darkWood,0,.507,0));for(let i=0;i<27;i++){const angle=i*2.399,height=.7+(i%8)*.105,dist=.17+(i%4)*.07,end=new T.Vector3(Math.cos(angle)*dist,height,Math.sin(angle)*dist);rod(g,new T.Vector3(0,.49,0),end,.007,m.leaf);const l=mesh(new T.SphereGeometry(1,12,8),i%2?m.leaf:m.leaf2);l.scale.set(.085,.19,.018);l.position.copy(end);l.rotation.set(.5*Math.sin(i),angle,.6*Math.cos(i));g.add(l)}}
export function createFurniture(o:RoomObject,m:RoomMaterials){
 const g=new T.Group(),t=objectTransform(o);g.name=o.name;g.userData.objectId=o.id;g.position.set(t.x,0,t.z);g.rotation.y=t.angle;const w=t.width,d=t.depth;
 switch(o.kind){case 'bed':bed(g,w,d,m);break;
 case 'window':windowObject(g,w,m);g.traverse(v=>{if(v instanceof T.Mesh&&[m.linen,m.outdoor,m.leaf,m.leaf2,m.glass].includes(v.material as T.MeshStandardMaterial))v.castShadow=false});break;
 case 'door':{const leaf=new T.Group();leaf.name='门扇';leaf.position.x=-w*.5;leaf.rotation.y=o.id==='example-door'?65*Math.PI/180:0;box(leaf,w-.06,2.22,.075,w*.5,1.12,0,m.darkWood);box(leaf,w-.19,1.95,.022,w*.5,1.12,.049,m.wood);box(leaf,.13,.025,.035,w*.84,1.03,.09,m.brass);g.add(leaf);for(const x of [-w*.5,w*.5])box(g,.07,2.36,.16,x,1.18,0,m.linen);box(g,w+.13,.075,.16,0,2.35,0,m.linen);break}
 case 'plant':plant(g,m);break;
 case 'cabinet':{box(g,w,.87,d,0,.49,0,m.wood,.02);box(g,w+.035,.045,d+.035,0,.95,0,m.darkWood);for(let i=0;i<3;i++){box(g,w-.045,.025,d+.009,0,.26+i*.23,0,m.darkWood);box(g,.17,.018,.035,0,.38+i*.23,d*.5+.015,m.brass)}for(const x of [-w*.37,w*.37])for(const z of [-d*.37,d*.37])box(g,.06,.14,.06,x,.09,z,m.darkWood);g.add(mesh(new T.CylinderGeometry(.06,.095,.22,24),m.ceramic,-w*.25,1.08,0));break}
 case 'mirror':box(g,w,1.68,.075,0,1.16,0,m.brass);box(g,w-.055,1.61,.025,0,1.16,.05,m.mirror);break;
 case 'sofa':box(g,w,.4,d,0,.36,0,m.throw,.13);box(g,w,.65,.17,0,.75,-d*.43,m.linen,.075);for(const x of [-w*.44,w*.44])box(g,.17,.45,d,x,.6,0,m.linen,.07);for(const x of [-w*.22,w*.22])pillow(g,w*.38,d*.7,x,.62,0,m.linen);break;
 case 'chair':box(g,w,.13,d,0,.52,0,m.linen,.045);box(g,w,.6,.095,0,.85,-d*.45,m.wood,.04);for(const x of [-w*.37,w*.37])for(const z of [-d*.37,d*.37])box(g,.055,.5,.055,x,.25,z,m.darkWood);break;
 case 'tv':box(g,w,.65,.065,0,.91,0,m.dark);box(g,.07,.3,.07,0,.44,0,m.darkWood);box(g,w*.4,.05,.35,0,.29,0,m.darkWood);break;
 default:box(g,w,.07,d,0,.76,0,m.wood,.025);for(const x of [-w*.41,w*.41])for(const z of [-d*.41,d*.41])box(g,.06,.73,.06,x,.365,z,m.darkWood);if(o.kind==='sink')box(g,w*.7,.07,d*.7,0,.81,0,m.ceramic,.05);if(o.kind==='stove')for(const x of [-w*.23,w*.23]){const c=mesh(new T.CylinderGeometry(w*.16,w*.16,.022,24),m.dark,x,.81,0);g.add(c)}
 }
 g.traverse(v=>{v.userData.objectId=o.id});return g;
}
export function createArchitecture(m:RoomMaterials,objects:RoomObject[]=[]){
 const g=new T.Group(),h=ROOM.height,half=ROOM.depth*.5,x=ROOM.width*.5+.065;
 box(g,ROOM.width+.15,.17,ROOM.depth+.15,0,-.1,0,m.darkWood);const floor=mesh(new T.PlaneGeometry(ROOM.width,ROOM.depth),m.floor,0,.022,0);floor.rotation.x=-Math.PI/2;floor.castShadow=false;g.add(floor);
 box(g,ROOM.width+.17,h,.13,0,h*.5,-half-.065,m.plaster);
 const window=objects.find(o=>o.kind==='window'&&o.confirmed&&o.x>=90&&(o.rotation%180)===90);
 if(window){const t=objectTransform(window),lo=Math.max(-half,t.z-t.width/2),hi=Math.min(half,t.z+t.width/2),bottom=.48,top=2.63;
  if(lo>-half)box(g,.13,h,lo+half,x,h*.5,(-half+lo)*.5,m.plaster);
  if(hi<half)box(g,.13,h,half-hi,x,h*.5,(hi+half)*.5,m.plaster);
  box(g,.13,bottom,hi-lo,x,bottom*.5,(hi+lo)*.5,m.plaster);
  box(g,.13,h-top,hi-lo,x,(h+top)*.5,(hi+lo)*.5,m.plaster);
 }else box(g,.13,h,ROOM.depth,x,h*.5,0,m.plaster);

 const door=objects.find(o=>o.kind==='door'&&o.confirmed&&o.x<=8&&(o.rotation%180)===90);
 if(door){const t=objectTransform(door),lo=Math.max(-half,t.z-t.width*.5-.055),hi=Math.min(half,t.z+t.width*.5+.055);if(lo>-half){box(g,.14,1.5,lo+half,t.x, .75,(-half+lo)*.5,m.plaster);box(g,.17,.045,lo+half,t.x,1.522,(-half+lo)*.5,m.linen)}if(hi<half){box(g,.14,.67,half-hi,t.x,.335,(hi+half)*.5,m.plaster);box(g,.17,.045,half-hi,t.x,.692,(hi+half)*.5,m.linen)}}
 box(g,ROOM.width,.09,.028,0,.065,-half+.02,m.linen);box(g,.028,.09,ROOM.depth,ROOM.width*.5-.02,.065,0,m.linen);return g;
}
export function disposeGroup(group:T.Object3D,materials=false){const geometries=new Set<T.BufferGeometry>(),mats=new Set<T.Material>();group.traverse(v=>{if(v instanceof T.Mesh||v instanceof T.Line){if(v.geometry)geometries.add(v.geometry);if(materials)(Array.isArray(v.material)?v.material:[v.material]).forEach(m=>mats.add(m))}});geometries.forEach(g=>g.dispose());mats.forEach(m=>m.dispose())}

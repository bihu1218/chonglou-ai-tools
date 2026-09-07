import {useState,useRef} from 'react';
import type {CSSProperties} from 'react';
export type Category='doors'|'windows'|'furniture'|'paths';
function Box({x,y,w,d,h,tone,kind}:{x:number;y:number;w:number;d:number;h:number;tone:string;kind?:Category}){
 const style={left:x,top:y,width:w,height:d,'--h':`${h}px`,'--w':`${w}px`,'--d':`${d}px`,'--tone':tone} as CSSProperties;
 return <div className={`solid ${kind||''}`} style={style}><i className="top"/><i className="front"/><i className="side"/><i className="back"/><i className="left"/></div>
}
export function Room3D({active,onActive}:{active:Category;onActive:(v:Category)=>void}){
 const [yaw,setYaw]=useState(-32),[tilt,setTilt]=useState(58);
 const drag=useRef<{x:number;y:number;yaw:number;tilt:number}|null>(null);
 const supported=typeof CSS!=='undefined'&&CSS.supports('transform-style','preserve-3d');
 const categories:{id:Category;label:string}[]=[{id:'doors',label:'门的位置'},{id:'windows',label:'窗与采光'},{id:'furniture',label:'家具摆放'},{id:'paths',label:'通行动线'}];
 return <section className="room-card"><div className="room-label"><span>SPACE / 01</span><span>{supported?'拖动旋转 · 方向键调整':'平面示意模式'}</span></div>
 <div className={`room-stage ${supported?'':'flat'}`} tabIndex={0} role="group" aria-label="空间示意图。可拖动或使用方向键旋转；图中布局为示例。"
 onPointerDown={e=>{drag.current={x:e.clientX,y:e.clientY,yaw,tilt};e.currentTarget.setPointerCapture(e.pointerId)}}
 onPointerMove={e=>{if(!drag.current)return;setYaw(Math.max(-145,Math.min(45,drag.current.yaw+(e.clientX-drag.current.x)*.45)));setTilt(Math.max(8,Math.min(70,drag.current.tilt-(e.clientY-drag.current.y)*.3)))}}
 onPointerUp={()=>{drag.current=null}} onPointerCancel={()=>{drag.current=null}}
 onKeyDown={e=>{if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key)){e.preventDefault();if(e.key==='ArrowLeft'||e.key==='ArrowRight')setYaw(v=>Math.max(-145,Math.min(45,v+(e.key==='ArrowLeft'?-8:8))));else setTilt(v=>Math.max(8,Math.min(70,v+(e.key==='ArrowUp'?6:-6))))}}}>
 <div className={`room-world highlight-${active}`} style={{transform:supported?`rotateX(${tilt}deg) rotateZ(${yaw}deg)`:'none'}}>
 <div className="floor"/><div className="wall rear"><div className="room-window windows"><b/><b/><b/><b/></div></div><div className="wall west"><div className="room-door doors"><i/></div></div>
 <div className="rug"/><div className="walk-path paths"><span>通行区</span></div>
 <Box x={185} y={25} w={95} d={42} h={22} tone="#658f86" kind="furniture"/>
 <Box x={185} y={21} w={95} d={10} h={45} tone="#557d76" kind="furniture"/>
 <Box x={179} y={25} w={10} d={46} h={33} tone="#658f86" kind="furniture"/>
 <Box x={277} y={25} w={10} d={46} h={33} tone="#658f86" kind="furniture"/>
 <Box x={207} y={101} w={53} d={42} h={19} tone="#ba9870" kind="furniture"/>
 <Box x={18} y={24} w={38} d={58} h={58} tone="#d3bc97" kind="furniture"/>
 <Box x={276} y={191} w={25} d={25} h={26} tone="#ac8b68" kind="furniture"/>
 </div></div>
 <div className="view-controls"><button onClick={()=>{setYaw(-32);setTilt(58)}}>默认视角</button><button onClick={()=>{setYaw(-80);setTilt(50)}}>侧面</button><button onClick={()=>{setYaw(0);setTilt(8)}}>俯视</button></div>
 <div className="category-tabs">{categories.map(c=><button key={c.id} aria-pressed={active===c.id} onClick={()=>onActive(c.id)}>{c.label}</button>)}</div>
 <p className="diagram-caption">可旋转空间示意，非照片重建。门窗、家具位置均为示例，不代表上传照片。</p></section>
}


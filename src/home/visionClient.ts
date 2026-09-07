import type {RoomObject} from './fengShui';
import {startVisionWorker} from './visionProtocol';
export type Detection={label:string;score:number;box:RoomObject['box']};
export function recognizePhoto(image:string,onProgress:(text:string)=>void,makeWorker=()=>new Worker(`${import.meta.env.BASE_URL}vision/worker.js`,{type:'module'})){
 return startVisionWorker<Detection>(makeWorker(),image,onProgress);
}
export async function preparePhoto(file:File):Promise<string>{
 if(!/^image\/(png|jpeg|webp)$/.test(file.type))throw new Error('请使用 JPG、PNG 或 WebP 照片。');if(file.size>12*1024*1024)throw new Error('照片不能超过 12 MB。');
 const url=URL.createObjectURL(file);try{const img=new Image();img.src=url;await img.decode();if(img.width*img.height>24000000)throw new Error('照片超过 2400 万像素，请先缩小。');const ratio=Math.min(1,1280/Math.max(img.width,img.height));const canvas=document.createElement('canvas');canvas.width=Math.round(img.width*ratio);canvas.height=Math.round(img.height*ratio);const ctx=canvas.getContext('2d');if(!ctx)throw new Error('当前浏览器无法读取照片。');ctx.drawImage(img,0,0,canvas.width,canvas.height);return canvas.toDataURL('image/jpeg',.9)}finally{URL.revokeObjectURL(url)}
}

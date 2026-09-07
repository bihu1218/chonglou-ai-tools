import {startOcr} from './ocrProtocol';
export interface OcrProgress {stage:string;elapsed:number}
export interface OcrTask {result:Promise<{text:string;warning:string}>;cancel:()=>Promise<void>}
export function createOcrTask(file:File,onProgress:(p:OcrProgress)=>void):OcrTask{
  if(typeof Worker==='undefined'||typeof WebAssembly==='undefined')return {result:Promise.reject(new Error('浏览器不支持网页识别，请直接粘贴聊天文字。')),cancel:async()=>{}};
  const base=new URL(import.meta.env.BASE_URL,location.href);
  return startOcr(async()=>{
    if(file.size>12*1024*1024)throw new Error('截图不能超过12MB，请裁剪后重试。');
    const bitmap=await createImageBitmap(file);
    try{
      if(bitmap.width*bitmap.height>20_000_000)throw new Error('图片超过2000万像素，请裁剪聊天区域。');
      const canvas=document.createElement('canvas');canvas.width=bitmap.width;canvas.height=bitmap.height;
      const context=canvas.getContext('2d');if(!context)throw new Error('无法读取图片，请换PNG或JPG。');
      context.fillStyle='#fff';context.fillRect(0,0,canvas.width,canvas.height);context.drawImage(bitmap,0,0);
      const blob=await new Promise<Blob>((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(new Error('图片转换失败')),'image/png'));
      return new Uint8Array(await blob.arrayBuffer());
    }finally{bitmap.close()}
  },()=>new Worker(new URL('ocr/worker.min.js',base)),{corePath:new URL('ocr',base).href,cachePath:'chonglou-chat-chi-v1',cacheMethod:'write',langPath:'https://cdn.jsdelivr.net/npm/@tesseract.js-data/chi_sim@1.0.0/4.0.0_best_int'},onProgress);
}

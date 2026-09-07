import {pipeline,env} from './transformers.web.js';
env.allowLocalModels=true;
env.allowRemoteModels=false;
env.localModelPath=new URL('./models/',import.meta.url).href;
env.backends.onnx.wasm.numThreads=1;
env.backends.onnx.wasm.proxy=false;
env.backends.onnx.wasm.wasmPaths=new URL('./',import.meta.url).href;
self.onmessage=async({data})=>{
 if(data.type!=='recognize')return;
 let detector;
 try{
  // Same quantized weights; WASM and native CPU engines are verified separately.
  self.postMessage({type:'progress',text:'正在准备本机识别 · 首次下载模型约 43 MB，运行组件约 22 MB'});
  detector=await pipeline('object-detection','detr-resnet-50',{revision:'8be7ab59ff663484ee9ba2e8d8f267330d5ad03e',dtype:'q8',device:'wasm',progress_callback:p=>{if(p.status==='progress')self.postMessage({type:'progress',text:`下载识别资源 ${Math.round(p.progress||0)}%`})}});
  self.postMessage({type:'progress',text:'正在这台设备上定位家具，照片不会上传'});
  const objects=await detector(data.image,{threshold:.7,percentage:true});
  self.postMessage({type:'result',objects});
 }catch(error){self.postMessage({type:'error',message:error instanceof Error?error.message:String(error)})}
 finally{if(detector)await detector.dispose()}
};

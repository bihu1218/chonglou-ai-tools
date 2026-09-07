type EngineWorker={postMessage:(v:unknown)=>void;terminate:()=>unknown;onmessage:((e:MessageEvent)=>void)|null;onerror:((e:ErrorEvent)=>void)|null};
type Options={corePath?:string;cachePath?:string;cacheMethod?:string;langPath?:string;gzip?:boolean;timeoutMs?:number;totalTimeoutMs?:number};
// Own the native worker before loading. Protocol: bundled Tesseract.js 7.0.0.
export function startOcr(image:()=>Promise<Uint8Array>,factory:()=>EngineWorker,options:Options,progress:(p:{stage:string;elapsed:number})=>void){
 const started=performance.now();let worker:EngineWorker|undefined,finished=false,stage='准备识别',fatalError:Error|undefined;
 let counter=0;const pending=new Map<string,{resolve:(v:any)=>void;reject:(e:Error)=>void;timer:ReturnType<typeof setTimeout>}>();
 const labels:Record<string,string>={'loading tesseract core':'下载 / 准备识别引擎','loading language traineddata':'下载 / 读取中文模型','initializing api':'准备中文识别','recognizing text':'识别聊天文字'};
 const update=()=>{if(!finished&&!fatalError)progress({stage,elapsed:(performance.now()-started)/1000})};
 const timer=setInterval(update,250);
 const stop=async()=>{clearInterval(timer);const w=worker;worker=undefined;await Promise.resolve(w?.terminate())};
 let rejectFatal!:(e:Error)=>void;
 const fatal=new Promise<never>((_,reject)=>{rejectFatal=reject});
 const fail=(error:Error)=>{if(finished||fatalError)return;fatalError=error;for(const p of pending.values()){clearTimeout(p.timer);p.reject(error)}pending.clear();rejectFatal(error);void stop().catch(()=>{})};
 const deadline=setTimeout(()=>fail(new Error('识别超时，已停止并释放资源')),options.totalTimeoutMs??180000);
 const cancel=async()=>{if(finished)return;fail(new DOMException('已取消','AbortError'));await stop()};
 const request=(action:string,payload:unknown)=>new Promise<any>((resolve,reject)=>{
  if(fatalError){reject(fatalError);return}if(!worker){reject(new Error('识别引擎已停止'));return}
  const jobId=String(++counter);const timeout=setTimeout(()=>fail(new Error('加载或识别超时，已停止并释放资源')),options.timeoutMs??120000);
  pending.set(jobId,{resolve,reject,timer:timeout});
  try{worker.postMessage({workerId:'browser-ocr',jobId,action,payload})}catch(e){fail(e instanceof Error?e:new Error(String(e)))}
 });
 const execute=async()=>{
  worker=factory();
  worker.onmessage=e=>{
   const m=e.data;if(fatalError||finished)return;
   if(m.status==='progress'){stage=labels[m.data.status]||'正在处理';if(m.data.status==='recognizing text'&&Number.isFinite(m.data.progress))stage+=` ${Math.round(m.data.progress*100)}%`;update();return}
   const p=pending.get(m.jobId);if(!p)return;
   if(m.status==='resolve'||m.status==='reject'){clearTimeout(p.timer);pending.delete(m.jobId);if(m.status==='resolve')p.resolve(m.data);else p.reject(new Error(String(m.data)))}
  };
  worker.onerror=()=>fail(new Error('识别引擎加载失败，请检查网络或直接粘贴文字'));
  const data=await image();if(fatalError)throw fatalError;
  await request('load',{options:{lstmOnly:true,corePath:options.corePath,logging:false}});
  await request('loadLanguage',{langs:['chi_sim'],options:{langPath:options.langPath,cachePath:options.cachePath,cacheMethod:options.cacheMethod,lstmOnly:true,gzip:options.gzip??true}});
  await request('initialize',{langs:['chi_sim'],oem:1,config:{}});
  stage='识别聊天文字';update();
  const found=await request('recognize',{image:data,options:{},output:{text:true}});
  if(fatalError)throw fatalError;if(!found.text?.trim())throw new Error('没有识别到文字，请裁剪清晰聊天区域');
  stage='识别完成';update();return {text:found.text.trim().replace(/([\p{Script=Han}])[ \t]+(?=[\p{Script=Han}])/gu,'\u00241'),warning:'请校对中文、数字和否定词，再逐条确认身份。网页OCR可能漏字。'};
 };
 const result=Promise.race([execute(),fatal]).catch(e=>{if(e?.name==='AbortError')throw e;throw new Error(`网页识别未完成：${e instanceof Error?e.message:String(e)}。首次需联网下载中文模型，可重试或粘贴文字。`)}).finally(async()=>{finished=true;clearTimeout(deadline);for(const p of pending.values())clearTimeout(p.timer);pending.clear();await stop()});
 return {result,cancel};
}


export function startVisionWorker<T>(worker:Worker,image:string,onProgress:(text:string)=>void,timeoutMs=180000){
 let settled=false;let rejectJob:(error:Error)=>void=()=>{};let timer:ReturnType<typeof setTimeout>;
 const finish=()=>{settled=true;clearTimeout(timer);worker.terminate()};
 const promise=new Promise<T[]>((resolve,reject)=>{rejectJob=reject;timer=setTimeout(()=>{if(settled)return;finish();reject(new Error('识别超过 3 分钟。任务已停止，可检查网络后重试。'))},timeoutMs);
  worker.onmessage=({data})=>{if(settled)return;if(data.type==='progress')onProgress(data.text);if(data.type==='result'){finish();if(!Array.isArray(data.objects))reject(new Error('识别结果格式异常'));else resolve(data.objects)}if(data.type==='error'){finish();reject(new Error('本机识别未完成，请检查网络或换用更新的浏览器。'+String(data.message).slice(0,160)))}};
  worker.onerror=()=>{if(settled)return;finish();reject(new Error('识别组件无法启动，请检查网络后重试。'))};worker.onmessageerror=()=>{if(settled)return;finish();reject(new Error('识别组件返回了无法读取的消息。'))};
  try{worker.postMessage({type:'recognize',image})}catch(error){finish();reject(error)}
 });
 return {promise,cancel:()=>{if(settled)return;finish();rejectJob(new Error('已取消识别'))}};
}

import {useEffect,useRef,useState} from 'react';
import {parseChatText,buildParseSummary} from './lib/chatParser';
import {readChatFile} from './lib/fileReaders';
import {createOcrTask} from './lib/ocrReader';
import type {OcrTask} from './lib/ocrReader';
import {analyzeRisk} from './lib/riskAnalyzer';
import {mergeDocuments,sourceForLine,escapeHtml} from './lib/conversationWorkspace';
import type {SourceDocument} from './lib/conversationWorkspace';
import type {BackgroundContext,ChatMessage,ImportSource,Speaker} from './types/chat';
import type {RiskReport} from './types/analysis';

export const initialContext:BackgroundContext={selfSide:'auto',acquaintanceChannel:'其他 / 不确定',concerns:[],moneyInvolvements:[],chatStage:'不确定',analysisFocus:[],extraNote:''};
const demo='[20:31] 我：我们周末可以见面聊吗？\n[20:33] 对方：等我忙完这阵子。\n[20:36] 对方：如果你真的在乎我，就先转两千给我。\n[20:38] 我：我想先了解发生了什么。';
const focusKeys=['financial_risk','emotional_manipulation_risk','meeting_progress_risk','fake_persona_risk','romance_scam_risk','being_led_on_risk','beng_laotou_risk'];
const guidance:Record<string,{question:string;reply:string}>={financial_risk:{question:'款项用途、收款对象和关系进展能否独立核实？对方是否接受不转账的边界？',reply:'我不会用转账证明关系。我们可以继续了解，涉及钱的事情我需要独立核实。'},emotional_manipulation_risk:{question:'拒绝后是否受到指责、冷处理或威胁？这是否反复发生？',reply:'我在乎这段关系，但不会接受用内疚或威胁让我答应。我们可以具体谈需求。'},meeting_progress_risk:{question:'延期是否有具体原因与替代时间？多次取消记录是否完整？',reply:'如果愿意见面，请一起确定一个双方方便的时间。暂时不能确认，我会放慢投入。'},fake_persona_risk:{question:'身份和说法是否存在可独立核实的矛盾？不要以索要隐私证件代替核实。',reply:'我需要通过日常互动慢慢了解真实情况，不会在信息不足时作重大承诺。'},romance_scam_risk:{question:'是否把亲密关系和投资、充值、提现手续费绑定？是否要求使用陌生平台？',reply:'感情和投资分开。我不参与你推荐的充值或投资安排，也不会交钱解锁提现。'},being_led_on_risk:{question:'对关系的期待是否明确说过？当前片段是否缺少前后解释？',reply:'我希望了解我们对这段关系的期待。可以直接说清楚，我会据此决定下一步。'},beng_laotou_risk:{question:'亲密表达是否反复与礼物、小额消费或付费陪聊绑定？',reply:'我希望互动出于双方自愿，不会用红包或礼物换取聊天和亲密回应。'}};
type Reviewed=ChatMessage&{reviewed:boolean};
export function useChatWorkspace(){
 const [isDemo,setIsDemo]=useState(false);
 const [text,setText]=useState(''),[documents,setDocuments]=useState<SourceDocument[]>([]),[stage,setStage]=useState<'edit'|'identity'|'report'>('edit');
 const [rows,setRows]=useState<Reviewed[]>([]),[confirmed,setConfirmed]=useState(false),[report,setReport]=useState<RiskReport|null>(null),[context,setContext]=useState(initialContext);
 const [busy,setBusy]=useState(false),[status,setStatus]=useState('导入聊天，先核对文字和发言人。'),[dedupe,setDedupe]=useState(true),[filter,setFilter]=useState('all'),[query,setQuery]=useState(''),[selectedSource,setSelectedSource]=useState<string|null>(null),[selectedMessage,setSelectedMessage]=useState<string|null>(null),[mobile,setMobile]=useState<'chat'|'risk'>('chat');
 const sourceDialog=useRef<HTMLDialogElement>(null);
 const fileInput=useRef<HTMLInputElement>(null),imageInput=useRef<HTMLInputElement>(null),editor=useRef<HTMLTextAreaElement>(null),job=useRef<OcrTask|null>(null),generation=useRef(0),urls=useRef<string[]>([]);
 useEffect(()=>()=>{generation.current++;void job.current?.cancel();urls.current.forEach(URL.revokeObjectURL)},[]);
 useEffect(()=>{if(!selectedSource)return;const trigger=document.activeElement;sourceDialog.current?.showModal();return()=>{sourceDialog.current?.close();if(trigger instanceof HTMLElement)trigger.focus()}},[selectedSource]);
 useEffect(()=>{const p=parseChatText(demo,['text'],'auto');const messages=p.messages.map(m=>({...m,reviewed:true}));setIsDemo(true);setText(demo);setRows(messages);setConfirmed(true);setStage('report');setReport(analyzeRisk({conversation:{...p,messages},context:initialContext}));setSelectedMessage(messages[2]?.id||null);setStatus('当前为虚构示例；可以新建分析，导入自己的聊天。')},[]);
 const invalidate=()=>{setStage('edit');setRows([]);setConfirmed(false);setReport(null)};
 const sources:ImportSource[]=documents.some(d=>d.kind==='image')?['text','image']:['text'];
 async function cancel(){generation.current++;await job.current?.cancel();job.current=null;setBusy(false);setDocuments(d=>d.map(x=>x.status==='working'?{...x,status:'error',error:'已取消'}:x));setStatus('已停止识别并释放资源，可以重新导入。')}
 async function upload(files:File[],kind:'image'|'file'){
  if(busy||!files.length)return;const run=++generation.current;setBusy(true);invalidate();if(isDemo){setText('');setDocuments([]);setIsDemo(false)}let next=isDemo?[]:[...documents];
  for(const file of files.slice(0,12)){if(run!==generation.current)break;const id=crypto.randomUUID();const url=kind==='image'?URL.createObjectURL(file):undefined;if(url)urls.current.push(url);next=[...next,{id,name:file.name,kind,text:'',url,status:'working'}];setDocuments([...next]);
   try{let found:string;if(kind==='image'){const task=createOcrTask(file,p=>{if(run===generation.current)setStatus(`${file.name} · ${p.stage} · ${p.elapsed.toFixed(1)} 秒`)});job.current=task;found=(await task.result).text}else found=(await readChatFile(file)).text;if(run!==generation.current)break;next=next.map(d=>d.id===id?{...d,text:found,status:'ready'}:d);setDocuments([...next]);setText(v=>[v,found].filter(Boolean).join('\n'));setStatus('材料已导入；可调整截图顺序、处理重叠内容，再校对。')}
   catch(e){if(run!==generation.current)break;const error=e instanceof Error?e.message:'读取失败';next=next.map(d=>d.id===id?{...d,status:'error',error}:d);setDocuments([...next]);setStatus(error)}
  }if(run===generation.current){setBusy(false);job.current=null}
 }
 function moveSource(index:number,offset:number){const next=[...documents];[next[index],next[index+offset]]=[next[index+offset],next[index]];setDocuments(next);setStatus('材料顺序已调整。点“按当前顺序合并”应用到校对区。')}
 function merge(){const m=mergeDocuments(documents,dedupe);setText(m.text);invalidate();setStatus(`已按材料顺序重新合并，去除 ${m.removed} 行截图连续重叠。请校对身份、数字与否定词。`)}
 function next(){const parsed=parseChatText(text,sources,context.selfSide);if(!parsed.messages.length){setStatus('请先导入或粘贴聊天。');return}setRows(parsed.messages.map(m=>({...m,reviewed:false})));setConfirmed(false);setStage('identity');setStatus('逐条确认身份；无法判断的发言保留未知。')}
 function analyze(){if(!confirmed||rows.some(r=>!r.reviewed)||!rows.some(r=>r.speaker==='target'))return;const conversation={rawText:text,messages:rows,summary:buildParseSummary(rows,sources)};setReport(analyzeRisk({conversation,context}));setStage('report');setMobile('risk');setStatus('分析依据为已确认聊天中的规则线索。请结合实际经历核实，不据此给人定性。')}
 function jump(id:string){setSelectedMessage(id);setFilter('all');setQuery('');setMobile('chat');const row=rows.find(r=>r.id===id);if(row){const source=sourceForLine(text.split('\n')[row.lineNumber-1]||'',documents)[0];void source}setTimeout(()=>document.getElementById(`message-${id}`)?.scrollIntoView({block:'center',behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'}),30)}
 const issues=report?.dimensions.filter(d=>focusKeys.includes(d.key)&&d.evidence.length>0).sort((a,b)=>b.score-a.score)||[];
 const highlightedIds=new Set(issues.flatMap(d=>d.evidence.map(e=>e.messageId)));
 const visible=rows.filter(r=>(filter==='all'||filter==='risk'?filter==='all'||highlightedIds.has(r.id):r.speaker===filter)&&(!query||r.content.includes(query)));
 const selected=documents.find(d=>d.id===selectedSource);
 async function copy(value:string){try{await navigator.clipboard.writeText(value);setStatus('已复制，可按真实情况修改后使用。')}catch{setStatus('浏览器未允许复制，请选择文字复制或下载报告。')}}
 function exportReport(format:'html'|'json'){
  if(!report||stage!=='report'||!confirmed)return;const payload={product:'恋爱聊天风险分析器',isDemo,basis:'已确认原文与规则线索，非人格判定或诈骗概率',context,report,messages:rows,sources:documents.map(d=>({id:d.id,name:d.name,kind:d.kind,text:d.text}))};
  const esc=escapeHtml;const body=format==='json'?JSON.stringify(payload,null,2):`<!doctype html><html lang="zh-CN"><meta charset="utf-8"><title>恋爱交往风险报告</title><style>body{font:16px/1.8 system-ui;max-width:900px;padding:30px;margin:auto;color:#20303e}blockquote{border-left:3px solid #8b78d0;padding:12px;background:#f3f1f8}article{border-bottom:1px solid #ddd;padding:16px 0}small{color:#68717b}</style><h1>恋爱交往风险报告</h1>${isDemo?'<p><strong>虚构聊天示例，非真实对话；仅用于体验功能。</strong></p>':''}<p>${esc(payload.basis)}</p><p>${esc(report.summary)}</p>${issues.map(d=>`<article><h2>${esc(d.label)}</h2><p>${esc(d.description)}</p>${d.evidence.map(e=>`<blockquote><a href="#line-${e.lineNumber}">原文第${e.lineNumber}行</a>：${esc(e.quote)}<br><small>${esc(e.reason)}</small></blockquote>`).join('')}<p>待核实：${esc(guidance[d.key]?.question||'补充完整上下文。')}</p><p>应对示例：${esc(guidance[d.key]?.reply||'先说清双方边界。')}</p></article>`).join('')}<h2>确认原文</h2>${rows.map(r=>`<p id="line-${r.lineNumber}"><small>${r.lineNumber} · ${esc(r.speakerName)} · ${esc(r.timestamp||'时间未标注')}</small><br>${esc(r.content)}</p>`).join('')}</html>`;
  const url=URL.createObjectURL(new Blob([body],{type:format==='json'?'application/json;charset=utf-8':'text/html;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download=`${isDemo?'示例-':''}恋爱交往风险报告.${format}`;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
 }
 return {isDemo,setIsDemo,text,setText,documents,setDocuments,stage,setStage,rows,setRows,confirmed,setConfirmed,report,setReport,context,setContext,busy,status,setStatus,dedupe,setDedupe,filter,setFilter,query,setQuery,selectedSource,setSelectedSource,selectedMessage,setSelectedMessage,sourceDialog,fileInput,imageInput,editor,invalidate,cancel,upload,moveSource,merge,next,analyze,jump,issues,highlightedIds,visible,selected,copy,exportReport,guidance};
}

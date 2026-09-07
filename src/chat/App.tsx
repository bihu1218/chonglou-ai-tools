import { useEffect, useRef, useState } from 'react';
import './workspace.css';
import { ChatImportPanel } from './components/ChatImportPanel';
import { IdentityConfirmPanel } from './components/IdentityConfirmPanel';
import { RiskReport } from './components/RiskReport';
import { parseChatText, buildParseSummary } from './lib/chatParser';
import { readChatFile } from './lib/fileReaders';
import { createOcrTask } from './lib/ocrReader';
import type { OcrTask } from './lib/ocrReader';
import { analyzeRisk } from './lib/riskAnalyzer';
import type { BackgroundContext, ChatMessage, ImportSource, ParsedConversation, Speaker, UploadedImage } from './types/chat';
import type { RiskReport as Report } from './types/analysis';

const initialContext: BackgroundContext = {selfSide:'auto',acquaintanceChannel:'其他 / 不确定',concerns:[],moneyInvolvements:[],chatStage:'不确定',analysisFocus:[],extraNote:''};
const button='rounded-xl bg-blue-700 px-5 py-3 font-semibold text-white disabled:opacity-40';
type ReviewedMessage=ChatMessage & {reviewed:boolean};
export default function App(){
  const [text,setText]=useState('');
  const [sources,setSources]=useState<ImportSource[]>(['text']);
  const [images,setImages]=useState<UploadedImage[]>([]);
  const [open,setOpen]=useState(true);
  const [context,setContext]=useState<BackgroundContext>(initialContext);
  const [step,setStep]=useState<1|2|3>(1);
  const [busy,setBusy]=useState(false);
  const [notice,setNotice]=useState('上传截图或直接粘贴文字。内容仅在本机处理。');
  const [rows,setRows]=useState<ReviewedMessage[]>([]);
  const [confirmed,setConfirmed]=useState(false);
  const [result,setResult]=useState<{report:Report;parsed:ParsedConversation}|null>(null);
  const generation=useRef(0);
  const active=useRef<OcrTask|null>(null);
  const previews=useRef<string[]>([]);
  useEffect(()=>()=>{generation.current++;void active.current?.cancel().catch(()=>{});previews.current.forEach(URL.revokeObjectURL)},[]);
  function invalidate(){setRows([]);setConfirmed(false);setResult(null);setStep(1)}
  async function cancel(){
    generation.current++;
    const job=active.current; active.current=null;
    setNotice('正在停止识别并释放资源…');
    try{await job?.cancel();setNotice('已取消，浏览器识别资源已释放。可以重新上传或编辑文字。')}
    catch(e){setNotice(e instanceof Error?e.message:'后台取消尚未确认，请稍后重试。')}
    setImages(v=>v.map(i=>i.status==='识别中'?{...i,status:'识别失败',error:'已取消'}:i));
    setBusy(false);
  }
  async function upload(files:FileList|File[]){
    if(busy)return;
    const selected=Array.from(files).filter(f=>f.type.startsWith('image/')).slice(0,6);
    if(!selected.length){setNotice('请选择有效图片。');return}
    const run=++generation.current;setBusy(true);invalidate();
    for(const file of selected){
      if(run!==generation.current)break;
      const id=crypto.randomUUID(),url=URL.createObjectURL(file);previews.current.push(url);
      setImages(v=>[...v,{id,name:file.name,url,status:'识别中'}]);
      const job=createOcrTask(file,p=>{if(run===generation.current)setNotice(`${file.name} · ${p.stage} · 已用 ${p.elapsed.toFixed(1)} 秒`)});
      active.current=job;
      try{
        const found=await job.result;
        if(run!==generation.current)break;
        setText(v=>[v.trim(),found.text].filter(Boolean).join('\n'));
        setSources(v=>Array.from(new Set<ImportSource>([...v,'image'])));
        setImages(v=>v.map(i=>i.id===id?{...i,status:'已识别',text:found.text,warning:found.warning}:i));
        setNotice(v=>`${v}。请在下方校对文字，再确认身份。`);
      }catch(e){
        if(run!==generation.current)break;
        const error=e instanceof Error?e.message:'识别失败，请重试。';
        setImages(v=>v.map(i=>i.id===id?{...i,status:'识别失败',error}:i));setNotice(error);
      }
    }
    if(run===generation.current){active.current=null;setBusy(false)}
  }
  async function importFile(files:FileList|null){
    if(busy||!files?.[0])return;
    const run=++generation.current;setBusy(true);invalidate();
    try{const r=await readChatFile(files[0]);if(run===generation.current){setText(v=>[v,r.text].filter(Boolean).join('\n'));setSources(v=>Array.from(new Set([...v,r.source])));setNotice('文件已读取，请先校对文字。')}}
    catch(e){if(run===generation.current)setNotice(e instanceof Error?e.message:'读取失败')}
    finally{if(run===generation.current)setBusy(false)}
  }
  function next(){
    const parsed=parseChatText(text,sources,context.selfSide);
    if(!parsed.messages.length){setNotice('请先输入聊天原文。');return}
    setRows(parsed.messages.map(r=>({...r,reviewed:false})));setConfirmed(false);setStep(2);setNotice('请逐条选择身份，也可以按原文明示的“我/对方”标记批量分配；不能确定的条目可保留未知。');
  }
  function analyze(){
    if(!confirmed||rows.some(r=>!r.reviewed)||!rows.some(r=>r.speaker==='target'))return;
    const parsed={messages:rows,summary:buildParseSummary(rows,sources),rawText:text};
    const report=analyzeRisk({conversation:parsed,context});
    setResult({report,parsed});setStep(3);setNotice('已根据确认后的发言生成浏览器规则报告。未知身份保留在原文中，不计入对方风险。');
  }
  function download(){
    const url=URL.createObjectURL(new Blob([JSON.stringify(result,null,2)],{type:'application/json;charset=utf-8'}));
    const a=document.createElement('a');a.href=url;a.download='聊天证据分析.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
  }
  async function copyReport(){
    if(!result)return;
    const r=result.report;
    const body=[`聊天证据分析｜规则分 ${r.overallScore}/100`,r.summary,'分数不是诈骗概率、人格评价或真实性定论。',...r.dimensions.flatMap(d=>[`${d.label}：${d.score}/100`,...d.evidence.map(e=>`原文第${e.lineNumber}行 ${e.speaker}：“${e.quote}” — ${e.reason}`)]),'全部确认原文：',...result.parsed.messages.map(m=>`${m.lineNumber}. ${m.speakerName}：${m.content}`)].join('\n');
    try{await navigator.clipboard.writeText(body);setNotice('纯文本报告已复制，包含原文证据和未知身份。')}
    catch{setNotice('浏览器未允许复制。请用导出按钮保存报告，或手动选择报告文字复制。')}
  }
  return <main className="chat-app"><nav className="tool-nav"><a className="brand" href="../"><span className="brand-symbol">崇</span> 崇楼工具</a><div><a aria-current="page" href="./">聊天证据</a><a href="../home/">家居空间 ↗</a></div><span className="privacy-dot">在你的浏览器处理</span></nav><div className="workspace-shell">
    <header className="workspace-heading"><div><p className="section-kicker">聊天证据工作台</p><h1>看清对话，再做判断。</h1></div><p>保留原话，逐条核对身份。<br/>分析只提供值得核实的线索。</p></header>
    <ol className="flow-nav"><li aria-current={step===1?'step':undefined}><b>1</b> 导入与校对</li><li aria-current={step===2?'step':undefined}><b>2</b> 确认身份</li><li aria-current={step===3?'step':undefined}><b>3</b> 查看证据</li></ol>
    <section className="work-status" aria-live="polite"><p className="font-semibold">{step===1?'1 校对聊天文字':step===2?'2 确认每条发言':'3 查看证据与建议'}</p><p className="mt-2">{notice}</p>{busy&&<button className={`${button} mt-3`} onClick={()=>void cancel()}>取消识别 / 读取</button>}</section>
    {step===1&&<div className="editor-grid"><div className="editor-column"><ChatImportPanel textValue={text} images={images} imagePanelOpen={open} isBusy={busy} importNotes={[]} onTextChange={v=>{generation.current++;setText(v);invalidate()}} onTextFileSelect={f=>void importFile(f)} onImageSelect={f=>void upload(f)} onImageRemove={id=>{setImages(v=>v.filter(i=>i.id!==id));setNotice('截图已移除，已识别的文字请在文本框中自行删除。')}} onToggleImagePanel={()=>setOpen(v=>!v)}/><details className="background-details"><summary>补充聊天背景 <span>选填，帮助理解语境</span></summary><IdentityConfirmPanel value={context} disabled={busy} onChange={v=>{setContext(v);invalidate()}}/></details><div className="flex flex-wrap gap-3"><button className={button} disabled={busy||!text.trim()} onClick={next}>文字已校对，去确认身份</button><button className={button} disabled={busy} onClick={()=>{setText('我：周六下午三点见面。\n对方：好的，不需要转账，也不用红包。');invalidate()}} data-secondary="true">填入虚构示例</button><button className={button} disabled={busy} onClick={()=>{setText('');setImages([]);previews.current.forEach(URL.revokeObjectURL);previews.current=[];invalidate()}} data-secondary="true">清空材料</button></div></div><aside className="evidence-preview"><div className="preview-heading"><span>原文预览</span><small>未确认前不做评分</small></div>{text.trim()?<ol>{text.split(/\n/).filter(Boolean).map((line,index)=><li key={index}><span>{String(index+1).padStart(2,"0")}</span><p>{line}</p></li>)}</ol>:<div className="empty-preview"><span className="empty-quote">“</span><h2>每一个判断，<br/>从一句原话开始。</h2><p>左侧导入聊天后，这里显示真实原文。没有预设结论。</p></div>}<p className="preview-footnote">规则分不是诈骗概率、人格评价或真实性定论。</p></aside></div>}
    {step===2&&<section className="space-y-4 rounded-3xl bg-white p-6"><h2 className="text-2xl font-bold">谁说了这句话？</h2><p>身份未知的句子会保留，不用于判断对方。截图颜色不代表身份。</p><button className={button} onClick={()=>{setRows(v=>v.map(r=>r.speaker!=='uncertain'?{...r,reviewed:true}:r));setConfirmed(false)}}>按原文明示标记分配，再检查</button>{rows.map((r,index)=><div key={r.id} className="grid gap-3 border-t border-slate-100 py-4 md:grid-cols-[1fr_180px]"><div><small>原文第 {r.lineNumber} 行 · {r.speakerName}</small><p className="whitespace-pre-wrap">{r.content}</p></div><select aria-label={`第${index+1}条发言身份`} className="rounded-xl border p-3" value={r.reviewed?r.speaker:''} onChange={e=>{const speaker=e.target.value as Speaker;setRows(v=>v.map(x=>x.id===r.id?{...x,speaker,speakerName:speaker==='self'?'我':speaker==='target'?'对方':'未知',reviewed:true}:x));setConfirmed(false)}}><option value="" disabled>请选择身份</option><option value="self">我</option><option value="target">对方</option><option value="uncertain">无法确认，保留未知</option></select></div>)}<label className="flex gap-3"><input type="checkbox" checked={confirmed} onChange={e=>setConfirmed(e.target.checked)}/>我已核对文字和发言归属，未知条目保持未知</label><p className="text-sm text-slate-500">尚未确认 {rows.filter(r=>!r.reviewed).length} 条；至少需要一条明确属于对方的发言。</p><div className="flex gap-3"><button className={button} onClick={()=>{setStep(1);setConfirmed(false)}}>返回修改原文</button><button className={button} disabled={!confirmed||rows.some(r=>!r.reviewed)||!rows.some(r=>r.speaker==='target')} onClick={analyze}>确认身份，生成分析</button></div></section>}
    {step===3&&result&&<><RiskReport report={result.report} parsed={result.parsed}/><details className="rounded-2xl bg-white p-5"><summary>查看全部确认原文（含未知）</summary>{result.parsed.messages.map(r=><p className="mt-2" key={r.id}>{r.lineNumber}. {r.speakerName}：{r.content}</p>)}</details><div className="flex flex-wrap gap-3"><button className={button} onClick={()=>{setStep(2);setConfirmed(false)}}>修改身份</button><button className={button} onClick={()=>setStep(1)}>补充原文 / 重新开始</button><button className={button} onClick={()=>void copyReport()}>复制结果</button><button className={button} onClick={download}>导出证据与报告</button></div></>}
  </div></main>;
}

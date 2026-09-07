import {useEffect,useRef,useState} from 'react';
import {Room3D} from './Room3D';
import type {Category} from './Room3D';
import {emptyObservations,observationNames,observationAdvice} from './observations';
import type {Observations} from './observations';
import {analyzeHome,concernLabel} from './ruleReport';
import type {FormState,Report,Concern,LifeGoal} from './reportTypes';

const defaults:FormState={roomType:'living',orientation:'unknown',homeSize:'',people:'',birthDate:'',birthTime:'',birthPlace:'',gender:'unknown',household:'',masterBedroomUser:'',hasEldersOrChildren:false,doorDirection:'',floor:'',moveInYear:'',ownership:'unknown',concerns:[],goals:['comfort'],notes:''};
const rooms={living:'客厅',bedroom:'卧室',kitchen:'厨房',study:'书房',entry:'玄关',whole:'整屋'};
const goals:Record<LifeGoal,string>={comfort:'居住舒适',sleep:'睡眠',study:'学习',health:'健康',wealth:'财运（文化参考）',career:'事业（文化参考）',relationship:'关系（文化参考）'};
export default function App(){
 const [active,setActive]=useState<Category>('furniture'),[route,setRoute]=useState<'photo'|'rule'>('photo');
 const [photo,setPhoto]=useState<{url:string;name:string}|null>(null),[observations,setObservations]=useState<Observations>({...emptyObservations}),[confirmed,setConfirmed]=useState(false);
 const [form,setForm]=useState<FormState>({...defaults}),[error,setError]=useState(''),[report,setReport]=useState<Report|null>(null),[review,setReview]=useState<ReturnType<typeof observationAdvice>|null>(null);
 const [busy,setBusy]=useState(false);const resultRef=useRef<HTMLElement>(null);const imageInput=useRef<HTMLInputElement>(null);
 useEffect(()=>()=>{if(photo)URL.revokeObjectURL(photo.url)},[photo]);
 const invalidate=()=>{setReport(null);setReview(null);setError('')};
 function updateForm<K extends keyof FormState>(key:K,value:FormState[K]){setForm(v=>({...v,[key]:value}));invalidate()}
 function choosePhoto(file?:File){
  if(!file)return;setError('');
  if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>12*1024*1024){setError('请选择 12 MB 以内的 JPG、PNG 或 WebP 图片。');return}
  setPhoto({url:URL.createObjectURL(file),name:file.name});setObservations({...emptyObservations});setConfirmed(false);invalidate();
 }
 async function generate(){setBusy(true);invalidate();try{
  if(route==='photo'){setReview(observationAdvice(observations,confirmed,!!photo))}
  else{setReport(await analyzeHome({route:'rule',images:[],form}))}
  setTimeout(()=>resultRef.current?.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'start'}),30);
 }catch(e){setError(e instanceof Error?e.message:'生成未完成，请重试。')}finally{setBusy(false)}}
 function download(){
  const text=review?['# 家居观察清单','来源：用户手动填写并确认；未进行照片自动识别。',...review.map(r=>`## ${r.title}\n已确认观察：${r.evidence}\n现场检查建议：${r.action}`),'仅作居住整理参考，不作安全鉴定、尺寸测量或风水效果保证。'].join('\n\n'):report?['# 家居规则建议','来源：填写的表单；未识别照片、未测量空间。',report.overview,...report.sections.map(s=>`## ${s.title}\n${s.summary}\n${s.suggestions.map(t=>`- ${t}`).join('\n')}`),report.disclaimer].join('\n\n'):'';
  if(!text)return;const url=URL.createObjectURL(new Blob([text],{type:'text/markdown;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download='家居空间建议.md';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
 }
 return <><nav className="site-nav"><a href="../" className="brand">崇楼工具<span> / HOME STUDIO</span></a><div><a href="../chat/">聊天证据</a><a href="./" aria-current="page">家居空间</a></div></nav>
 <main className="studio"><header className="studio-heading"><div><p className="eyebrow">家居空间工作室</p><h1>让空间，更好住。</h1><p>观察门窗、家具与动线，把想法变成可执行的整理清单。</p></div><span className="private-badge">照片仅在当前浏览器查看</span></header>
 <div className="studio-grid"><div className="visual-column"><Room3D active={active} onActive={setActive}/><div className="context-note"><b>先观察，再调整</b><p>示意图帮助理解空间关系。对真实房间的判断，以你确认的观察和现场测量为准。</p></div></div>
 <section className="workspace-panel"><div className="route-tabs"><button aria-pressed={route==='photo'} onClick={()=>{setRoute('photo');invalidate()}}>01 照片观察</button><button aria-pressed={route==='rule'} onClick={()=>{setRoute('rule');invalidate()}}>02 表单建议</button></div>
 {route==='photo'?<><div className="panel-heading"><h2>从你的房间开始</h2><p>本发布版暂未启用照片自动识别。请查看照片，手动填写并确认可见信息。</p></div>
 <input ref={imageInput} type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" aria-label="选择空间照片" onChange={e=>{choosePhoto(e.target.files?.[0]);e.target.value=''}}/>
 {photo?<div className="photo-preview"><img src={photo.url} alt="所选空间照片，供手动观察" onError={()=>{setPhoto(null);setConfirmed(false);invalidate();setError('图片无法显示，请重新选择有效图片。')}}/><div><span>{photo.name}</span><button onClick={()=>imageInput.current?.click()}>更换照片</button><button onClick={()=>{setPhoto(null);setObservations({...emptyObservations});setConfirmed(false);invalidate()}}>移除</button></div></div>:<button className="upload-zone" onClick={()=>imageInput.current?.click()}><span className="upload-icon">＋</span><strong>选择一张空间照片</strong><span>JPG / PNG / WebP · 最大 12 MB</span></button>}
 <div className="observation-fields">{(Object.keys(observationNames) as Category[]).map(key=><label key={key} className={active===key?'active-field':''}><span>{observationNames[key]}</span><textarea rows={2} maxLength={600} value={observations[key]} onFocus={()=>setActive(key)} placeholder="填写你能确认的内容；看不清可留空" onChange={e=>{setObservations(v=>({...v,[key]:e.target.value}));setConfirmed(false);invalidate()}}/></label>)}</div>
 <label className="confirm-line"><input type="checkbox" checked={confirmed} disabled={!photo} onChange={e=>{setConfirmed(e.target.checked);invalidate()}}/><span>我已核对上述观察。示意图不是照片重建，未知信息未当作事实。</span></label></>:<><div className="panel-heading"><h2>填写空间需求</h2><p>按表单匹配已有建议模板，不会识别照片或测量房屋；传统文化内容仅作参考。</p></div>
 <div className="form-grid"><label>空间<select value={form.roomType} onChange={e=>updateForm('roomType',e.target.value as FormState['roomType'])}>{Object.entries(rooms).map(([v,t])=><option key={v} value={v}>{t}</option>)}</select></label><label>朝向<select value={form.orientation} onChange={e=>updateForm('orientation',e.target.value as FormState['orientation'])}>{Object.entries({unknown:'不确定',north:'北',south:'南',east:'东',west:'西',southeast:'东南',southwest:'西南',northeast:'东北',northwest:'西北'}).map(([v,t])=><option key={v} value={v}>{t}</option>)}</select></label></div>
 <fieldset><legend>想改善什么</legend><div className="check-chips">{Object.entries(concernLabel).map(([v,t])=><label key={v}><input type="checkbox" checked={form.concerns.includes(v as Concern)} onChange={e=>updateForm('concerns',e.target.checked?[...form.concerns,v as Concern]:form.concerns.filter(x=>x!==v))}/>{t}</label>)}</div></fieldset>
 <fieldset><legend>你的目标</legend><div className="check-chips">{Object.entries(goals).map(([v,t])=><label key={v}><input type="checkbox" checked={form.goals.includes(v as LifeGoal)} onChange={e=>updateForm('goals',e.target.checked?[...form.goals,v as LifeGoal]:form.goals.filter(x=>x!==v))}/>{t}</label>)}</div></fieldset>
 <label>补充说明<textarea rows={3} maxLength={400} value={form.notes} onChange={e=>updateForm('notes',e.target.value)} placeholder="例如：希望收纳更顺手，夜间走动不碰到家具"/></label>
 <details className="advanced"><summary>更多家庭与空间信息（选填）</summary><div className="form-grid">{([['homeSize','面积'],['people','居住人数'],['household','家庭成员'],['masterBedroomUser','主卧使用人'],['doorDirection','入户门朝向'],['floor','楼层'],['moveInYear','入住年份'],['birthDate','出生日期（文化参考）'],['birthTime','出生时间（文化参考）'],['birthPlace','出生地点（文化参考）']] as const).map(([k,t])=><label key={k}>{t}<input maxLength={120} value={form[k]} onChange={e=>updateForm(k,e.target.value)}/></label>)}<label>居住关系<select value={form.ownership} onChange={e=>updateForm('ownership',e.target.value as FormState['ownership'])}><option value="unknown">不填写</option><option value="own">自住</option><option value="rent">租住</option></select></label><label>性别（选填）<select value={form.gender} onChange={e=>updateForm('gender',e.target.value as FormState['gender'])}><option value="unknown">不填写</option><option value="male">男</option><option value="female">女</option><option value="other">其他</option></select></label></div><label className="confirm-line"><input type="checkbox" checked={form.hasEldersOrChildren} onChange={e=>updateForm('hasEldersOrChildren',e.target.checked)}/>有老人或儿童居住</label></details></>}
 {error&&<p className="error" role="alert">{error}</p>}<button className="primary" disabled={busy||(route==='photo'&&(!photo||!confirmed))} onClick={()=>void generate()}>{busy?'正在整理…':route==='photo'?'生成已确认观察清单':'生成表单规则建议'}<span>↗</span></button></section></div>
 {(report||review)&&<section className="results" ref={resultRef} tabIndex={-1}><div className="result-heading"><div><p className="eyebrow">YOUR ACTION LIST</p><h2>{review?'已确认观察与现场检查':'表单规则建议'}</h2></div><button onClick={download}>下载清单</button></div><p className="result-source">{review?'依据：你手动填写并确认的照片观察。没有进行自动图像识别。':'依据：填写的表单与规则模板。未进行照片识别、尺寸测量或科学评分。'}</p>
 {review?<div className="result-grid">{review.map(r=><article key={r.key}><span className="result-tag">{r.title}</span><h3>已确认观察</h3><p>{r.evidence}</p><h3>建议现场检查</h3><p>{r.action}</p></article>)}</div>:report&&<><p>{report.overview}</p><div className="result-grid">{report.sections.map(s=><article key={s.title}><h3>{s.title}</h3><p>{s.summary}</p><ul>{s.suggestions.map(t=><li key={t}>{t}</li>)}</ul></article>)}</div></>}
 <p className="disclaimer">{report?.disclaimer||'本清单仅作居住整理参考，不能替代现场测量、安全鉴定或专业设计，不保证健康、财运或其他结果。'}</p></section>}
 <footer>崇楼工具 · 内容在当前页面处理，刷新后清空。需要保留时请主动下载。</footer></main></>
}

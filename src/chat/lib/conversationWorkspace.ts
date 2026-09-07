export type SourceDocument={id:string;name:string;kind:'image'|'file';text:string;url?:string;status:'waiting'|'working'|'ready'|'error';error?:string};
export const normalizeSourceLine=(text:string)=>text.replace(/[\s\u00a0]+/g,'').replace(/:/g,'：');
export function mergeDocuments(documents:SourceDocument[],dedupe:boolean){
 const lines:string[]=[];let removed=0;let previous:SourceDocument|undefined;
 for(const doc of documents.filter(d=>d.status==='ready')){const next=doc.text.split(/\r?\n/).map(s=>s.trim()).filter(Boolean);let overlap=0;
 if(dedupe&&previous?.kind==='image'&&doc.kind==='image'){for(let n=Math.min(30,lines.length,next.length);n>=1;n--){if(n===1&&normalizeSourceLine(next[0]).length<16)continue;if(lines.slice(-n).every((line,i)=>normalizeSourceLine(line)===normalizeSourceLine(next[i]))){overlap=n;break}}}
 removed+=overlap;lines.push(...next.slice(overlap));previous=doc;
 }return {text:lines.join('\n'),removed};
}
export function sourceForLine(line:string,documents:SourceDocument[]){const needle=normalizeSourceLine(line);if(!needle)return [];return documents.flatMap(doc=>doc.text.split(/\r?\n/).flatMap((text,index)=>normalizeSourceLine(text)===needle?[{id:doc.id,name:doc.name,line:index+1}]:[]))}
export function escapeHtml(value:string){return value.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]!))}

export type Observations={doors:string;windows:string;furniture:string;paths:string};
export const emptyObservations:Observations={doors:'',windows:'',furniture:'',paths:''};
export const observationNames:Record<keyof Observations,string>={doors:'门的位置',windows:'窗与采光',furniture:'家具摆放',paths:'通行动线'};
export function observationAdvice(values:Observations,confirmed:boolean,hasPhoto:boolean){
 if(!hasPhoto)throw new Error('请先选择一张空间照片。');
 if(!confirmed)throw new Error('请先核对并确认观察内容。');
 const known=Object.entries(values).filter(([,v])=>v.trim()&&!/^(未知|不确定|看不清|无法判断)$/.test(v.trim()));
 if(!known.length)throw new Error('至少填写一项你能从照片确认的观察；无法判断的项目保留空白。');
 const advice:Record<string,string>={doors:'现场开合门扇，检查是否碰到家具，并保留出入空间。',windows:'在不同时间观察采光与眩光；照片不能证明全天采光或通风情况。',furniture:'现场量取家具尺寸和间距，优先检查尖角、稳定性与开合空间。',paths:'现场沿日常路线行走，确认没有绊脚物；照片不能测得通道宽度。'};
 return known.map(([key,evidence])=>({key,title:observationNames[key as keyof Observations],evidence:evidence.trim(),action:advice[key]}));
}

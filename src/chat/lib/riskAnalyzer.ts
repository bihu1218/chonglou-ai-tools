import { dimensionLabels, negativeReliabilityRules, riskKeywordRules } from "../data/riskKeywords";
import type { AnalysisInput, ConfidenceLevel, EvidenceSnippet, RiskDimensionKey, RiskDimensionReport, RiskLevel, RiskReport } from "../types/analysis";
import type { BackgroundContext, ChatMessage } from "../types/chat";

const riskKeys: RiskDimensionKey[] = [
  "being_led_on_risk",
  "financial_risk",
  "emotional_manipulation_risk",
  "meeting_progress_risk",
  "fake_persona_risk",
  "romance_scam_risk",
  "beng_laotou_risk",
  "continue_investment_advice",
];

const overallWeights: Partial<Record<RiskDimensionKey, number>> = {
  being_led_on_risk: 0.1,
  financial_risk: 0.18,
  emotional_manipulation_risk: 0.12,
  meeting_progress_risk: 0.1,
  fake_persona_risk: 0.09,
  romance_scam_risk: 0.17,
  beng_laotou_risk: 0.15,
  continue_investment_advice: 0.04,
};

export function analyzeRisk(input: AnalysisInput): RiskReport {
  const { context } = input;
  const conversation = { ...input.conversation, messages: input.conversation.messages.filter(m => m.speaker !== "uncertain") };
  const dimensions = buildDimensions(conversation.messages, context);
  const byKey = Object.fromEntries(dimensions.map((item) => [item.key, item])) as Record<RiskDimensionKey, RiskDimensionReport>;
  const riskScore = Object.entries(overallWeights).reduce((sum, [key, weight]) => {
    return sum + byKey[key as RiskDimensionKey].score * weight;
  }, 0);
  const reliabilityPenalty = (100 - byKey.dating_reliability_score.score) * 0.05;
  const baseScore = clamp(Math.round(riskScore + reliabilityPenalty));
  const overallScore = Math.max(baseScore, criticalRiskFloor(conversation.messages, byKey));
  const confidence = confidenceForCount(conversation.messages.length);

  return {
    overallScore,
    overallLevel: levelForScore(overallScore),
    confidence,
    confidenceReason: confidenceReason(confidence, conversation.messages.length),
    dimensions,
    evidenceMap: Object.fromEntries(dimensions.map((item) => [item.key, item.evidence])) as Record<RiskDimensionKey, EvidenceSnippet[]>,
    summary: buildSummary(overallScore, byKey, context),
    sceneFocus: sceneFocusForContext(context),
    warnings: buildWarnings(byKey, conversation.messages.length, context),
    suggestions: buildSuggestions(overallScore, byKey, context),
    sampleWarning: conversation.messages.length < 12 ? "聊天样本偏少，本次结论置信度低。建议补充更多聊天记录后再判断。" : undefined,
    identityWarning: conversation.summary.uncertainCount > 0 ? "部分消息身份保持未知，已排除在评分之外；可返回确认身份后重新分析。" : undefined,
    messageCount: conversation.messages.length,
    generatedAt: new Date().toLocaleString("zh-CN"),
  };
}

function buildDimensions(messages: ChatMessage[], context: BackgroundContext): RiskDimensionReport[] {
  const riskReports = riskKeys.map((key) => buildRiskDimension(key, messages, context));
  return [
    buildSincereDevelopment(messages),
    ...riskReports,
    buildDatingReliability(messages, context),
  ];
}

function buildRiskDimension(key: RiskDimensionKey, messages: ChatMessage[], context: BackgroundContext): RiskDimensionReport {
  const evidence = collectEvidence(key, messages);
  let score = baseRiskScore(key, evidence);

  if (key === "beng_laotou_risk") {
    score = clamp(score + bengCompositeBonus(messages, evidence));
  }
  if (key === "romance_scam_risk") {
    score = clamp(score + scamCompositeBonus(messages, evidence));
  }
  if (key === "continue_investment_advice" && context.moneyInvolvements.some((item) => item !== "没有") && evidence.length > 0) {
    score = clamp(score + 8);
  }

  return {
    key,
    label: dimensionLabels[key],
    score,
    description: dimensionDescription(key),
    evidence: evidence.slice(0, 6),
  };
}

function buildSincereDevelopment(messages: ChatMessage[]): RiskDimensionReport {
  const evidence = collectEvidence("sincere_development", messages);
  const score = clamp(evidence.reduce((sum, item) => sum + weightFor("sincere_development", item.keyword), 0));
  return {
    key: "sincere_development",
    label: dimensionLabels.sincere_development,
    score,
    positive: true,
    description: "分数越高，代表聊天里越多明确见面、信息透明、稳定回复和尊重边界等正向信号。",
    evidence: evidence.slice(0, 6),
  };
}

function buildDatingReliability(messages: ChatMessage[], context: BackgroundContext): RiskDimensionReport {
  const positiveEvidence = collectEvidence("dating_reliability_score", messages);
  const negativeEvidence = collectNegativeReliability(messages);
  let score = 50;
  score += positiveEvidence.reduce((sum, item) => sum + weightFor("dating_reliability_score", item.keyword), 0);
  score -= negativeEvidence.reduce((sum, item) => sum + weightForNegativeReliability(item.keyword), 0);


  return {
    key: "dating_reliability_score",
    label: dimensionLabels.dating_reliability_score,
    score: clamp(Math.round(score)),
    positive: true,
    description: "结合见面意愿、信息透明度、边界感、金钱风险和关系推进稳定性评估相亲靠谱度。",
    evidence: [...positiveEvidence, ...negativeEvidence].slice(0, 6),
  };
}

function collectEvidence(key: RiskDimensionKey, messages: ChatMessage[]): EvidenceSnippet[] {
  const rules = [...(riskKeywordRules[key] || [])].sort((a,b)=>b.weight-a.weight);
  return evidenceForRules(messages.filter(message=>dimensionHasContext(key,message.content)),rules);
}
function dimensionHasContext(key:RiskDimensionKey,text:string){
 const clauses=activeSegments(text);
 const request=(c:string)=>/(?:给我|帮我|借我|转给|先转|请我|发个|替我|需要你|要你|你.{0,12}(?:转|付|发|买|交|帮))/.test(c);
 if(key==='financial_risk')return clauses.some(c=>request(c)&&riskKeywordRules.financial_risk.some(r=>containsActiveKeyword(c,r.keyword)));
 if(key==='romance_scam_risk')return clauses.some(c=>/(?:带你|稳赚|内部消息|你.{0,12}(?:投|充|交|付|注册)|先.{0,8}(?:投|充|交)|保证金.{0,15}提现|提现.{0,15}保证金)/.test(c)&&riskKeywordRules.romance_scam_risk.some(r=>containsActiveKeyword(c,r.keyword)));
 if(key==='beng_laotou_risk')return clauses.some(c=>request(c)||/(?:陪你聊这么久|你不会连这个都舍不得|看看你的诚意|随便发点|表示一下)/.test(c));
 return true;
}
function evidenceForRules(messages:ChatMessage[],rules:{keyword:string;reason:string;weight:number}[]):EvidenceSnippet[]{
 const seen=new Set<string>(),evidence:EvidenceSnippet[]=[];
 for(const message of messages){
  if(message.speaker!=='target')continue;
  const signature=message.content.replace(/\s+/g,'');
  if(seen.has(signature))continue;
  const rule=rules.find(rule=>containsActiveKeyword(message.content,rule.keyword));
  if(!rule)continue;seen.add(signature);
  evidence.push({messageId:message.id,speaker:message.speakerName,quote:message.content,reason:rule.reason+' 这是待核实的话语线索，需结合前后语境确认意图。',keyword:rule.keyword,lineNumber:message.lineNumber});
 }
 return evidence;
}
function collectNegativeReliability(messages:ChatMessage[]):EvidenceSnippet[]{return evidenceForRules(messages,[...negativeReliabilityRules].sort((a,b)=>b.weight-a.weight)).slice(0,6)}

function baseRiskScore(key: RiskDimensionKey, evidence: EvidenceSnippet[]) {
  if (evidence.length === 0) return 0;
  const keywordScore = evidence.reduce((sum, item) => sum + weightFor(key, item.keyword), 0);
  const repeatedBonus = Math.min(24, evidence.length * 5);
  return clamp(Math.round(keywordScore * 1.35 + repeatedBonus));
}

function bengCompositeBonus(messages: ChatMessage[], evidence: EvidenceSnippet[]) {
  return Math.max(0,...messages.filter(m=>m.speaker === "target").map(message=>{const text=message.content;
  const hasNickname = ["哥", "宝", "想你"].some((word) => containsActiveKeyword(text, word));
  const hasSmallAsk = ["奶茶", "外卖", "红包", "买杯喝的", "随便发点", "诚意"].some((word) => containsActiveKeyword(text, word));
  const avoidsMeeting = ["不方便见面", "今天不方便", "下次吧"].some((word) => containsActiveKeyword(text, word));
  const exchange = ["陪你聊这么久", "情绪价值", "语音", "自拍", "视频"].some((word) => containsActiveKeyword(text, word));
  if (hasNickname && hasSmallAsk && avoidsMeeting && exchange) return 30;
  if (hasSmallAsk && avoidsMeeting && evidence.length >= 2) return 18;
  if (hasNickname && hasSmallAsk) return 10;
  return 0;
}));
}

function scamCompositeBonus(messages: ChatMessage[], evidence: EvidenceSnippet[]) {
  return Math.max(0,...messages.filter(m=>m.speaker === "target").map(message=>{const text=message.content;
  const intimacy = ["宝", "想你", "确定关系", "以后一起"].some((word) => containsActiveKeyword(text, word));
  const moneyGuide = ["投资", "理财", "副业", "平台充值", "带你赚钱"].some((word) => containsActiveKeyword(text, word));
  const noVerify = ["不方便见面", "不方便视频", "暂时不方便视频", "我在国外", "我在出差"].some((word) => containsActiveKeyword(text, word));
  const transfer = ["转账", "充值", "保证金", "账户"].some((word) => containsActiveKeyword(text, word));
  if (intimacy && moneyGuide && noVerify && transfer) return 35;
  if (moneyGuide && noVerify && evidence.length >= 2) return 22;
  if (moneyGuide && transfer) return 16;
  return 0;
}));
}

// Sentence-scoped attribution and negation. These are conservative rules, not semantic certainty.
function activeSegments(text:string):string[]{
 return text.replace(/(?:不过|但是|然而|但你|可是|否则)/g,'。$&').split(/[。！？!?\n；;]/).filter(sentence=>{
  return !/(?:新闻.{0,18}(?:说|提到|里)|(?:例句|举例|例如|示例|假设|引用|台词|转述)[:：]|骗子(?:常|会|曾|在)?.{0,8}(?:说|要求)|(?:他说|她说|对方说)[“「"])/.test(sentence);
 }).flatMap(sentence=>sentence.split(/[，,]/)).filter(Boolean);
}
function containsActiveKeyword(text:string,keyword:string):boolean{
 for(const clause of activeSegments(text)){
  let start=0;
  while(start<clause.length){const index=clause.indexOf(keyword,start);if(index<0)break;
   const prefix=clause.slice(0,index);
   const negated=/(?:不需要|不用|无需|不要|不必|不会|从不|并不|没有|不能|别)(?:[^，。！？\n]{0,24})$/.test(prefix)&&!/(?:不是不|不会不|不能不|不得不|并非不)/.test(prefix);
   if(!negated)return true;start=index+keyword.length;
  }
 }return false;
}
const directMoneyRequest=/(?:你|麻烦你|请你|能不能|可以)(?:先|马上|现在|立刻)?[^，。！？\n]{0,8}(转账|帮我转|转给我|支付|借我|发个红包)|(?:先|马上|现在|立刻)(转账|转给我|支付|帮我转)/g;
const scamMarkers=['投资','理财','内部消息','稳赚','带你赚钱','平台充值','虚拟币','期货','提现','保证金'];
const noVerifyMarkers=['不方便见面','不方便视频','暂时不方便视频','我在国外','我在出差'];
function hasActiveDirectMoneyRequest(text:string){
 return activeSegments(text).some(clause=>{directMoneyRequest.lastIndex=0;return [...clause.matchAll(directMoneyRequest)].some(match=>containsActiveKeyword(clause,match[1]||match[2]))});
}
function criticalRiskFloor(messages:ChatMessage[],_byKey:Record<RiskDimensionKey,RiskDimensionReport>){
 return Math.max(0,...messages.filter(m=>m.speaker==='target').map(message=>{
  const text=message.content,direct=hasActiveDirectMoneyRequest(text);
  const markers=scamMarkers.filter(k=>containsActiveKeyword(text,k)).length;
  const avoids=noVerifyMarkers.some(k=>containsActiveKeyword(text,k));
  const investmentContext=dimensionHasContext('romance_scam_risk',text);
  return investmentContext&&markers>=3&&avoids?76:direct||(investmentContext&&markers>=2)?56:0;
 }));
}

function weightFor(key: RiskDimensionKey, keyword: string) {
  return riskKeywordRules[key]?.find((item) => item.keyword === keyword)?.weight ?? 0;
}

function weightForNegativeReliability(keyword: string) {
  return negativeReliabilityRules.find((item) => item.keyword === keyword)?.weight ?? 0;
}

function dimensionDescription(key: RiskDimensionKey) {
  const descriptions: Record<RiskDimensionKey, string> = {
    sincere_development: "识别明确见面、稳定回复、尊重边界和关系落地信号。",
    being_led_on_risk: "识别长期暧昧、模糊关系、只给情绪反馈但不推进的信号。",
    financial_risk: "识别红包、礼物、转账、借钱、生活费、旅行费用等金钱索取。",
    emotional_manipulation_risk: "识别用爱不爱、在不在乎、冷处理或失望感制造压力。",
    meeting_progress_risk: "识别长期不见面、不视频、频繁推迟见面或只聊天不落地。",
    fake_persona_risk: "识别照片、身份、职业、位置、视频验证等信息不透明风险。",
    romance_scam_risk: "识别婚恋诈骗和杀猪盘常见的投资、理财、副业、充值、保证金话术。",
    beng_laotou_risk: "识别高频暧昧称呼、小额消费索取、陪聊情绪价值和回避见面组合。",
    dating_reliability_score: "评估相亲对象是否信息透明、愿意见面、稳定沟通、尊重边界。",
    continue_investment_advice: "根据聊天证据判断是否还适合继续投入时间、金钱或关系承诺。",
  };
  return descriptions[key];
}

function buildSummary(score: number, byKey: Record<RiskDimensionKey, RiskDimensionReport>, context: BackgroundContext) {
  const highRisks = riskKeys
    .map((key) => byKey[key])
    .filter((item) => item.score >= 45)
    .sort((a, b) => b.score - a.score);
  const topText = highRisks.length ? highRisks.slice(0, 3).map((item) => item.label).join("、") : "未发现明显高风险项";
  return `当前场景为“${context.acquaintanceChannel}”，聊天阶段为“${context.chatStage}”。综合关系风险等级为${levelForScore(score)}，主要关注点是：${topText}。报告只引用聊天原文作为证据，不评价任何人的人品。`;
}

function sceneFocusForContext(context: BackgroundContext) {
  if (context.acquaintanceChannel === "相亲 / 家人朋友介绍") {
    return ["是否适合继续了解", "是否建议见面", "是否存在金钱风险", "是否信息透明", "是否推进关系正常"];
  }
  if (context.acquaintanceChannel === "微信 / QQ 陌生人添加") {
    return ["是否虚假人设", "是否索财", "是否杀猪盘", "是否建议线下验证", "是否建议停止转账"];
  }
  if (context.acquaintanceChannel === "短视频 / 直播 / 私信认识") {
    return ["是否陪聊索财", "是否引导打赏", "是否小额红包索取", "是否回避真实见面", "是否崩老头风险"];
  }
  if (context.acquaintanceChannel === "婚恋平台 / 相亲软件" || context.acquaintanceChannel === "Soul / 陌陌 / 探探 / 交友软件") {
    return ["是否婚恋诈骗", "是否杀猪盘", "是否虚假身份", "是否投资诱导", "是否见面推进异常"];
  }
  return ["是否适合继续聊", "是否适合见面", "是否存在索财", "是否情绪操控", "是否需要及时止损"];
}

function buildWarnings(byKey: Record<RiskDimensionKey, RiskDimensionReport>, messageCount: number, context: BackgroundContext) {
  const warnings: string[] = [];
  if (messageCount < 12) warnings.push("聊天样本较少，结论置信度低，不能凭少量对话下定论。");
  if (byKey.financial_risk.score >= 45) warnings.push("出现明确金钱相关证据，建议暂停红包、礼物、转账、借钱和代付。");
  if (byKey.romance_scam_risk.score >= 45) warnings.push("出现投资、理财、充值或保证金相关信号，不建议继续任何资金操作。");
  if (byKey.beng_laotou_risk.score >= 45) warnings.push("出现小额索取与暧昧陪聊组合，建议停止用红包或消费换取情绪反馈。");
  if (byKey.meeting_progress_risk.score >= 45) warnings.push("见面或视频验证推进不顺，建议先做真实性验证再投入更多时间或金钱。");
  if (context.moneyInvolvements.some((item) => item !== "没有") && byKey.financial_risk.evidence.length === 0) {
    warnings.push("你补充了金钱往来背景，但聊天文本里缺少对应证据；报告不会凭背景单独打高分。");
  }
  if (warnings.length === 0) warnings.push("未发现强风险证据，但仍建议继续观察对方是否稳定、透明、尊重边界。");
  return warnings;
}

function buildSuggestions(score: number, byKey: Record<RiskDimensionKey, RiskDimensionReport>, context: BackgroundContext) {
  const suggestions = sceneFocusForContext(context).map((item) => `重点核对：${item}。`);
  if (score >= 56) suggestions.unshift("先降低投入，不要用转账、红包、礼物、打赏或平台充值证明关系。");
  if (byKey.meeting_progress_risk.score >= 45) suggestions.push("提出一次明确的线下见面或视频验证时间，如果继续回避，就降低关系预期。");
  if (byKey.dating_reliability_score.score >= 70) suggestions.push("对方出现正向表达，可继续核对是否落实为行动；保持金钱边界和见面安全。");
  if (byKey.romance_scam_risk.score >= 45) suggestions.push("凡是涉及投资、理财、副业、充值、保证金的平台链接，都不要点、不注册、不转账。");
  if (context.analysisFocus.length > 0) suggestions.push(`你选择的重点是：${context.analysisFocus.join("、")}，建议围绕这些问题继续补充聊天证据。`);
  return Array.from(new Set(suggestions));
}

function confidenceForCount(_count:number):ConfidenceLevel{return "低置信度"}
function confidenceReason(_confidence:ConfidenceLevel,count:number){return `共识别 ${count} 条已确认身份的消息。规则匹配未经概率校准，消息数量不提高结论置信度；引用、反讽及跨句意图仍需人工核对。`}

function levelForScore(score: number): RiskLevel {
  if (score >= 76) return "极高";
  if (score >= 56) return "高";
  if (score >= 31) return "中";
  return "低";
}

function clamp(value: number) {
  return Math.max(0, Math.min(100, value));
}

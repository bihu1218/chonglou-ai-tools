export type ImportSource = "text" | "txt" | "csv" | "json" | "html" | "image";

export type Speaker = "self" | "target" | "uncertain";

export type SelfSide = "right" | "left" | "auto";

export type AcquaintanceChannel =
  | "相亲 / 家人朋友介绍"
  | "婚恋平台 / 相亲软件"
  | "微信 / QQ 陌生人添加"
  | "短视频 / 直播 / 私信认识"
  | "Soul / 陌陌 / 探探 / 交友软件"
  | "游戏 / 陪玩 / 社群认识"
  | "工作 / 客户 / 合作关系转暧昧"
  | "前任 / 复合"
  | "已经恋爱"
  | "其他 / 不确定";

export type Concern =
  | "对方是不是真心"
  | "是不是被吊着"
  | "是不是只想要红包 / 礼物 / 转账"
  | "是不是“崩老头”式陪聊索财"
  | "是不是婚恋诈骗 / 杀猪盘"
  | "是不是虚假人设 / 照片不真实"
  | "是否适合继续聊"
  | "是否适合见面"
  | "是否适合确定关系"
  | "是否建议继续花钱投入"
  | "是否存在情绪操控"
  | "是否存在长期不见面 / 不推进关系";

export type MoneyInvolvement =
  | "没有"
  | "红包"
  | "奶茶 / 外卖 / 小额消费"
  | "礼物"
  | "借钱"
  | "转账"
  | "机票 / 酒店 / 旅游费用"
  | "投资 / 理财 / 副业"
  | "直播打赏 / 陪聊付费"
  | "其他";

export type ChatStage =
  | "刚加好友，还没见面"
  | "聊了一段时间，但一直没见面"
  | "已经见过一次"
  | "已经多次见面"
  | "正在相亲了解"
  | "暧昧中但没确定关系"
  | "已经确定恋爱关系"
  | "对方已经提出要钱 / 礼物 / 投资"
  | "对方经常忽冷忽热"
  | "不确定";

export type AnalysisFocus =
  | "相亲对象靠不靠谱"
  | "陌生人加微信有没有风险"
  | "对方是否可能是婚恋诈骗"
  | "对方是否可能是杀猪盘"
  | "是否存在“崩老头”式陪聊索财"
  | "对方是否只要红包、礼物、转账"
  | "对方是否真心想发展关系"
  | "对方是否在吊着我"
  | "对方是否长期回避见面"
  | "对方是否情绪操控"
  | "是否应该继续投入时间"
  | "是否应该继续花钱"
  | "是否应该见面"
  | "是否应该确定关系"
  | "是否建议及时止损";

export interface BackgroundContext {
  selfSide: SelfSide;
  acquaintanceChannel: AcquaintanceChannel;
  concerns: Concern[];
  moneyInvolvements: MoneyInvolvement[];
  chatStage: ChatStage;
  analysisFocus: AnalysisFocus[];
  extraNote: string;
}

export interface UploadedImage {
  id: string;
  name: string;
  url: string;
  status: "等待识别" | "识别中" | "已识别" | "识别失败";
  text?: string;
  warning?: string;
  error?: string;
}

export interface ChatMessage {
  id: string;
  speaker: Speaker;
  speakerName: string;
  content: string;
  timestamp?: string;
  raw: string;
  lineNumber: number;
}

export interface ParseSummary {
  total: number;
  selfCount: number;
  targetCount: number;
  uncertainCount: number;
  moneySignals: number;
  meetingSignals: number;
  manipulationSignals: number;
  scamSignals: number;
  sourceTypes: ImportSource[];
}

export interface ParsedConversation {
  messages: ChatMessage[];
  summary: ParseSummary;
  rawText: string;
}

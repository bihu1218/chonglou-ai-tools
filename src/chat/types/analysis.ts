import type { BackgroundContext, ChatMessage, ParsedConversation } from "./chat";

export type RiskLevel = "低" | "中" | "高" | "极高";

export type ConfidenceLevel = "低置信度" | "中置信度" | "高置信度";

export type RiskDimensionKey =
  | "sincere_development"
  | "being_led_on_risk"
  | "financial_risk"
  | "emotional_manipulation_risk"
  | "meeting_progress_risk"
  | "fake_persona_risk"
  | "romance_scam_risk"
  | "beng_laotou_risk"
  | "dating_reliability_score"
  | "continue_investment_advice";

export interface EvidenceSnippet {
  messageId: string;
  speaker: string;
  quote: string;
  reason: string;
  keyword: string;
  lineNumber: number;
}

export interface RiskDimensionReport {
  key: RiskDimensionKey;
  label: string;
  score: number;
  description: string;
  evidence: EvidenceSnippet[];
  positive?: boolean;
}

export interface RiskReport {
  overallScore: number;
  overallLevel: RiskLevel;
  confidence: ConfidenceLevel;
  confidenceReason: string;
  dimensions: RiskDimensionReport[];
  evidenceMap: Record<RiskDimensionKey, EvidenceSnippet[]>;
  summary: string;
  sceneFocus: string[];
  warnings: string[];
  suggestions: string[];
  sampleWarning?: string;
  identityWarning?: string;
  messageCount: number;
  generatedAt: string;
}

export interface AnalysisInput {
  conversation: ParsedConversation;
  context: BackgroundContext;
}

export interface AnalysisPreview {
  messages: ChatMessage[];
  summaryRows: Array<{ label: string; value: string | number }>;
}

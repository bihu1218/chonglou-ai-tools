import { riskKeywordRules } from "../data/riskKeywords";
import type { ChatMessage, ImportSource, ParseSummary, ParsedConversation, SelfSide, Speaker } from "../types/chat";

const speakerPattern =
  /^(?:\[?(?<time>\d{1,2}:\d{2}(?::\d{2})?|\d{4}[-/]\d{1,2}[-/]\d{1,2}[^\]]*)\]?\s*)?(?<speaker>我|本人|自己|用户|对方|她|他|TA|ta|男|女|左侧|右侧|[^:：]{1,12})\s*[:：]\s*(?<content>.+)$/u;

const timeOnlyPattern = /^\[?(\d{1,2}:\d{2}(?::\d{2})?|\d{4}[-/]\d{1,2}[-/]\d{1,2})\]?$/u;

function normalizeLine(line: string) {
  return line.replace(/\u00a0/g, " ").trim();
}

function mapSpeaker(label: string, selfSide: SelfSide, speakerBook: Map<string, Speaker>): { speaker: Speaker; speakerName: string } {
  const clean = label.trim();
  if (["我", "本人", "自己", "用户"].includes(clean)) {
    return { speaker: "self", speakerName: "我" };
  }
  if (["对方", "她", "他", "TA", "ta"].includes(clean)) {
    return { speaker: "target", speakerName: "对方" };
  }
  if (clean === "右侧") {
    return { speaker: selfSide === "right" ? "self" : selfSide === "left" ? "target" : "uncertain", speakerName: clean };
  }
  if (clean === "左侧") {
    return { speaker: selfSide === "left" ? "self" : selfSide === "right" ? "target" : "uncertain", speakerName: clean };
  }

  const existed = speakerBook.get(clean);
  if (existed) return { speaker: existed, speakerName: clean };

  const next: Speaker = "uncertain";
  speakerBook.set(clean, next);
  return { speaker: next, speakerName: clean };
}

export function parseChatText(rawText: string, sourceTypes: ImportSource[] = ["text"], selfSide: SelfSide = "auto"): ParsedConversation {
  const normalized = rawText.replace(/\r\n/g, "\n").replace(/\r/g, "\n").trim();
  const messages: ChatMessage[] = [];
  const speakerBook = new Map<string, Speaker>();
  let pendingTime = "";

  normalized.split("\n").forEach((rawLine, index) => {
    const line = normalizeLine(rawLine);
    if (!line) return;
    if (timeOnlyPattern.test(line)) {
      pendingTime = line.replace(/^\[|\]$/g, "");
      return;
    }

    const match = line.match(speakerPattern);
    if (match?.groups?.content) {
      const mapped = mapSpeaker(match.groups.speaker, selfSide, speakerBook);
      messages.push({
        id: `message-${index}-${messages.length}`,
        speaker: mapped.speaker,
        speakerName: mapped.speakerName,
        content: match.groups.content.trim(),
        timestamp: match.groups.time || pendingTime || undefined,
        raw: line,
        lineNumber: index + 1,
      });
      pendingTime = "";
      return;
    }

    messages.push({
      id: `message-${index}-${messages.length}`,
      speaker: "uncertain",
      speakerName: "未确认",
      content: line,
      timestamp: pendingTime || undefined,
      raw: line,
      lineNumber: index + 1,
    });
    pendingTime = "";
  });

  return {
    messages,
    summary: buildParseSummary(messages, sourceTypes),
    rawText: normalized,
  };
}

export function buildParseSummary(messages: ChatMessage[], sourceTypes: ImportSource[]): ParseSummary {
  const text = messages.map((item) => item.content).join("\n");
  return {
    total: messages.length,
    selfCount: messages.filter((item) => item.speaker === "self").length,
    targetCount: messages.filter((item) => item.speaker === "target").length,
    uncertainCount: messages.filter((item) => item.speaker === "uncertain").length,
    moneySignals: countKeywords(text, riskKeywordRules.financial_risk.map((item) => item.keyword)),
    meetingSignals: countKeywords(text, riskKeywordRules.meeting_progress_risk.map((item) => item.keyword)),
    manipulationSignals: countKeywords(text, riskKeywordRules.emotional_manipulation_risk.map((item) => item.keyword)),
    scamSignals: countKeywords(text, riskKeywordRules.romance_scam_risk.map((item) => item.keyword)),
    sourceTypes: Array.from(new Set(sourceTypes)),
  };
}

function countKeywords(text: string, keywords: string[]) {
  return keywords.reduce((count, keyword) => count + (text.includes(keyword) ? 1 : 0), 0);
}

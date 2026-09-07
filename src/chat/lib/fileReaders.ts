import type { ImportSource } from "../types/chat";

export interface ReadFileResult {
  text: string;
  source: ImportSource;
  note: string;
}

export async function readChatFile(file: File): Promise<ReadFileResult> {
  const extension = file.name.split(".").pop()?.toLowerCase() || "";
  if(file.size>2*1024*1024)throw new Error("聊天文件不能超过2MB，请拆分后导入。");
  const raw = await file.text();

  if (extension === "txt") {
    return { text: raw, source: "txt", note: "聊天文件已读取" };
  }
  if (extension === "json") {
    return { text: jsonToChatText(raw), source: "json", note: "聊天文件已整理为可分析文本" };
  }
  if (extension === "csv") {
    return { text: csvToChatText(raw), source: "csv", note: "聊天文件已整理为可分析文本" };
  }
  if (extension === "html" || file.type === "text/html") {
    return { text: htmlToPlainText(raw), source: "html", note: "聊天网页文件已提取文字" };
  }

  throw new Error("当前支持 TXT、CSV、JSON、HTML 文件。其他格式请先导出或复制为聊天文字。");
}

function jsonToChatText(raw: string) {
  const payload = JSON.parse(raw) as unknown;
  const rows = Array.isArray(payload)
    ? payload
    : typeof payload === "object" && payload
      ? ((payload as { messages?: unknown; conversation?: unknown }).messages ?? (payload as { conversation?: unknown }).conversation)
      : null;

  if (!Array.isArray(rows)) {
    return JSON.stringify(payload, null, 2);
  }

  return rows
    .map((row) => {
      if (!row || typeof row !== "object") return "";
      const item = row as Record<string, unknown>;
      const speaker = String(item.speaker ?? item.role ?? item.name ?? "未知");
      const content = String(item.content ?? item.text ?? item.message ?? "");
      const time = item.time ?? item.timestamp;
      return `${time ? `[${String(time)}] ` : ""}${speaker}：${content}`;
    })
    .filter(Boolean)
    .join("\n");
}

function csvToChatText(raw: string) {
  const rows = parseCsv(raw);
  if (rows.length === 0) return "";
  const headers = rows[0].map((item) => item.trim().toLowerCase());
  const speakerIndex = findHeader(headers, ["speaker", "role", "name", "昵称", "发言人", "发送者"]);
  const contentIndex = findHeader(headers, ["content", "text", "message", "消息", "内容"]);
  const timeIndex = findHeader(headers, ["time", "timestamp", "时间"]);

  if (contentIndex >= 0) {
    return rows
      .slice(1)
      .map((row) => {
        const speaker = row[speakerIndex] || "未知";
        const content = row[contentIndex] || "";
        const time = row[timeIndex] || "";
        return content.trim() ? `${time ? `[${time}] ` : ""}${speaker}：${content}` : "";
      })
      .filter(Boolean)
      .join("\n");
  }

  return rows.map((row) => row.filter(Boolean).join("：")).join("\n");
}

function findHeader(headers: string[], candidates: string[]) {
  return headers.findIndex((header) => candidates.includes(header));
}

function parseCsv(raw: string) {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;

  for (let index = 0; index < raw.length; index += 1) {
    const char = raw[index];
    const next = raw[index + 1];
    if (char === '"' && quoted && next === '"') {
      cell += '"';
      index += 1;
    } else if (char === '"') {
      quoted = !quoted;
    } else if (char === "," && !quoted) {
      row.push(cell.trim());
      cell = "";
    } else if ((char === "\n" || char === "\r") && !quoted) {
      if (char === "\r" && next === "\n") index += 1;
      row.push(cell.trim());
      if (row.some(Boolean)) rows.push(row);
      row = [];
      cell = "";
    } else {
      cell += char;
    }
  }
  row.push(cell.trim());
  if (row.some(Boolean)) rows.push(row);
  return rows;
}

function htmlToPlainText(raw: string) {
  const doc = new DOMParser().parseFromString(raw, "text/html");
  doc.querySelectorAll("script,style,noscript").forEach((node) => node.remove());
  return (doc.body.textContent || doc.documentElement.textContent || "")
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .join("\n");
}

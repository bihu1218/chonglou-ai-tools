import type { EvidenceSnippet } from "../types/analysis";

interface EvidenceCardProps {
  evidence: EvidenceSnippet[];
}

export function EvidenceCard({ evidence }: EvidenceCardProps) {
  if (evidence.length === 0) {
    return <div className="rounded-2xl border border-emerald-100 bg-emerald-50 p-4 text-sm text-emerald-700">未发现可追溯证据。</div>;
  }

  return (
    <div className="space-y-3">
      {evidence.slice(0, 6).map((item) => (
        <blockquote key={`${item.messageId}-${item.keyword}`} className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
          <p className="text-sm leading-6 text-slate-900">“{item.quote}”</p>
          <footer className="mt-2 text-xs leading-5 text-slate-500">
            第 {item.lineNumber} 行 · {item.speaker} · 触发词：{item.keyword} · {item.reason}
          </footer>
        </blockquote>
      ))}
    </div>
  );
}

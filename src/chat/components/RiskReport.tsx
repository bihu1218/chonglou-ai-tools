import { AlertTriangle, ShieldCheck } from "lucide-react";
import type { ParsedConversation } from "../types/chat";
import type { RiskReport as RiskReportData } from "../types/analysis";
import { EvidenceCard } from "./EvidenceCard";

interface RiskReportProps {
  report: RiskReportData;
  parsed: ParsedConversation;
}

export function RiskReport({ report, parsed }: RiskReportProps) {
  return (
    <section className="space-y-6">
      <div className="rounded-[2rem] border border-blue-100 bg-white p-6 shadow-2xl shadow-blue-100/70">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div>
            <p className="text-sm font-medium text-blue-600">最终报告</p>
            <h2 className="mt-1 text-3xl font-semibold text-slate-950">综合判断：关系风险等级：{report.overallLevel}</h2>
            <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-500">{report.summary}</p>
          </div>
          <div className="rounded-3xl border border-slate-200 bg-slate-50 p-5 text-center">
            <p className="text-sm text-slate-500">规则风险分（0–100）</p>
            <p className="mt-1 text-4xl font-bold text-slate-950">{report.overallScore}</p>
          </div>
        </div>

        <div className="mt-6 grid gap-4 md:grid-cols-4">
          <MetricCard label="识别消息" value={`${report.messageCount} 条`} />
          <MetricCard label="置信度" value={report.confidence} />
          <MetricCard label="我的消息" value={`${parsed.summary.selfCount} 条`} />
          <MetricCard label="对方消息" value={`${parsed.summary.targetCount} 条`} />
        </div>
        {(report.sampleWarning || report.identityWarning) && (
          <div className="mt-5 space-y-3">
            {report.sampleWarning && <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">{report.sampleWarning}</div>}
            {report.identityWarning && <div className="rounded-2xl border border-blue-200 bg-blue-50 p-4 text-sm text-blue-800">{report.identityWarning}</div>}
          </div>
        )}
      </div>

      <section className="rounded-[1.5rem] border border-slate-200 bg-white p-5 shadow-lg shadow-slate-100">
        <h3 className="text-lg font-semibold text-slate-950">本次场景重点</h3>
        <div className="mt-3 flex flex-wrap gap-2">
          {report.sceneFocus.map((item) => (
            <span key={item} className="rounded-full border border-blue-100 bg-blue-50 px-3 py-1 text-sm font-medium text-blue-700">
              {item}
            </span>
          ))}
        </div>
      </section>

      <div className="grid gap-4 lg:grid-cols-2">
        {report.dimensions.map((dimension) => (
          <article key={dimension.key} className="rounded-[1.5rem] border border-slate-200 bg-white p-5 shadow-lg shadow-slate-100">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-lg font-semibold text-slate-950">{dimension.label}</h3>
                <p className="mt-1 text-sm leading-6 text-slate-500">{dimension.description}</p>
              </div>
              <div className={dimension.positive ? "rounded-full bg-emerald-50 px-3 py-1 text-lg font-bold text-emerald-700" : scorePillClass(dimension.score)}>
                {dimension.score}%
              </div>
            </div>
            <div className="mt-4">
              <EvidenceCard evidence={dimension.evidence} />
            </div>
          </article>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="rounded-[1.5rem] border border-amber-100 bg-white p-5 shadow-lg shadow-amber-100/60">
          <h3 className="flex items-center gap-2 text-lg font-semibold text-slate-950">
            <AlertTriangle className="h-5 w-5 text-amber-600" aria-hidden="true" />
            风险提醒
          </h3>
          <ul className="mt-4 space-y-2 text-sm leading-6 text-slate-600">
            {report.warnings.map((item) => (
              <li key={item}>• {item}</li>
            ))}
          </ul>
        </section>
        <section className="rounded-[1.5rem] border border-emerald-100 bg-white p-5 shadow-lg shadow-emerald-100/70">
          <h3 className="flex items-center gap-2 text-lg font-semibold text-slate-950">
            <ShieldCheck className="h-5 w-5 text-emerald-600" aria-hidden="true" />
            建议动作
          </h3>
          <ul className="mt-4 space-y-2 text-sm leading-6 text-slate-600">
            {report.suggestions.map((item) => (
              <li key={item}>• {item}</li>
            ))}
          </ul>
        </section>
      </div>

      <section className="rounded-[1.5rem] border border-slate-200 bg-slate-50 p-5 text-sm leading-6 text-slate-600">
        <strong className="text-slate-900">边界声明：</strong>
        本工具仅基于用户主动提供的聊天内容做行为风险分析，不评价人品，不做性别判断，不用于骚扰、攻击或公开羞辱他人。报告只作为辅助参考，不构成法律、心理或医学结论。
      </section>
    </section>
  );
}

function MetricCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
      <p className="text-sm text-slate-500">{label}</p>
      <p className="mt-2 text-2xl font-semibold text-slate-950">{value}</p>
    </div>
  );
}

function scorePillClass(score: number) {
  if (score >= 76) return "rounded-full bg-rose-50 px-3 py-1 text-lg font-bold text-rose-700";
  if (score >= 56) return "rounded-full bg-orange-50 px-3 py-1 text-lg font-bold text-orange-700";
  if (score >= 31) return "rounded-full bg-amber-50 px-3 py-1 text-lg font-bold text-amber-700";
  return "rounded-full bg-blue-50 px-3 py-1 text-lg font-bold text-blue-700";
}

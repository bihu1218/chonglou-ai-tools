import type { AnalysisFocus, BackgroundContext, ChatStage, Concern, MoneyInvolvement, AcquaintanceChannel, SelfSide } from "../types/chat";

interface IdentityConfirmPanelProps {
  value: BackgroundContext;
  disabled: boolean;
  onChange: (value: BackgroundContext) => void;
}

const selfSideOptions: Array<{ value: SelfSide; label: string }> = [
  { value: "right", label: "右侧发言是我（按原图位置确认）" },
  { value: "left", label: "左侧发言是我（按原图位置确认）" },
  { value: "auto", label: "不确定，稍后逐条确认" },
];

const acquaintanceOptions: AcquaintanceChannel[] = [
  "相亲 / 家人朋友介绍",
  "婚恋平台 / 相亲软件",
  "微信 / QQ 陌生人添加",
  "短视频 / 直播 / 私信认识",
  "Soul / 陌陌 / 探探 / 交友软件",
  "游戏 / 陪玩 / 社群认识",
  "工作 / 客户 / 合作关系转暧昧",
  "前任 / 复合",
  "已经恋爱",
  "其他 / 不确定",
];

const concernOptions: Concern[] = [
  "对方是不是真心",
  "是不是被吊着",
  "是不是只想要红包 / 礼物 / 转账",
  "是不是“崩老头”式陪聊索财",
  "是不是婚恋诈骗 / 杀猪盘",
  "是不是虚假人设 / 照片不真实",
  "是否适合继续聊",
  "是否适合见面",
  "是否适合确定关系",
  "是否建议继续花钱投入",
  "是否存在情绪操控",
  "是否存在长期不见面 / 不推进关系",
];

const moneyOptions: MoneyInvolvement[] = [
  "没有",
  "红包",
  "奶茶 / 外卖 / 小额消费",
  "礼物",
  "借钱",
  "转账",
  "机票 / 酒店 / 旅游费用",
  "投资 / 理财 / 副业",
  "直播打赏 / 陪聊付费",
  "其他",
];

const chatStageOptions: ChatStage[] = [
  "刚加好友，还没见面",
  "聊了一段时间，但一直没见面",
  "已经见过一次",
  "已经多次见面",
  "正在相亲了解",
  "暧昧中但没确定关系",
  "已经确定恋爱关系",
  "对方已经提出要钱 / 礼物 / 投资",
  "对方经常忽冷忽热",
  "不确定",
];

const focusOptions: AnalysisFocus[] = [
  "相亲对象靠不靠谱",
  "陌生人加微信有没有风险",
  "对方是否可能是婚恋诈骗",
  "对方是否可能是杀猪盘",
  "是否存在“崩老头”式陪聊索财",
  "对方是否只要红包、礼物、转账",
  "对方是否真心想发展关系",
  "对方是否在吊着我",
  "对方是否长期回避见面",
  "对方是否情绪操控",
  "是否应该继续投入时间",
  "是否应该继续花钱",
  "是否应该见面",
  "是否应该确定关系",
  "是否建议及时止损",
];

export function IdentityConfirmPanel({ value, disabled, onChange }: IdentityConfirmPanelProps) {
  function patch(next: Partial<BackgroundContext>) {
    onChange({ ...value, ...next });
  }

  return (
    <section className="rounded-[2rem] border border-slate-200 bg-white p-6 shadow-xl shadow-slate-100">
      <p className="text-sm font-medium text-violet-600">补充信息：确认聊天背景</p>
      <h2 className="mt-1 text-2xl font-semibold text-slate-950">请确认哪一边是你</h2>
      <p className="mt-2 text-sm leading-6 text-slate-500">
        微信聊天截图里，一般右侧绿色气泡是自己，左侧灰色气泡是对方。如果截图来自其他软件，可以手动调整。
      </p>

      <SingleChoiceGrid
        value={value.selfSide}
        options={selfSideOptions}
        disabled={disabled}
        onChange={(next) => patch({ selfSide: next as SelfSide })}
      />

      <div className="mt-6 grid gap-6 xl:grid-cols-3">
        <section>
          <h3 className="text-base font-semibold text-slate-950">你们是怎么认识的？</h3>
          <SingleChoiceGrid
            value={value.acquaintanceChannel}
            options={acquaintanceOptions.map((item) => ({ value: item, label: item }))}
            disabled={disabled}
            onChange={(next) => patch({ acquaintanceChannel: next as AcquaintanceChannel })}
          />
        </section>

        <section>
          <h3 className="text-base font-semibold text-slate-950">你现在最担心什么？</h3>
          <MultiChoiceGrid
            values={value.concerns}
            options={concernOptions}
            disabled={disabled}
            onChange={(next) => patch({ concerns: next as Concern[] })}
          />
        </section>

        <section>
          <h3 className="text-base font-semibold text-slate-950">目前有没有发生金钱往来？</h3>
          <MultiChoiceGrid
            values={value.moneyInvolvements}
            options={moneyOptions}
            disabled={disabled}
            onChange={(next) => patch({ moneyInvolvements: next as MoneyInvolvement[] })}
          />
        </section>
      </div>

      <section className="mt-6">
        <h3 className="text-base font-semibold text-slate-950">你们现在聊到哪一步了？</h3>
        <SingleChoiceGrid
          value={value.chatStage}
          options={chatStageOptions.map((item) => ({ value: item, label: item }))}
          disabled={disabled}
          onChange={(next) => patch({ chatStage: next as ChatStage })}
        />
      </section>

      <section className="mt-6">
        <h3 className="text-base font-semibold text-slate-950">你希望系统重点帮你看什么？</h3>
        <MultiChoiceGrid
          values={value.analysisFocus}
          options={focusOptions}
          disabled={disabled}
          onChange={(next) => patch({ analysisFocus: next as AnalysisFocus[] })}
        />
      </section>

      <label className="mt-6 block">
        <span className="text-sm font-semibold text-slate-700">还有什么背景想补充？</span>
        <textarea
          value={value.extraNote}
          disabled={disabled}
          onChange={(event) => patch({ extraNote: event.target.value })}
          placeholder="比如：认识两周、还没见面、对方多次说手头紧、最近突然变冷淡。"
          className="mt-2 min-h-24 w-full rounded-2xl border border-slate-200 bg-slate-50 p-3 text-sm leading-6 text-slate-900 outline-none focus:border-violet-400 focus:ring-4 focus:ring-violet-100 disabled:opacity-70"
        />
      </label>
    </section>
  );
}

function SingleChoiceGrid({
  value,
  options,
  disabled,
  onChange,
}: {
  value: string;
  options: Array<{ value: string; label: string }>;
  disabled: boolean;
  onChange: (value: string) => void;
}) {
  return (
    <div className="mt-3 grid gap-2 sm:grid-cols-2">
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          disabled={disabled}
          onClick={() => onChange(option.value)}
          className={
            value === option.value
              ? "rounded-2xl border border-blue-300 bg-blue-50 px-4 py-3 text-left text-sm font-semibold text-blue-800 shadow-sm"
              : "rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-left text-sm font-medium text-slate-700 hover:border-blue-200 hover:bg-blue-50 disabled:opacity-60"
          }
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

function MultiChoiceGrid({
  values,
  options,
  disabled,
  onChange,
}: {
  values: string[];
  options: string[];
  disabled: boolean;
  onChange: (values: string[]) => void;
}) {
  function toggle(option: string) {
    if (values.includes(option)) {
      onChange(values.filter((item) => item !== option));
    } else {
      onChange([...values, option]);
    }
  }

  return (
    <div className="mt-3 grid gap-2">
      {options.map((option) => {
        const selected = values.includes(option);
        return (
          <button
            key={option}
            type="button"
            disabled={disabled}
            onClick={() => toggle(option)}
            className={
              selected
                ? "rounded-2xl border border-violet-300 bg-violet-50 px-4 py-3 text-left text-sm font-semibold text-violet-800 shadow-sm"
                : "rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-left text-sm font-medium text-slate-700 hover:border-violet-200 hover:bg-violet-50 disabled:opacity-60"
            }
          >
            {option}
          </button>
        );
      })}
    </div>
  );
}

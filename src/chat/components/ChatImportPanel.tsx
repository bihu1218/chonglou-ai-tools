import { ClipboardPaste, FileUp, ImagePlus, Images, Trash2 } from "lucide-react";
import type { ClipboardEvent, DragEvent, MouseEvent, ReactNode } from "react";
import type { UploadedImage } from "../types/chat";

interface ChatImportPanelProps {
  textValue: string;
  images: UploadedImage[];
  imagePanelOpen: boolean;
  isBusy: boolean;
  importNotes: string[];
  onTextChange: (value: string) => void;
  onTextFileSelect: (files: FileList | null) => void;
  onImageSelect: (files: FileList | File[]) => void;
  onImageRemove: (id: string) => void;
  onToggleImagePanel: () => void;
}

export function ChatImportPanel({
  textValue,
  images,
  imagePanelOpen,
  isBusy,
  importNotes,
  onTextChange,
  onTextFileSelect,
  onImageSelect,
  onImageRemove,
  onToggleImagePanel,
}: ChatImportPanelProps) {
  function handleDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    const files = Array.from(event.dataTransfer.files);
    const imageFiles = files.filter((file) => file.type.startsWith("image/"));
    const textFiles = files.filter((file) => !file.type.startsWith("image/"));
    if (imageFiles.length) onImageSelect(imageFiles);
    if (textFiles.length) {
      const transfer = new DataTransfer();
      textFiles.forEach((file) => transfer.items.add(file));
      onTextFileSelect(transfer.files);
    }
  }

  function handlePaste(event: ClipboardEvent<HTMLTextAreaElement | HTMLDivElement>) {
    const imageFiles = Array.from(event.clipboardData.files).filter((file) => file.type.startsWith("image/"));
    if (imageFiles.length) onImageSelect(imageFiles);
  }

  function resetInput(event: MouseEvent<HTMLInputElement>) {
    event.currentTarget.value = "";
  }

  return (
    <section className="rounded-[2rem] border border-blue-100 bg-white p-6 shadow-2xl shadow-blue-100/70">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <p className="text-sm font-medium text-blue-600">第一步：上传聊天记录</p>
          <h2 className="mt-1 text-2xl font-semibold text-slate-950">选择一种导入方式</h2>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">
            建议优先上传微信聊天截图或长截图。系统只分析你主动提供的聊天内容，不读取设备、账号或聊天数据库。
          </p>
        </div>
      </div>

      <div className="mt-5 grid gap-3 md:grid-cols-4">
        <ImportButton
          icon={<ImagePlus className="h-5 w-5" aria-hidden="true" />}
          title="上传聊天截图"
          desc="适合微信、QQ、陌陌、Soul、探探等聊天截图"
          accept="image/jpeg,image/png,image/webp"
          multiple
          disabled={isBusy}
          onClick={resetInput}
          onFiles={(files) => files && onImageSelect(files)}
        />
        <ImportButton
          icon={<Images className="h-5 w-5" aria-hidden="true" />}
          title="上传长截图"
          desc="适合一次上传完整聊天过程"
          accept="image/jpeg,image/png,image/webp"
          multiple
          disabled={isBusy}
          onClick={resetInput}
          onFiles={(files) => files && onImageSelect(files)}
        />
        <button
          type="button"
          disabled={isBusy}
          onClick={() => document.getElementById("chat-textarea")?.focus()}
          className="rounded-3xl border border-slate-200 bg-slate-50 p-4 text-left transition hover:border-blue-300 hover:bg-blue-50 disabled:opacity-60"
        >
          <ClipboardPaste className="mb-3 h-5 w-5 text-blue-600" aria-hidden="true" />
          <div className="font-semibold text-slate-950">粘贴聊天文字</div>
          <p className="mt-1 text-sm leading-5 text-slate-500">复制聊天内容后直接粘贴</p>
        </button>
        <ImportButton
          icon={<FileUp className="h-5 w-5" aria-hidden="true" />}
          title="导入聊天文件"
          desc="支持 TXT、CSV、JSON、HTML 等文件，适合高级用户"
          accept=".txt,.csv,.json,.html,text/plain,text/csv,application/json,text/html"
          disabled={isBusy}
          onClick={resetInput}
          onFiles={onTextFileSelect}
        />
      </div>

      <div
        className="mt-6 rounded-[1.5rem] border border-dashed border-blue-300 bg-gradient-to-br from-blue-50 via-white to-violet-50 p-4"
        onDragOver={(event) => event.preventDefault()}
        onDrop={handleDrop}
        onPaste={handlePaste}
      >
        <textarea
          id="chat-textarea"
          value={textValue}
          disabled={isBusy}
          onPaste={handlePaste}
          onChange={(event) => onTextChange(event.target.value)}
          placeholder={"也可以直接粘贴聊天文字，例如：\n我：你今天方便见面吗？\n对方：今天不方便，下次吧\n对方：你先发个红包，我看看你的诚意"}
          className="min-h-64 w-full rounded-2xl border border-slate-200 bg-white/90 p-4 text-base leading-7 text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-blue-400 focus:ring-4 focus:ring-blue-100 disabled:opacity-70"
        />
        <div className="mt-3 flex items-center gap-2 text-sm text-slate-500">
          <ClipboardPaste className="h-4 w-4 text-blue-500" aria-hidden="true" />
          如果图片识别后无法判断双方身份，请在第二步手动确认哪一边是你。
        </div>
      </div>

      <div className="mt-5 rounded-2xl border border-slate-200 bg-slate-50 p-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="font-semibold text-slate-950">已上传的聊天截图</h3>
            <p className="mt-1 text-sm text-slate-500">已添加 {images.length} 张。截图识别后会自动追加到上方聊天文字中。</p>
          </div>
          <button type="button" onClick={onToggleImagePanel} className="rounded-full border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:border-blue-300">
            {imagePanelOpen ? "收起截图" : "展开截图"}
          </button>
        </div>
        {imagePanelOpen && (
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {images.length === 0 && (
              <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-5 text-sm text-slate-500">
                还没有上传截图。你可以上传微信聊天截图或长截图。
              </div>
            )}
            {images.map((image) => (
              <article key={image.id} className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
                <button type="button" className="block w-full bg-slate-100" onClick={() => window.open(image.url, "_blank", "noopener,noreferrer")}>
                  <img src={image.url} alt={image.name} className="h-40 w-full object-contain" />
                </button>
                <div className="space-y-2 p-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="line-clamp-1 text-sm font-semibold text-slate-900">{image.name}</p>
                      <p className={image.status === "识别失败" ? "text-xs text-rose-600" : "text-xs text-slate-500"}>{image.error || image.warning || image.status}</p>
                    </div>
                    <button type="button" onClick={() => onImageRemove(image.id)} className="rounded-full border border-slate-200 p-2 text-slate-500 hover:border-rose-200 hover:text-rose-600" aria-label={`删除 ${image.name}`}>
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                  {image.text && <p className="line-clamp-3 rounded-xl bg-slate-50 p-2 text-xs leading-5 text-slate-600">{image.text}</p>}
                </div>
              </article>
            ))}
          </div>
        )}
      </div>

      {importNotes.length > 0 && (
        <div className="mt-4 space-y-2">
          {importNotes.map((note) => (
            <div key={note} className="rounded-2xl border border-blue-100 bg-blue-50 px-4 py-3 text-sm text-blue-800">
              {note}
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

function ImportButton({
  icon,
  title,
  desc,
  accept,
  multiple,
  disabled,
  onClick,
  onFiles,
}: {
  icon: ReactNode;
  title: string;
  desc: string;
  accept: string;
  multiple?: boolean;
  disabled: boolean;
  onClick: (event: MouseEvent<HTMLInputElement>) => void;
  onFiles: (files: FileList | null) => void;
}) {
  return (
    <label className="cursor-pointer rounded-3xl border border-slate-200 bg-slate-50 p-4 transition hover:border-blue-300 hover:bg-blue-50">
      <div className="mb-3 text-blue-600">{icon}</div>
      <div className="font-semibold text-slate-950">{title}</div>
      <p className="mt-1 text-sm leading-5 text-slate-500">{desc}</p>
      <input
        type="file"
        className="hidden"
        accept={accept}
        multiple={multiple}
        disabled={disabled}
        onClick={onClick}
        onChange={(event) => onFiles(event.target.files)}
      />
    </label>
  );
}

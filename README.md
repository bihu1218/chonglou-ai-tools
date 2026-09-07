# 崇楼工具

两个可独立打开的静态网页。无需 Python、API Key 或个人电脑后台服务。

- 首页：`/chonglou-ai-tools/`
- 聊天证据：`/chonglou-ai-tools/chat/`
- 家居空间：`/chonglou-ai-tools/home/`

## 使用

**聊天证据分析**：粘贴文字，或导入 TXT / CSV / JSON / HTML，或上传聊天截图。校对文字后逐条确认“我 / 对方 / 未知”，再生成带原文行号的规则报告。未知身份不会作为对方风险证据。可复制或导出结果。规则分不是诈骗概率、人格评价或真实性定论。

截图在浏览器 Worker 内使用 Tesseract.js 7.0.0 / WASM 识别。首次需下载约 1.72 MB 的压缩中文模型，以及约 3.9 MB 的适用引擎脚本；后续缓存是否保留由浏览器决定。界面显示实际阶段与耗时，可取消；单阶段 120 秒、全流程 180 秒超时后终止 Worker。OCR 可能漏字，请核对数字、否定词和身份。不支持 Worker、WASM 或图片解码时，改用文字导入。

**家居空间工作室**：拖动 3D 房间或使用方向键、默认 / 侧面 / 俯视按钮调整视角；选择门、窗、家具、动线可高亮示意对象。示意房间有实际 CSS 透视与立体家具，**不是照片重建**，位置和尺寸不代表真实房间。无需 WebGL / WebGPU；CSS 3D 不受支持时使用平面示意。

照片自动识别在本发布版**未启用**。照片观察路线提供本地预览、手动填写、更正、明确确认和观察清单下载。换图或修改观察会使旧确认与结果失效；看不清可留空。表单路线按填写内容匹配固定建议模板，未识别照片、未测量空间，不展示模板分数。传统文化内容仅供参考，不保证健康、财运或其他结果。

## 隐私与运行条件

聊天文字、图片和报告在当前页面处理，不向分析服务器上传；本站没有分析后端、埋点或云端账户。刷新页面后输入与结果清空，需要保留时主动下载。OCR 中文模型缓存在浏览器 IndexedDB 中；模型缓存不包含用户图片或聊天。

页面与引擎脚本由 GitHub Pages 提供，中文模型由 jsDelivr 提供。访问这些服务会产生正常网络连接，服务商可见 IP 等请求元数据。首次 OCR 需允许访问该 CDN；若网络失败，可重试或直接粘贴文字。其他纯文本、表单分析不需要模型下载。离线启动未提供 PWA 保证。

建议使用支持 ES2022、Worker、WASM 和 CSS 3D 的现代浏览器。提供小屏布局、键盘焦点与减少动画设置，但不据此声称所有设备均已实测。

## 构建与发布

使用 Node.js 24 或更高版本。依赖版本由 `package-lock.json` 固定。

```sh
npm ci
npm test
npm run build
```

构建输出为 `docs/`，含首页、`chat/index.html`、`home/index.html`、脚本、样式和 OCR 引擎。Vite `base` 固定为 `/chonglou-ai-tools/`。GitHub Pages 使用 **Deploy from a branch → main → /docs**。提交源码和 `docs/` 即可；这里没有自动发布脚本。仓库名若变化，需修改 `base` 后重新构建。不要直接双击 HTML 文件来代替 HTTP / HTTPS 访问。

发布后的入口应为：

- `https://bihu1218.github.io/chonglou-ai-tools/`
- `https://bihu1218.github.io/chonglou-ai-tools/chat/`
- `https://bihu1218.github.io/chonglou-ai-tools/home/`

以上是部署目标地址，仓库存在或构建成功不等于网站已上线。

## 验证边界

公开测试使用合成文字与模拟 Worker，覆盖身份保留、否定语句、证据行号、文件读取、照片确认和 OCR 取消 / 错误 / 超时。它们不是浏览器端到端测试。另已通过官方 Node Worker 的真实中文 WASM 引擎合成样本检查；Node 耗时不代表浏览器或首次网络加载速度。

当前自动化浏览器通道不可用，尚缺真实浏览器对桌面 / 手机布局、截图 OCR 全流程、旋转交互和下载按钮的人工或受支持通道验收。没有将静态检查或 Node 测试称为浏览器验收。

## 第三方来源

引擎和组件归属见 [THIRD_PARTY_NOTICES.md](./THIRD_PARTY_NOTICES.md)，许可原文在 `licenses/`。源码中自有部分未附加新的宽泛开源授权。发布包不含账户凭据、个人聊天、用户照片、模型缓存或内部控制记录。

参考：[GitHub Pages 静态站点说明](https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages)、[Tesseract.js 路径与模型加载说明](https://github.com/naptha/tesseract.js/blob/master/docs/local-installation.md)。

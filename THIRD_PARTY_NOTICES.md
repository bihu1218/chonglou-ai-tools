# 第三方归属与许可

以下文件保持上游内容；仅应用代码和样式由本项目组织。

| 组件 | 固定版本 | 上游声明 | 使用 |
| --- | --- | --- | --- |
| React / React DOM | 19.2.7 | MIT | 界面 |
| scheduler | 0.27.0 | MIT | React 运行依赖 |
| lucide-react | 1.22.0 | ISC，部分图标 MIT，见原文 | 聊天页图标 |
| Tesseract.js | 7.0.0 | Apache-2.0 | `public/ocr/worker.min.js` |
| tesseract.js-core | 7.0.0 | Apache-2.0 | 六种 WASM 引擎脚本 |
| bmp-js | 0.1.0 | MIT | OCR Worker 依赖 |
| idb-keyval | 6.2.6 | Apache-2.0 | 模型缓存 |
| is-url | 1.2.4 | MIT | OCR Worker 依赖；包中许可声明在 README |
| regenerator-runtime | 0.13.11 | MIT | OCR Worker 依赖 |
| wasm-feature-detect | 1.8.0 | Apache-2.0 | 浏览器引擎选择 |
| zlibjs | 0.3.1 | MIT | 语言包解压 |
| @tesseract.js-data/chi_sim | 1.0.0 | 包元数据声明 MIT | 运行时从 CDN 下载，不打包模型 |

对应原文在 `licenses/`；Worker 的上游提取许可另保留为 `public/ocr/worker.min.js.LICENSE.txt`。`docs/ocr/` 是这些未修改静态资源的构建副本。未复制上游 source map，也没有新增外部脚本执行入口。

- [Tesseract.js](https://github.com/naptha/tesseract.js)
- [Tesseract.js-core](https://github.com/naptha/tesseract.js-core)
- [中文数据包元数据](https://cdn.jsdelivr.net/npm/@tesseract.js-data/chi_sim@1.0.0/package.json)
- 固定语言路径：`https://cdn.jsdelivr.net/npm/@tesseract.js-data/chi_sim@1.0.0/4.0.0_best_int/chi_sim.traineddata.gz`
- 中文模型压缩文件为 1,718,768 字节，解压后为 2,471,033 字节。首次下载大小不包括引擎和网页资源。

Vite、TypeScript、Tailwind CSS、PostCSS、Autoprefixer 与 React 编译插件为构建依赖，版本及完整解析结果记录在 `package-lock.json`；不在网页运行时向外下载它们。


## 本轮家居照片识别发行

- Transformers.js 3.8.1：Apache-2.0，官方完整browser bundle原字节，仅文件更名。
- DETR：原模型 facebook/detr-resnet-50（Facebook），Apache-2.0；Xenova ONNX量化转换固定revision `8be7ab59ff663484ee9ba2e8d8f267330d5ad03e`。
- ONNX Runtime Web `1.22.0-dev.20250409-89f8206ba4`：MIT；匹配JSEP WASM及依赖声明取自该revision。
- @huggingface/jinja、protobufjs、flatbuffers 等随browser bundle的许可，以及ORT第三方声明，完整保留在 `public/vision/licenses/`，并复制到 `docs/vision/licenses/`。
- 模型配置、权重、browser bundle和WASM文件哈希及大小见 `public/vision/MODEL_PROVENANCE.json`；这些资产未经修改（仅bundle更名）。
- SmolVLM与OWL-ViT研究权重、公开样本图片均未纳入发行。卧室样本作者IFERREIRO、CC BY-SA3.0，仅在本机评估，源图保存在D盘角色缓存。

## 2026-09-08 已确认界面的本地实现

- Three.js 0.180.0：MIT；实际 WebGL、OrbitControls 和 RoundedBoxGeometry，用于交互式房间。许可原文见 `licenses/three-approved-ui.txt`。
- Phosphor Icons React 2.1.10：MIT；两页统一图标。许可原文见 `licenses/react-approved-ui.txt`。旧 Lucide 归属保留供历史源文件追溯。
- Noto Serif SC：SIL Open Font License 1.1；从 Google Fonts 官方接口取得的 20,208 字节标题字符子集，自托管。许可见 `licenses/noto-serif-sc-OFL.txt`。非子集字符使用系统宋体后备。
- `public/materials/wood.jpg`、`linen.jpg`、`plaster.jpg`、`bedding.jpg`：由控制任务通过 imagegen 为本项目生成的原创材质，各为 1024 × 1024 JPEG；不是第三方 CC0 图片。完整生成原件保留，来源、处理和哈希位于控制根的 `APPROVED_UI_MATERIALS.json`。
- 房间模型为项目代码按实际布局对象创建的网格；床品和附属陈设是原创示意装饰，不是照片识别结果。没有将整张认可效果图当作房间背景或交互替身。

床品专用纹理 `bedding.jpg` 只用于被套和枕套，单次UV铺展，原窗帘与毯子继续使用细织物；没有新增模型或更换三维网格。

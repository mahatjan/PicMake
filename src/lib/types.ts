/** 核心类型定义 */

/** 内置预设模型 */
export type PresetModelId = "flare" | "sunburst" | "gpt2" | "gpt26";
/** 模型 id：预设 id，或用户自己填的模型 ID（请求体里原样发送） */
export type ModelId = PresetModelId | (string & {});
export type Quality = "low" | "medium" | "high" | "xhigh" | "max";
export type Background = "auto" | "transparent" | "opaque";
export type InputFidelity = "low" | "high";
/** 保真度选择：auto = 不发送 input_fidelity（部分中转拒绝该参数） */
export type FidelityChoice = "auto" | InputFidelity;
export type OutputFormat = "png" | "jpeg" | "webp" | "gif";

export const DEFAULT_GIF_FRAMES = 32;
export const DEFAULT_GIF_FRAME_DURATION = 50;

export interface ApiConfig {
  baseUrl: string;
  apiKey: string;
  /** 默认开启；关闭时不自动追加 /v1。 */
  appendV1?: boolean;
  /** 默认启用；关闭时省略 stream 与 partial_images，兼容不支持流式的服务商。 */
  streamEnabled?: boolean;
}

export const MODEL_NAMES: Record<PresetModelId, string> = {
  flare: "gpt-image-2.5-flare",
  sunburst: "gpt-image-2.5-sunburst",
  gpt2: "gpt-image-2",
  gpt26: "gpt-image-2.6",
};

/** 是否内置预设模型 */
export const isPresetModel = (id: string): id is PresetModelId =>
  Object.hasOwn(MODEL_NAMES, id);

/** 请求体里的模型名：预设映射到官方名字，自定义模型原样发送 */
export const modelApiName = (model: ModelId): string =>
  isPresetModel(model) ? MODEL_NAMES[model] : model;

/** 用户自定义模型：id 是发给 API 的模型名，name 是可选的显示名（留空时显示 id） */
export interface CustomModel {
  id: string;
  name: string;
}

/** 具体像素尺寸 */
export type PixelSize = { w: number; h: number };

/** 尺寸：'auto' 或具体宽高 */
export type SizeSpec = PixelSize | "auto";

export interface GenParams {
  model: ModelId;
  prompt: string;
  size: SizeSpec;
  quality: Quality;
  /** 产品上限 4 */
  n: number;
  background: Background;
  outputFormat: OutputFormat;
  /** 仅 GIF 输出使用；时长单位为毫秒。旧记录缺省使用默认值。 */
  frames?: number;
  frameDuration?: number;
  /** 多尺寸（2026-10-13）：提交时所选的 2–4 个尺寸，按比例 chip 顺序，每个尺寸单独一个请求。
   *  存在时 n = 1；size 取 sizes[0] 只为保持字段合法，展示与复用不得据此推断尺寸。
   *  单尺寸记录与旧记录没有这个字段 */
  sizes?: PixelSize[];
}

/** 有序输入来源；本地文件没有 generationId。 */
export interface InputSource {
  imageId: string;
  generationId?: string;
  name?: string;
}

export interface InputImage extends InputSource {
  /** 仅上传草稿持有原图，历史作品在提交时读取。 */
  upload?: import("../db/schema").ImageRow;
}

export interface EditDraft {
  inputs: InputImage[];
  inputFidelity: FidelityChoice;
  /** 已确认的局部重绘附件：底图恒为 inputs[0] */
  inpaint?: InpaintDraft;
}

export interface EditSubmission {
  sources: { source: InputSource; image: import("../db/schema").ImageRow }[];
  inputFidelity: FidelityChoice;
  /** 提交快照中的 mask：仅 multipart 追加 mask 部件，不进入 sources */
  inpaint?: {
    maskImage: MaskImage;
    original?: {
      source: InputSource;
      image: import("../db/schema").ImageRow;
    };
  };
}

/** 草图：可重放的绘制命令文档，随 ImageRow 持久化 */

export interface SketchPoint {
  x: number;
  y: number;
}

/** 一笔 = 一次完整拖动或一次单击（圆点）；橡皮忽略颜色 */
export interface SketchStroke {
  type: "stroke";
  tool: "pen" | "eraser";
  color?: string;
  width: number;
  points: SketchPoint[];
}

export interface SketchClear {
  type: "clear";
}

/** 形状种类；line 与 arrow 无填充 */
export type SketchShapeKind = "rect" | "ellipse" | "line" | "arrow";

/** rect 与 ellipse 的空心 / 实心 */
export type SketchFill = "none" | "solid";

/** 一个形状 = 一次完整拖动（起终点为逻辑画布坐标，几何在提交前已定稿） */
export interface SketchShape {
  type: "shape";
  shape: SketchShapeKind;
  fill: SketchFill;
  color: string;
  width: number;
  from: SketchPoint;
  to: SketchPoint;
}

/** 单行文字；锚点为逻辑画布坐标中的字母基线，字体固定为 sans-serif。 */
export interface SketchText {
  type: "text";
  content: string;
  x: number;
  y: number;
  color: string;
  fontSize: number;
}

/** 通过原始文字命令下标定位，保留每次调整以支持撤销重做。 */
export interface SketchTextTransform {
  type: "text-transform";
  target: number;
  x: number;
  y: number;
  fontSize: number;
}

export type SketchCommand =
  SketchStroke | SketchShape | SketchClear | SketchText | SketchTextTransform;

export interface SketchDocument {
  version: 1;
  width: number;
  height: number;
  commands: SketchCommand[];
}

export const MAX_INPUT_IMAGES = 16;
export const MAX_INPUT_BYTES = 50 * 1024 * 1024;

/** 局部重绘 */

/** 一笔 = 一次完整拖动或一次单击（圆点）；画笔扩大覆盖，擦除减少覆盖。
 *  width 为底图像素单位的笔刷直径，缩放不改变已有笔宽。
 *  逐字段声明而非从 SketchStroke 派生：选区只认笔触，形状命令结构上就进不来。 */
export interface MaskStroke {
  type: "stroke";
  tool: "pen" | "eraser";
  width: number;
  points: SketchPoint[];
}

/** 只含笔触与清空；草图专属的形状命令不属于选区 */
export type MaskCommand = MaskStroke | SketchClear;

/** 绑定实际请求底图的选区文档（baseImageId ≠ 方向归一前的原文件） */
export interface MaskDocument extends Omit<SketchDocument, "commands"> {
  baseImageId: string;
  commands: MaskCommand[];
}

/** mask 资源行：PNG Blob + 可重放文档，宽高取底图尺寸 */
export type MaskImage = import("../db/schema").ImageRow & {
  mask: MaskDocument;
};

/** 局部重绘的发起入口：结果图、草稿中的图、重开已确认选区 */
export type InpaintEntry = "result" | "draft-input" | "reedit";

/** 创作草稿 / 提交快照共用的局部重绘附件 */
export interface InpaintDraft {
  mask: MaskImage;
  /** 仅发生 EXIF 方向归一化时存在 */
  original?: {
    source: InputSource;
    image: import("../db/schema").ImageRow;
  };
}

/** 存在即表示该记录是局部重绘 */
export interface InpaintHistory {
  maskImageId: string;
  originalSource?: InputSource;
}

/** 草稿校验错误码（非异常）；界面文案见 i18n 资源 inpaint.issue.* */
export type InpaintIssue =
  | "empty-mask"
  | "invalid-mask"
  | "pixel-limit"
  | "ratio-limit"
  | "unsupported-orientation"
  | "canvas-failed"
  | "mask-too-large";

export interface ImageRequestResult {
  images: string[];
  /** 请求级原始 usage（原样保存，不做费用展示） */
  usage: Record<string, unknown> | null;
}

export type ApiErrorKind =
  | "invalid-image"
  | "image-too-large"
  | "too-many-images"
  | "source-unavailable"
  | "save-failed"
  | "history-unavailable" // 本地历史读取失败（liveQuery 出错）
  | "auth" // 401：Key 无效
  | "org-unverified" // 403：组织未完成资格验证
  | "rate-limit" // 429
  | "content-policy" // 内容政策拦截
  | "server" // 5xx
  | "network"
  | "unknown";

/** 客户端自己产生的错误细节（服务端原文放 ApiError.message，不翻译）；界面文案见 i18n 资源 errors.detail.* */
export const API_ERROR_DETAIL_CODES = [
  "key-invalid",
  "org-unverified",
  "rate-limit",
  "blocked",
  "server-error",
  "request-failed", // 其他状态码，参数 status
  "generation-failed",
  "unreachable",
  "no-image",
  "no-content",
  "task-no-image",
  "task-failed",
  "task-timeout",
  "download-failed",
  "download-http", // 参数 status
  "read-failed",
  "source-missing", // 参数 index（从 1 起）
] as const;
export type ApiErrorDetailCode = (typeof API_ERROR_DETAIL_CODES)[number];

export interface ApiErrorDetail {
  code: ApiErrorDetailCode;
  params?: Record<string, string | number>;
}

/** 展示文案 = message（服务端原文，可能为空）→ detail（客户端细节）→ 该 kind 的通用建议，见 i18n/errors.ts */
export class ApiError extends Error {
  kind: ApiErrorKind;
  status?: number;
  detail?: ApiErrorDetail;

  constructor(
    kind: ApiErrorKind,
    message: string,
    status?: number,
    detail?: ApiErrorDetail,
  ) {
    super(message);
    this.name = "ApiError";
    this.kind = kind;
    this.status = status;
    this.detail = detail;
  }
}

/** 客户端自己产生的错误：没有服务端原文，只带细节码 */
export function clientError(
  kind: ApiErrorKind,
  code: ApiErrorDetailCode,
  params?: ApiErrorDetail["params"],
  status?: number,
): ApiError {
  return new ApiError(kind, "", status, { code, params });
}

/** 上传读取阶段的提示：结构化存放，文案由界面按当前语言生成 */
export type UploadIssue =
  | { kind: "file"; file: string; error: ApiErrorKind }
  | { kind: "overflow"; kept: number; skipped: number };

/** 读取局部重绘记录时缺失的资源；文案由界面按当前语言生成 */
export type MissingResource =
  { kind: "mask" | "base" } | { kind: "reference"; name?: string };

/** 草图画板的来源：决定弹层角落里的说明文字 */
export type SketchOrigin =
  | { kind: "new" }
  /** 编辑创作条里的某张草图附件，index 从 1 起 */
  | { kind: "attachment"; index: number }
  | { kind: "history" };

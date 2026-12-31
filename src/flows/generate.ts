/** 生成流程：草稿校验、请求、partial 预览、写库与各种结束方式；状态只经迁移函数写入 */
import { toast } from "@heroui/react";
import { requestImages } from "../api/client";
import { db, type HistoryRow } from "../db/schema";
import { saveGeneration } from "../db/history";
import { t } from "../i18n";
import { errorMessage, errorTitle, kindMessage } from "../i18n/errors";
import { issueText, missingText, ratioOrSize } from "../i18n/labels";
import { b64Format, b64ToBlob } from "../lib/blob";
import {
  prepareGeneration,
  prepareMultiGeneration,
  withGifPromptPrefix,
  type GeneratedSlot,
  type PreparedGeneration,
} from "../lib/generation";
import { readImageMeta } from "../lib/image-orientation";
import { inpaintTargetSize } from "../lib/inpaint";
import {
  ApiError,
  clientError,
  type ApiErrorKind,
  type ApiConfig,
  type EditDraft,
  type EditSubmission,
  type GenParams,
  type InputImage,
  type MaskImage,
  type MissingResource,
  type PixelSize,
} from "../lib/types";
import { draftToParams, submitDecision } from "../lib/workspace-rules";
import { uuid } from "../lib/uuid";
import { useSettings } from "../store/settings";
import { useWorkspace } from "../store/workspace";
import { findRow, selectRun } from "../store/workspace/selectors";
import {
  beginRun,
  beginSave,
  discardUnsaved,
  dismissFailed,
  endRun,
  failRun,
  finishSave,
  markSubmitted,
  markUnsaved,
  requestPromptFocus,
  setConfirm,
  setLastDoneId,
  setPartial,
  setSlotDone,
  setSlotFailed,
  setSlotPartial,
} from "../store/workspace/actions";

export function isAbortError(error: unknown): boolean {
  return error instanceof DOMException && error.name === "AbortError";
}

/** 错误反馈统一走 toast：标题 + 服务端信息或建议 */
export function toastError(error: unknown) {
  toast(errorMessage(error, t));
}

/** 每个任务独立取消；同一任务内的多尺寸请求共用一个句柄。 */
const controllers = new Map<string, AbortController>();

export function cancelGenerate(id?: string) {
  for (const task of useWorkspace.getState().tasks) {
    if (task.run.phase === "generating" && (!id || task.id === id))
      controllers.get(task.id)?.abort();
  }
}

/** 提交后立即发起，不等待其他任务。 */
async function startRun(params: GenParams, draft: EditDraft | null) {
  await runGeneration(params, draft);
}

/** 提交当前草稿：校验后立即并行发起；有未保存结果时先确认放弃当前结果。 */
export function generate() {
  const state = useWorkspace.getState();
  const { draft } = state;
  // 提交后保留还是复位，在点击时按设置定下来：后面不再重新读设置
  const {
    keepDraft: keep,
    defaultModel,
    defaultOutputFormat,
  } = useSettings.getState();
  const decision = submitDecision({ run: selectRun(state).phase });
  const checked = draftToParams({
    form: draft.form,
    inpaint: draft.inpaint,
    sizeAccepted: draft.sizeAccepted,
    reading: draft.readId !== null,
  });
  // 目标尺寸未接受时不发生成请求
  if (!checked.ok && checked.reason === "size-not-accepted") {
    if (checked.issue) toast(issueText(checked.issue, t));
    return;
  }
  setLastDoneId(null);
  if (!checked.ok) {
    if (checked.issue) toast(issueText(checked.issue, t));
    if (checked.focusPrompt) requestPromptFocus();
    return;
  }
  // 提交的内容在请求时确定，确认之后不再重新读草稿
  const params = checked.params;
  const edit = draft.inputs.length
    ? {
        inputs: draft.inputs,
        inputFidelity: draft.inputFidelity,
        ...(draft.inpaint ? { inpaint: draft.inpaint } : {}),
      }
    : null;
  if (decision === "confirm-unsaved") {
    const unsaved = state.tasks.find((task) => task.run.phase === "unsaved")!;
    setConfirm({
      title: t("confirm.unsavedGenerate.title"),
      desc: t("confirm.unsavedGenerate.desc"),
      onOk: () => {
        // 确认期间状态可能已变：不再是未保存结果时不重复发起
        if (
          useWorkspace.getState().tasks.find((task) => task.id === unsaved.id)
            ?.run.phase !== "unsaved"
        )
          return;
        discardUnsaved(unsaved.id);
        if (useWorkspace.getState().draft === draft)
          markSubmitted(keep, defaultModel, defaultOutputFormat);
        void startRun(params, edit);
      },
    });
    return;
  }
  markSubmitted(keep, defaultModel, defaultOutputFormat);
  void startRun(params, edit);
}

/** 再来一版：用记录的参数与输入源直接重发；局部重绘记录复用同一底图与 mask（仅 complete 态可达） */
export function regenerate(id: string) {
  const row = findRow(useWorkspace.getState(), id);
  if (!row) return;
  setLastDoneId(null);
  if (row.inpaint) {
    void regenerateInpaint(row);
    return;
  }
  const draft: EditDraft | null = row.inputSources?.length
    ? {
        inputs: row.inputSources.map((source) => ({
          imageId: source.imageId,
          generationId: source.generationId,
        })),
        inputFidelity: row.inputFidelity ?? "auto",
      }
    : null;
  void startRun({ ...row.params }, draft);
}

/** 重试失败的任务：按失败时记下的请求快照重新发一次；旧的失败卡换成新的生成卡 */
export function retryTask(id: string) {
  const task = useWorkspace.getState().tasks.find((item) => item.id === id);
  if (!task || task.run.phase !== "failed") return;
  const { params, draft } = task.run.retry;
  dismissFailed(id);
  void startRun(params, draft);
}

/** 尺寸按当前约束重算，恒合法 */
async function regenerateInpaint(row: HistoryRow) {
  const read = await readInpaintDraft(row);
  if (!read.ok) {
    toast(t("toast.cantRegenerate", { what: missingText(read.missing, t) }));
    return;
  }
  await startRun(read.params, read.draft);
}

/** 写库并展示结果；保存失败时结果留在内存（可查看、下载）。返回是否保存成功 */
async function persist(
  prepared: PreparedGeneration,
  id: string,
): Promise<boolean> {
  beginSave(prepared, id);
  try {
    await saveGeneration(prepared);
  } catch {
    markUnsaved(id);
    toast(kindMessage("save-failed", t));
    return false;
  }
  finishSave(prepared, id);
  return true;
}

/** 一次完整生成：占位 → 读来源 → 请求 → 写库；准备阶段已处于 generating，可以取消。
 *  params.sizes 存在时每个尺寸各发一个请求（多尺寸），见 generateMulti */
async function runGeneration(params: GenParams, draft: EditDraft | null) {
  const id = uuid();
  if (
    !beginRun(
      {
        n: params.n,
        size: params.size,
        ...(params.sizes ? { sizes: params.sizes } : {}),
      },
      { id, prompt: params.prompt, model: params.model },
    )
  )
    return;
  // 配置在开始时读一次，不订阅 settings
  const { baseUrl, apiKey, appendV1, streamEnabled } = useSettings.getState();
  const config = { baseUrl, apiKey, appendV1, streamEnabled };
  const controller = new AbortController();
  controllers.set(id, controller);
  try {
    const originPrompt = draft
      ? await resolveOriginPrompt(draft.inputs)
      : undefined;
    controller.signal.throwIfAborted();
    const startedAt = Date.now();
    const edit = draft
      ? await loadEditSubmission(draft, controller.signal)
      : undefined;
    if (params.sizes) {
      await generateMulti({
        id,
        params,
        sizes: params.sizes,
        edit,
        draft,
        startedAt,
        originPrompt,
        config,
        signal: controller.signal,
      });
      return;
    }
    const result = await requestImages(
      withGifPromptPrefix(params, t("generation.gifPromptPrefix")),
      config,
      {
        signal: controller.signal,
        onPartial: (b64, index) => {
          if (!controller.signal.aborted) setPartial(b64ToBlob(b64), index, id);
        },
      },
      edit,
    );
    controller.signal.throwIfAborted();
    const prepared = prepareGeneration(
      params,
      result,
      edit,
      startedAt,
      undefined,
      originPrompt,
    );
    if (await persist(prepared, id)) toast(t("toast.generated"));
  } catch (caught) {
    if (isAbortError(caught)) {
      // 取消是用户主动的：任务卡直接收走
      endRun(id);
      toast(t("toast.cancelled"));
      return;
    }
    // 失败：任务卡留在列表里，用户可以重试
    failRun(id, errorKind(caught), { params, draft });
    toastError(caught);
  } finally {
    controllers.delete(id);
  }
}

/** 多尺寸里一个请求的结局 */
type SlotOutcome =
  | ({ status: "done" } & GeneratedSlot)
  | { status: "failed"; size: PixelSize; error: unknown }
  | { status: "aborted" };

/** 图片的实际宽高：读容器头，读不到就用请求的尺寸 */
async function actualSize(
  blob: Blob,
  requested: PixelSize,
): Promise<PixelSize> {
  try {
    const meta = await readImageMeta(blob);
    if (!("issue" in meta)) return { w: meta.width, h: meta.height };
  } catch {
    /* 读不到头：回退请求尺寸 */
  }
  return requested;
}

/** 失败请求的错误种类，舞台上显示它的标题 */
const errorKind = (error: unknown): ApiErrorKind =>
  error instanceof ApiError ? error.kind : "unknown";

/** 多尺寸：每个尺寸各发一个请求（n = 1），同时发出、互不影响，不自动重试。
 *  全部结束后，成功的按比例顺序合并为一条记录，失败的不入库；取消时已完成的照常保存 */
async function generateMulti(job: {
  id: string;
  params: GenParams;
  sizes: PixelSize[];
  edit: EditSubmission | undefined;
  /** 提交时的输入源：失败后重试要用它重新发出同一份请求 */
  draft: EditDraft | null;
  startedAt: number;
  originPrompt: string | undefined;
  config: ApiConfig;
  signal: AbortSignal;
}) {
  const { params, sizes, edit, signal } = job;
  const requestOne = async (
    index: number,
    size: PixelSize,
  ): Promise<SlotOutcome> => {
    try {
      const result = await requestImages(
        withGifPromptPrefix(
          { ...params, size, n: 1, sizes: undefined },
          t("generation.gifPromptPrefix"),
        ),
        job.config,
        {
          signal,
          onPartial: (b64) => {
            if (!signal.aborted) setSlotPartial(index, b64ToBlob(b64), job.id);
          },
        },
        edit,
      );
      // 每个请求 n = 1：只取第一张
      const b64 = result.images[0];
      const format = b64Format(b64) ?? params.outputFormat;
      const blob = b64ToBlob(b64, `image/${format}`);
      const actual = await actualSize(blob, size);
      setSlotDone(index, blob, job.id);
      return {
        status: "done",
        blob,
        format,
        width: actual.w,
        height: actual.h,
        usage: result.usage,
      };
    } catch (error) {
      // 取消不算失败
      if (signal.aborted || isAbortError(error)) return { status: "aborted" };
      setSlotFailed(index, errorKind(error), job.id);
      return { status: "failed", size, error };
    }
  };

  const outcomes = await Promise.all(
    sizes.map((size, index) => requestOne(index, size)),
  );
  const done = outcomes.filter(
    (outcome): outcome is Extract<SlotOutcome, { status: "done" }> =>
      outcome.status === "done",
  );
  const failed = outcomes.filter(
    (outcome): outcome is Extract<SlotOutcome, { status: "failed" }> =>
      outcome.status === "failed",
  );

  if (!done.length) {
    // 一张都没完成：取消同单尺寸取消；否则同单尺寸失败，提示第一个失败比例的错误，草稿保留
    if (signal.aborted || !failed.length) {
      endRun(job.id);
      toast(t("toast.cancelled"));
      return;
    }
    // 全部失败：任务卡留在列表里，用户可以重试
    failRun(job.id, errorKind(failed[0].error), { params, draft: job.draft });
    toastError(failed[0].error);
    return;
  }

  const prepared = prepareMultiGeneration(
    params,
    done,
    edit,
    job.startedAt,
    undefined,
    job.originPrompt,
  );
  if (!(await persist(prepared, job.id))) return;
  if (signal.aborted) {
    toast(t("toast.cancelledSaved", { count: done.length }));
  } else if (failed.length) {
    toast(t("toast.partialTitle", { done: done.length, total: sizes.length }), {
      description: failed
        .map((item) =>
          t("toast.partialItem", {
            ratio: ratioOrSize(item.size),
            reason: errorTitle(errorKind(item.error), t),
          }),
        )
        .join(t("toast.partialSeparator")),
      timeout: PARTIAL_TOAST_MS,
    });
  } else {
    toast(t("toast.generated"));
  }
}

/** 部分失败的提示要逐条读，比默认的 4 秒停留更久 */
const PARTIAL_TOAST_MS = 9000;

/** 取首个输入源的原始描述（沿链路取最初；局部重绘 inputs[0] 恒为底图） */
async function resolveOriginPrompt(
  inputs: Array<{ generationId?: string }>,
): Promise<string | undefined> {
  const sourceId = inputs.find((input) => input.generationId)?.generationId;
  if (!sourceId) return undefined;
  const source = await db.history.get(sourceId);
  return source ? (source.originPrompt ?? source.prompt) : undefined;
}

/** 编辑类生成的输入：来源可能来自历史，读取失败（已被删除）是唯一需要拦截的情形 */
async function loadEditSubmission(
  draft: EditDraft,
  signal: AbortSignal,
): Promise<EditSubmission> {
  const sources = await Promise.all(
    draft.inputs.map(async (input, index) => {
      const image = input.upload ?? (await db.images.get(input.imageId));
      if (!image)
        throw clientError("source-unavailable", "source-missing", {
          index: index + 1,
        });
      const { upload: _upload, ...source } = input;
      return { source, image };
    }),
  );
  signal.throwIfAborted();
  const inpaint = draft.inpaint;
  return {
    sources,
    inputFidelity: draft.inputFidelity,
    ...(inpaint
      ? {
          inpaint: {
            maskImage: inpaint.mask,
            ...(inpaint.original
              ? {
                  original: {
                    source: { ...inpaint.original.source },
                    image: inpaint.original.image,
                  },
                }
              : {}),
          },
        }
      : {}),
  };
}

/** 读取局部重绘记录资源：底图、参考图、mask；原文件缺失可省略，其余阻断 */
export async function readInpaintDraft(
  row: HistoryRow,
): Promise<
  | { ok: true; draft: EditDraft; mask: MaskImage; params: GenParams }
  | { ok: false; missing: MissingResource }
> {
  const inp = row.inpaint;
  const sources = row.inputSources ?? [];
  if (!inp || !sources.length) return { ok: false, missing: { kind: "mask" } };
  const maskRow = await db.images.get(inp.maskImageId);
  if (!maskRow?.mask) return { ok: false, missing: { kind: "mask" } };
  const baseRow = await db.images.get(maskRow.mask.baseImageId);
  if (!baseRow) return { ok: false, missing: { kind: "base" } };
  const inputs: InputImage[] = [
    {
      imageId: baseRow.id,
      generationId: sources[0]?.generationId,
      name: sources[0]?.name,
      upload: baseRow,
    },
  ];
  for (const source of sources.slice(1)) {
    if (source.imageId === baseRow.id) continue;
    const image = await db.images.get(source.imageId);
    if (!image)
      return {
        ok: false,
        missing: { kind: "reference", name: source.name },
      };
    inputs.push({
      imageId: source.imageId,
      generationId: source.generationId,
      name: source.name,
      upload: image,
    });
  }
  const draft: EditDraft = {
    inputs,
    inputFidelity: row.inputFidelity ?? "auto",
    inpaint: { mask: maskRow as MaskImage },
  };
  // 目标尺寸按当前约束复核
  const target = inpaintTargetSize(baseRow.width, baseRow.height);
  if (!target) return { ok: false, missing: { kind: "base" } };
  const params: GenParams = {
    ...row.params,
    size: { w: target.w, h: target.h },
  };
  return { ok: true, draft, mask: maskRow as MaskImage, params };
}

/** 创作区：Rassam 创作浮层与输入图预览；把草稿与资源投影成展示组件的 props，操作交给 flows。
 *  副作用：focusSeq 变化时聚焦描述框；监听页面粘贴，把剪贴板里的图片作为输入图（规则见 selectCanPasteImage） */
import { useEffect, useMemo, useRef } from "react";
import { CreateDock } from "../components/h5/CreateDock";
import { RefPreview } from "../components/h5/RefPreview";
import { editSketchAttachment, openSketchNew } from "../flows/drawing";
import {
  addClipboardImages,
  addFiles,
  removeInput,
  replaceInputFile,
} from "../flows/draft";
import { cancelGenerate, generate, regenerate } from "../flows/generate";
import { returnToResult, reuseParams } from "../flows/navigation";
import { useCreateBarInset } from "../hooks/useCreateBarInset";
import { useDraftImages } from "../hooks/useDraftImages";
import { useScreenWakeLock } from "../hooks/useScreenWakeLock";
import type { WorkspaceAssets } from "../hooks/useWorkspaceAssets";
import {
  clipboardHasText,
  clipboardImageFiles,
  isEditableTarget,
} from "../lib/clipboard";
import { customOk } from "../lib/params";
import { inpaintBarInfo } from "../lib/workspace-rules";
import { useWorkspace } from "../store/workspace";
import { useSettings } from "../store/settings";
import {
  acceptSize,
  openSettings,
  patchForm,
  setInputFidelity,
  setPreviewId,
} from "../store/workspace/actions";
import {
  selectCanReturn,
  selectRun,
  selectBusy,
  selectCanPasteImage,
} from "../store/workspace/selectors";

export function CreateArea({ assets }: { assets: WorkspaceAssets }) {
  const { display, sourceImages } = assets;
  const defaultModel = useSettings((s) => s.defaultModel);
  const customModels = useSettings((s) => s.customModels);
  const focusSeq = useWorkspace((s) => s.view.focusSeq);
  const previewId = useWorkspace((s) => s.view.previewId);
  const lastDoneId = useWorkspace((s) => s.nav.lastDoneId);
  const generating = useWorkspace(selectBusy);
  useScreenWakeLock(generating);
  const run = useWorkspace(selectRun);
  const canReturn = useWorkspace(selectCanReturn);
  // 草稿在 store：读取中 = readId 非空；附件缩略图与重绘尺寸在这里投影
  const draft = useWorkspace((s) => s.draft);
  const draftImages = useDraftImages(draft.inputs, !!draft.inpaint);
  const inpaintInfo = useMemo(
    () => inpaintBarInfo(draft.inpaint, draft.sizeAccepted),
    [draft.inpaint, draft.sizeAccepted],
  );
  /** 已确认草图的逻辑尺寸（比例不一致提示） */
  const sketchInput = draft.inputs.find((input) => input.upload?.sketch);
  const sketchSize = sketchInput?.upload
    ? { w: sketchInput.upload.width, h: sketchInput.upload.height }
    : null;
  /** complete 态：展示的正是刚保存的那次生成，或在画廊里由刚保存的结果兜底（见 useWorkspaceAssets） */
  const doneGen =
    run.phase === "unsaved" || draft.dirty
      ? null
      : display?.row.id === lastDoneId
        ? display
        : assets.lastDoneDisplay;
  /** 预览的图：有展示记录时看它的来源图，否则看草稿里的输入图 */
  const previewImages = display ? sourceImages : draftImages;

  // focusSeq 变化即聚焦描述框（草稿落位、描述为空时提交）
  const promptRef = useRef<HTMLTextAreaElement>(null);
  const barRef = useRef<HTMLElement>(null);
  useCreateBarInset(barRef);
  useEffect(() => {
    if (focusSeq) requestAnimationFrame(() => promptRef.current?.focus());
  }, [focusSeq]);

  // 剪贴板图片：页面任意位置粘贴都作为输入图（能不能接收见 selectCanPasteImage）；
  // 粘贴目标里有文字时让文字优先，不劫持正常的文本粘贴
  useEffect(() => {
    const onPaste = (event: ClipboardEvent) => {
      const files = clipboardImageFiles(event.clipboardData);
      if (!files.length) return;
      if (!selectCanPasteImage(useWorkspace.getState())) return;
      if (
        isEditableTarget(event.target) &&
        clipboardHasText(event.clipboardData)
      )
        return;
      event.preventDefault();
      void addClipboardImages(files);
    };
    document.addEventListener("paste", onPaste);
    return () => document.removeEventListener("paste", onPaste);
  }, []);

  return (
    <>
      <CreateDock
        form={draft.form}
        defaultModel={defaultModel}
        customModels={customModels}
        customValid={customOk(draft.form)}
        images={draftImages}
        inputFidelity={draft.inputFidelity}
        reading={draft.readId !== null}
        uploadIssues={draft.uploadIssues}
        canReturn={canReturn}
        sketchSize={sketchSize}
        inpaint={inpaintInfo}
        promptRef={promptRef}
        barRef={barRef}
        generating={generating}
        done={doneGen}
        onPatch={patchForm}
        onGenerate={generate}
        onCancel={() => cancelGenerate()}
        onFiles={(files) => {
          void addFiles(files);
        }}
        onRemove={removeInput}
        onPreview={setPreviewId}
        onOpenSketch={openSketchNew}
        onEditSketch={editSketchAttachment}
        onInputFidelity={setInputFidelity}
        onReturn={returnToResult}
        onAgain={() => doneGen && regenerate(doneGen.row.id)}
        onTweak={() => doneGen && reuseParams(doneGen.row.id)}
        onAcceptSize={acceptSize}
        onManageModels={openSettings}
      />

      <RefPreview
        images={previewImages}
        currentId={previewId}
        editable={!display}
        onSelect={setPreviewId}
        onRemove={removeInput}
        onReplace={(file) => {
          if (!previewId) return;
          void replaceInputFile(previewId, file).then((newId) => {
            if (newId) setPreviewId(newId);
          });
        }}
        onClose={() => setPreviewId(null)}
      />
    </>
  );
}

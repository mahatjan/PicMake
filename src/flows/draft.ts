/** 草稿流程：上传读取、移除图片与选区（提示在这里发） */
import { toast } from "@heroui/react";
import { t } from "../i18n";
import { readInputImage } from "../lib/input-images";
import { ApiError, type InputImage, type UploadIssue } from "../lib/types";
import { uuid } from "../lib/uuid";
import { useWorkspace } from "../store/workspace";
import {
  beginRead,
  finishRead,
  finishReplaceInput,
  removeDraftInput,
  removeDraftMask,
  setBarMode,
} from "../store/workspace/actions";

const currentReadId = () => useWorkspace.getState().draft.readId;

/** 上传：逐个读取（只在内存，不写库）；上一批没读完时忽略，批次被打断就丢弃结果 */
export async function addFiles(files: File[]) {
  if (!files.length || currentReadId() !== null) return;
  const readId = uuid();
  beginRead(readId);
  const added: InputImage[] = [];
  const issues: UploadIssue[] = [];
  for (const file of files) {
    if (currentReadId() !== readId) return;
    try {
      const image = await readInputImage(file);
      added.push({ imageId: image.id, name: file.name, upload: image });
    } catch (error) {
      issues.push({
        kind: "file",
        file: file.name,
        error: error instanceof ApiError ? error.kind : "invalid-image",
      });
    }
  }
  finishRead(readId, added, issues);
}

/** 剪贴板图片没有文件名：按类型补一个，缩略图与提示里能认出是剪贴板来的 */
const withClipboardName = (file: File) => {
  const ext =
    file.type === "image/jpeg" ? "jpg" : (file.type.split("/")[1] ?? "");
  const name = `clipboard.${ext.replace(/[^a-z0-9]/gi, "") || "img"}`;
  return new File([file], name, { type: file.type });
};

/** 剪贴板图片：与上传同一条路；先展开创作条，新图与读取提示都看得见 */
export async function addClipboardImages(files: File[]) {
  if (!files.length) return;
  setBarMode("full");
  await addFiles(files.map(withClipboardName));
}

/** 更换单张输入图：读取后原位替换，返回新图片 id；失败或目标已消失返回 null */
export async function replaceInputFile(
  targetId: string,
  file: File,
): Promise<string | null> {
  if (currentReadId() !== null) return null;
  const readId = uuid();
  beginRead(readId);
  let added: InputImage | null = null;
  const issues: UploadIssue[] = [];
  try {
    const image = await readInputImage(file);
    added = { imageId: image.id, name: file.name, upload: image };
  } catch (error) {
    issues.push({
      kind: "file",
      file: file.name,
      error: error instanceof ApiError ? error.kind : "invalid-image",
    });
  }
  if (currentReadId() !== readId) return null;
  const ok = finishReplaceInput(readId, targetId, added, issues);
  return ok && added ? added.imageId : null;
}

export function removeInput(id: string) {
  toast(
    removeDraftInput(id) === "base-and-mask"
      ? t("toast.inputRemovedBaseAndMask")
      : t("toast.inputRemoved"),
  );
}

export function removeMask() {
  removeDraftMask();
  toast(t("toast.maskRemoved"));
}

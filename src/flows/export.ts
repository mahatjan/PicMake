/** 导出结果：下载图片、复制描述。图片 URL 由 hooks 提供，这里只触发保存 */
import { toast } from "@heroui/react";
import { db } from "../db/schema";
import { t } from "../i18n";
import { kindMessage } from "../i18n/errors";
import { downloadName } from "../lib/download";
import type { DisplayGen } from "../lib/view-models";

export function downloadFile(url: string, name: string) {
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
}

export function downloadImage(display: DisplayGen, index: number) {
  const image = display.images[index];
  if (!image) return;
  // 多尺寸记录的文件名带上图片的实际像素，拿到文件就知道是哪个尺寸
  downloadFile(
    image.url,
    downloadName(
      display.row.id,
      index,
      image.format,
      display.row.params.sizes
        ? { w: image.width, h: image.height }
        : undefined,
    ),
  );
}

export function downloadAll(display: DisplayGen) {
  display.images.forEach((_, index) => downloadImage(display, index));
}

const downloadingRecords = new Set<string>();

/** 无需打开结果页：按需读出记录的全部图片，URL 的生命周期由调用方的 hook 管理。 */
export async function downloadHistory(
  id: string,
  urlFor: (blob: Blob) => string,
): Promise<void> {
  if (downloadingRecords.has(id)) return;
  downloadingRecords.add(id);
  try {
    const row = await db.history.get(id);
    if (!row || row.imageIds.length === 0) {
      toast(kindMessage("history-unavailable", t));
      return;
    }
    const images = await db.images.bulkGet(row.imageIds);
    if (images.some((image) => !image)) {
      toast(kindMessage("history-unavailable", t));
      return;
    }
    downloadAll({
      row,
      images: images.flatMap((image) =>
        image ? [{ ...image, url: urlFor(image.blob) }] : [],
      ),
    });
  } catch {
    toast(kindMessage("history-unavailable", t));
  } finally {
    downloadingRecords.delete(id);
  }
}

export function copyPrompt(prompt: string) {
  void navigator.clipboard
    ?.writeText(prompt)
    .then(() => toast(t("toast.promptCopied")));
}

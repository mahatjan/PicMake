/** 添加参考图底部弹层：相册、拍照、绘制草图 */
import { useRef } from "react";
import { useTranslation } from "react-i18next";
import { Camera, ChevronRight, ImagePlus, Pencil } from "lucide-react";
import { MAX_INPUT_IMAGES } from "../../lib/types";
import { Sheet } from "./Sheet";

export function AddRefSheet(props: {
  open: boolean;
  reading: boolean;
  onClose: () => void;
  onFiles: (files: File[]) => void;
  onOpenSketch: () => void;
}) {
  const { t } = useTranslation();
  const albumRef = useRef<HTMLInputElement>(null);
  const cameraRef = useRef<HTMLInputElement>(null);
  const pick = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files ?? []);
    event.target.value = "";
    if (!files.length) return;
    props.onClose();
    props.onFiles(files);
  };
  return (
    <Sheet
      open={props.open}
      title={t("h5.addRefTitle")}
      onClose={props.onClose}
    >
      <input
        ref={albumRef}
        type="file"
        multiple
        accept="image/png,image/jpeg,image/webp"
        hidden
        onChange={pick}
      />
      <input
        ref={cameraRef}
        type="file"
        accept="image/*"
        capture="environment"
        hidden
        onChange={pick}
      />
      <div className="rs-ref-list">
        <button
          type="button"
          className="rs-ref-opt"
          disabled={props.reading}
          onClick={() => albumRef.current?.click()}
        >
          <span className="rs-ref-ic">
            <ImagePlus size={20} strokeWidth={1.7} aria-hidden="true" />
          </span>
          <span className="rs-ref-tx">{t("h5.addRefFromAlbum")}</span>
          <ChevronRight size={18} aria-hidden="true" />
        </button>
        <button
          type="button"
          className="rs-ref-opt"
          disabled={props.reading}
          onClick={() => cameraRef.current?.click()}
        >
          <span className="rs-ref-ic">
            <Camera size={20} strokeWidth={1.7} aria-hidden="true" />
          </span>
          <span className="rs-ref-tx">{t("h5.addRefCamera")}</span>
          <ChevronRight size={18} aria-hidden="true" />
        </button>
        <button
          type="button"
          className="rs-ref-opt"
          disabled={props.reading}
          onClick={() => {
            props.onClose();
            props.onOpenSketch();
          }}
        >
          <span className="rs-ref-ic">
            <Pencil size={20} strokeWidth={1.7} aria-hidden="true" />
          </span>
          <span className="rs-ref-tx">{t("h5.addRefSketch")}</span>
          <ChevronRight size={18} aria-hidden="true" />
        </button>
      </div>
      <p className="rs-sheet-hint">
        {t("h5.addRefHint", { max: MAX_INPUT_IMAGES })}
      </p>
    </Sheet>
  );
}

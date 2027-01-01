import { useEffect } from "react";
import { FolderOpen, X } from "lucide-react";
import type { Clip } from "../lib/types";
import { api, fileSrc } from "../lib/api";
import { clipLabel } from "../lib/format";

/** A screenshot at full size. Esc or a click outside closes it. */
export function ShotViewer({ shot, onClose }: { shot: Clip; onClose: () => void }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const label = `${shot.meta.gameName}, ${clipLabel(shot.title, shot.meta.gameName)}`;
  return (
    <div className="modal-back" onClick={onClose}>
      <div className="shot" role="dialog" aria-modal="true" aria-label={label} onClick={(e) => e.stopPropagation()}>
        <div className="shot-head">
          <span>{label}</span>
          <button className="btn btn-ghost btn-icon" title="Show in folder" aria-label="Show in folder" onClick={() => api.revealClip(shot.path).catch(() => {})}>
            <FolderOpen size={16} strokeWidth={1.5} />
          </button>
          <button className="btn btn-ghost btn-icon" title="Close (Esc)" aria-label="Close" onClick={onClose} autoFocus>
            <X size={16} strokeWidth={1.5} />
          </button>
        </div>
        <img src={fileSrc(shot.path)} alt={label} draggable={false} />
      </div>
    </div>
  );
}

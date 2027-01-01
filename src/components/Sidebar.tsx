import { useState } from "react";
import { Camera, Film, Gamepad2, PanelLeftClose, PanelLeftOpen, Play, Save, SlidersHorizontal, Square } from "lucide-react";
import type { Snapshot } from "../lib/types";
import { bufferLabel } from "../lib/format";
import { Keys } from "./Kbd";
import { Logo, Mark } from "./Logo";

export type View = "library" | "screenshots" | "games" | "settings";

/** In Ctrl+1..4 order. */
export const NAV: { id: View; label: string; icon: typeof Film }[] = [
  { id: "library", label: "Library", icon: Film },
  { id: "screenshots", label: "Screenshots", icon: Camera },
  { id: "games", label: "Games", icon: Gamepad2 },
  { id: "settings", label: "Settings", icon: SlidersHorizontal },
];

interface Props {
  view: View;
  onView: (v: View) => void;
  snap: Snapshot | null;
  /** The editor has its own primary action, so Save clip steps back there. */
  editing: boolean;
  onSave: () => void;
  onToggle: () => void;
}

export function Sidebar({ view, onView, snap, editing, onSave, onToggle }: Props) {
  const [compact, setCompact] = useState(() => localStorage.getItem("sidebar") === "compact");
  const running = !!snap?.recorder.running;
  const trigger = snap?.hotkey.backend === "portal" && snap.hotkey.trigger ? snap.hotkey.trigger : snap?.config.hotkey ?? "";
  const game = snap?.game ? snap.game.name : running ? "No game detected" : "Waiting for a game";
  const recording = snap && running ? `Keeps the last ${bufferLabel(snap.config.bufferSecs)}, ${snap.config.fps} fps` : "Not recording";
  const toggleLabel = running ? "Stop recording" : "Start recording";
  const sizeLabel = compact ? "Expand sidebar" : "Collapse sidebar";

  const resize = () => {
    localStorage.setItem("sidebar", compact ? "full" : "compact");
    setCompact(!compact);
  };

  return (
    <aside className="side" data-compact={compact}>
      <div className="side-brand">{compact ? <Mark size={32} /> : <Logo height={32} />}</div>
      <nav className="nav" aria-label="Sections">
        {NAV.map(({ id, label, icon: Icon }, i) => (
          <button key={id} className="nav-item" aria-current={view === id ? "page" : undefined} aria-label={label} onClick={() => onView(id)} title={`${label} (Ctrl+${i + 1})`}>
            <Icon size={18} strokeWidth={1.5} />
            {!compact && label}
          </button>
        ))}
      </nav>

      {snap && (
        <div className="rec" aria-live="polite" title={compact ? `${game}. ${recording}` : undefined}>
          <span className="rec-dot" data-on={running} />
          {!compact && (
            <div className="rec-text">
              <span className="rec-game">{game}</span>
              <span className="rec-meta">{recording}</span>
            </div>
          )}
        </div>
      )}
      <button className="btn" disabled={!snap} onClick={onToggle} aria-label={toggleLabel} title={toggleLabel}>
        {running ? <Square size={16} strokeWidth={1.5} /> : <Play size={16} strokeWidth={1.5} />}
        {!compact && toggleLabel}
      </button>
      <button className={editing ? "btn" : "btn btn-primary"} disabled={!running} onClick={onSave} aria-label="Save clip" title={`Save the replay buffer now${trigger ? ` (${trigger})` : ""}`}>
        <Save size={16} strokeWidth={1.5} />
        {!compact && <>Save clip{trigger && <Keys accel={trigger} />}</>}
      </button>
      <button className="nav-item" onClick={resize} aria-label={sizeLabel} title={sizeLabel}>
        {compact ? <PanelLeftOpen size={18} strokeWidth={1.5} /> : <PanelLeftClose size={18} strokeWidth={1.5} />}
        {!compact && "Collapse"}
      </button>
    </aside>
  );
}

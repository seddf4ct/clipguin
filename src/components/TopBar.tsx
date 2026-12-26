import { Film, Gamepad2, SlidersHorizontal } from "lucide-react";
import type { Snapshot } from "../lib/types";
import { bufferLabel } from "../lib/format";
import { Keys } from "./Kbd";
import { Logo } from "./Logo";

export type View = "library" | "games" | "settings";

const NAV: { id: View; label: string; icon: typeof Film; key: string }[] = [
  { id: "library", label: "Library", icon: Film, key: "1" },
  { id: "games", label: "Games", icon: Gamepad2, key: "2" },
  { id: "settings", label: "Settings", icon: SlidersHorizontal, key: "3" },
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

export function TopBar({ view, onView, snap, editing, onSave, onToggle }: Props) {
  const rec = snap?.recorder;
  const running = !!rec?.running;
  const trigger = snap?.hotkey.backend === "portal" && snap.hotkey.trigger ? snap.hotkey.trigger : snap?.config.hotkey ?? "";

  return (
    <header className="deck">
      <div className="deck-row">
        <Logo height={36} />
        <nav className="nav" aria-label="Sections">
          {NAV.map(({ id, label, icon: Icon, key }) => (
            <button key={id} className="nav-item" aria-current={view === id ? "page" : undefined} onClick={() => onView(id)} title={`${label} (Ctrl+${key})`}>
              <Icon size={16} strokeWidth={1.5} />
              {label}
            </button>
          ))}
        </nav>
        {snap && (
          <div className="rec" aria-live="polite">
            <span className="rec-dot" data-on={running} />
            <div className="rec-text">
              <span className="rec-game">{snap.game ? snap.game.name : running ? "No game detected" : "Waiting for a game"}</span>
              <span className="rec-meta">{running ? `Keeping the last ${bufferLabel(snap.config.bufferSecs)} at ${snap.config.fps} fps` : "Not recording"}</span>
            </div>
            <button className="btn btn-ghost" onClick={onToggle}>{running ? "Stop" : "Start"}</button>
          </div>
        )}
        <button className={editing ? "btn" : "btn btn-primary"} disabled={!running} onClick={onSave} title="Save the replay buffer now">
          Save clip
          {trigger && <Keys accel={trigger} />}
        </button>
      </div>
      {rec?.lastError && <div className="deck-error" role="alert">{rec.lastError}</div>}
    </header>
  );
}

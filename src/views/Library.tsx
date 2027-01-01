import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { FolderOpen, Search, Trash2 } from "lucide-react";
import type { Clip, Snapshot } from "../lib/types";
import { api } from "../lib/api";
import { bytes, clipLabel, relativeTime, resolution, timecode } from "../lib/format";
import { Thumb } from "../components/Thumb";
import { Cover } from "../components/Cover";
import { Keys } from "../components/Kbd";
import { Mark, PlayMark } from "../components/Logo";
import { ShotViewer } from "../components/ShotViewer";

interface Props {
  /** Show screenshots instead of clips. */
  shots?: boolean;
  clips: Clip[] | null;
  gameFilter: string | null;
  onGameFilter: (id: string | null) => void;
  onOpen: (c: Clip) => void;
  onChanged: () => void;
  snap: Snapshot | null;
  notify: (t: string, k?: "info" | "error") => void;
}

interface Group {
  id: string;
  name: string;
  cover: string | null;
  steamAppId: number | null;
  clips: Clip[];
  latest: number;
}

export function groupByGame(clips: Clip[]): Group[] {
  const m = new Map<string, Group>();
  for (const c of clips) {
    const g = m.get(c.meta.gameId) ?? { id: c.meta.gameId, name: c.meta.gameName, cover: c.meta.cover, steamAppId: c.meta.steamAppId, clips: [], latest: 0 };
    g.clips.push(c);
    g.latest = Math.max(g.latest, c.meta.createdAt);
    g.cover ??= c.meta.cover;
    m.set(c.meta.gameId, g);
  }
  return [...m.values()].sort((a, b) => b.latest - a.latest);
}

export function Library({ shots = false, clips, gameFilter, onGameFilter, onOpen, onChanged, snap, notify }: Props) {
  const noun = shots ? "screenshot" : "clip";
  const [viewing, setViewing] = useState<Clip | null>(null);
  const closeViewer = useCallback(() => setViewing(null), []);
  const open = shots ? setViewing : onOpen;
  const [q, setQ] = useState("");
  const search = useRef<HTMLInputElement>(null);

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return (clips ?? []).filter(
      (c) => (!gameFilter || c.meta.gameId === gameFilter) && (!needle || c.title.toLowerCase().includes(needle) || c.meta.gameName.toLowerCase().includes(needle)),
    );
  }, [clips, q, gameFilter]);
  const groups = useMemo(() => groupByGame(filtered), [filtered]);
  const allGroups = useMemo(() => groupByGame(clips ?? []), [clips]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const typing = (e.target as HTMLElement)?.tagName === "INPUT";
      if (e.key === "/" && !typing) {
        e.preventDefault();
        search.current?.focus();
      }
      if (typing && e.key === "Escape") (e.target as HTMLInputElement).blur();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  async function trash(c: Clip) {
    try {
      await api.trashClip(c.path);
      notify(`Moved ${c.fileName} to Trash`);
      onChanged();
    } catch (e) {
      notify(String(e), "error");
    }
  }

  const total = filtered.reduce((n, c) => n + c.sizeBytes, 0);

  return (
    <>
      <header className="topbar">
        <h1>{shots ? "Screenshots" : "Library"}</h1>
        <span className="sub">{filtered.length} {noun}{filtered.length === 1 ? "" : "s"}, {bytes(total)}</span>
        <span className="spacer" />
        <select className="select" value={gameFilter ?? ""} onChange={(e) => onGameFilter(e.target.value || null)} aria-label="Filter by game">
          <option value="">All games</option>
          {allGroups.map((g) => (
            <option key={g.id} value={g.id}>{g.name}</option>
          ))}
        </select>
        <div className="search">
          <Search size={16} strokeWidth={1.5} />
          <input ref={search} className="input" placeholder="Search" aria-label={`Search ${noun}s`} value={q} onChange={(e) => setQ(e.target.value)} />
          {!q && <span className="kbd">/</span>}
        </div>
        {snap && (
          <button className="btn btn-ghost btn-icon" title="Open clips folder" onClick={() => api.revealClip(snap.config.clipsDir).catch(() => {})}>
            <FolderOpen size={16} strokeWidth={1.5} />
          </button>
        )}
      </header>
      <div className="content">
        {clips === null ? null : clips.length === 0 ? (
          <EmptyLibrary snap={snap} shots={shots} />
        ) : filtered.length === 0 ? (
          <div className="empty"><div className="empty-inner"><h2>No {noun}s match</h2><p>Try another name or pick a different game</p></div></div>
        ) : (
          <div className="lib">
            {groups.map((g) => (
              <section className="group" key={g.id}>
                <div className="group-head">
                  <span className="group-cover">
                    <Cover name={g.name} cover={g.cover} steamAppId={g.steamAppId} />
                  </span>
                  <span className="group-title">{g.name}</span>
                  <span className="group-count">{g.clips.length}</span>
                </div>
                <div className="grid">
                  {g.clips.map((c) => (
                    <article
                      key={c.path}
                      className="card"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        // Enter on the trash button belongs to the button.
                        if (e.key === "Enter" && e.target === e.currentTarget) open(c);
                        if (e.key === "Delete") trash(c);
                      }}
                      onClick={() => open(c)}
                      aria-label={c.title}
                    >
                      <div className="card-thumb">
                        <Thumb path={c.path} />
                        {!shots && <span className="card-play"><PlayMark size={24} /></span>}
                        {c.meta.origin === "export" && <span className="card-origin">Edited</span>}
                        {!shots && c.meta.media && <span className="card-dur mono">{timecode(c.meta.media.duration, false)}</span>}
                      </div>
                      <div className="card-body">
                        <div className="card-text">
                          <div className="card-title" title={c.title}>{clipLabel(c.title, c.meta.gameName)}</div>
                          <div className="card-meta">
                            <span>{relativeTime(c.meta.createdAt)}</span>
                          <span className="sep">·</span>
                          <span>{bytes(c.sizeBytes)}</span>
                          {c.meta.media && (
                            <>
                              <span className="sep">·</span>
                              <span>{shots ? resolution(c.meta.media.width, c.meta.media.height) : `${c.meta.media.height}p${Math.round(c.meta.media.fps)}`}</span>
                            </>
                          )}
                          </div>
                        </div>
                        <button
                          className="btn btn-ghost btn-icon btn-danger"
                          aria-label={`Move ${c.title} to Trash`}
                          title="Move to Trash (Del)"
                          onClick={(e) => {
                            e.stopPropagation();
                            trash(c);
                          }}
                        >
                          <Trash2 size={16} strokeWidth={1.5} />
                        </button>
                      </div>
                    </article>
                  ))}
                </div>
              </section>
            ))}
          </div>
        )}
      </div>
      {viewing && <ShotViewer shot={viewing} onClose={closeViewer} />}
    </>
  );
}

function EmptyLibrary({ snap, shots }: { snap: Snapshot | null; shots: boolean }) {
  if (shots) {
    return (
      <div className="empty">
        <div className="empty-inner">
          <Mark size={64} />
          <h2>No screenshots yet</h2>
          <p>Press <Keys accel={snap?.hotkey.screenshotTrigger || snap?.config.screenshotHotkey || "F7"} /> in a game to save a picture of your screen.</p>
          <p className="faint">
            You can also bind <span className="code">clipguin --screenshot</span> in your desktop's shortcut settings.
          </p>
        </div>
      </div>
    );
  }
  const key = snap?.hotkey.trigger || snap?.config.hotkey || "F8";
  return (
    <div className="empty">
      <div className="empty-inner">
        <Mark size={64} />
        <h2>No clips yet</h2>
        <p>
          Launch a game and Clipguin starts the replay buffer on its own. Press <Keys accel={key} /> to keep the last{" "}
          {snap ? snap.config.bufferSecs : 30} seconds.
        </p>
        <p className="faint" style={{ fontSize: 12 }}>
          You can also bind <span className="code">clipguin --save-clip</span> in your desktop's shortcut settings.
        </p>
      </div>
    </div>
  );
}

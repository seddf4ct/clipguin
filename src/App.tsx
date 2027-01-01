import { useCallback, useEffect, useMemo, useState } from "react";
import { NAV, Sidebar, type View } from "./components/Sidebar";
import { Library } from "./views/Library";
import { Editor } from "./views/Editor";
import { Games } from "./views/Games";
import { Settings } from "./views/Settings";
import { useClips, useNotice, useSnapshot } from "./lib/store";
import { api, listen } from "./lib/api";
import type { Clip, Config } from "./lib/types";

export function App() {
  const [snap, setSnap] = useSnapshot();
  const { clips: files, refresh, setClips } = useClips();
  const [clips, shots] = useMemo(() => {
    const of = (shot: boolean) => files?.filter((c) => (c.meta.origin === "screenshot") === shot) ?? null;
    return [of(false), of(true)];
  }, [files]);
  const { notice, show } = useNotice();
  const [view, setView] = useState<View>("library");
  const [editing, setEditing] = useState<Clip | null>(null);
  const [gameFilter, setGameFilter] = useState<string | null>(null);

  const go = useCallback((v: View) => {
    setEditing(null);
    setGameFilter(null);
    setView(v);
  }, []);

  const saveConfig = useCallback(
    async (c: Partial<Config>) => {
      try {
        setSnap(await api.setConfig(c));
      } catch (e) {
        show(String(e), "error");
      }
    },
    [setSnap, show],
  );

  const saveClip = useCallback(async () => {
    try {
      const c = await api.saveClip();
      show(`Saved ${c.title}`);
    } catch (e) {
      show(String(e), "error");
    }
  }, [show]);

  const toggleBuffer = useCallback(async () => {
    try {
      setSnap(snap?.recorder.running ? await api.stopBuffer() : await api.startBuffer());
    } catch (e) {
      show(String(e), "error");
    }
  }, [snap, setSnap, show]);

  // The game or the window closed: next time you see the app, it's the library.
  useEffect(() => {
    const un = listen("show-library", () => go("library"));
    return () => {
      un.then((f) => f());
    };
  }, [go]);

  // Global view shortcuts: Ctrl+1..4 (editor has its own keymap).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (editing || !(e.ctrlKey || e.metaKey)) return;
      const to = NAV[Number(e.key) - 1];
      if (to) {
        e.preventDefault();
        go(to.id);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [editing, go]);

  const openGame = (gameId: string) => {
    setGameFilter(gameId);
    setView("library");
  };

  return (
    <div className="app">
      <Sidebar
        view={editing ? "library" : view}
        onView={go}
        snap={snap}
        editing={!!editing}
        onSave={saveClip}
        onToggle={toggleBuffer}
      />
      <main className="main">
        {snap?.recorder.lastError && <div className="main-error" role="alert">{snap.recorder.lastError}</div>}
        {editing ? (
          <Editor
            clip={editing}
            onClose={() => setEditing(null)}
            onExported={(c) => {
              refresh();
              show(`Exported ${c.fileName}`);
            }}
            onRenamed={(c) => {
              setEditing(c);
              setClips((cs) => cs?.map((x) => (x.path === c.path ? c : x)) ?? null);
            }}
            notify={show}
          />
        ) : view === "library" || view === "screenshots" ? (
          <Library
            key={view}
            shots={view === "screenshots"}
            clips={view === "screenshots" ? shots : clips}
            gameFilter={gameFilter}
            onGameFilter={setGameFilter}
            onOpen={setEditing}
            onChanged={refresh}
            snap={snap}
            notify={show}
          />
        ) : view === "games" ? (
          <Games clips={clips ?? []} snap={snap} onSaveConfig={saveConfig} onOpenGame={openGame} />
        ) : (
          snap && <Settings snap={snap} onSave={saveConfig} notify={show} />
        )}
      </main>
      {notice && (
        <div className="toastbar" data-kind={notice.kind} key={notice.id} role="status">
          {notice.text}
        </div>
      )}
    </div>
  );
}

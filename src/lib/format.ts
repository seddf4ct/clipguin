/** 83.456 -> "01:23.45" (always tabular, for the mono font). */
export function timecode(sec: number, withFrac = true): string {
  if (!isFinite(sec) || sec < 0) sec = 0;
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  const base = `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  if (!withFrac) return base;
  const cs = Math.floor((sec * 100) % 100);
  return `${base}.${String(cs).padStart(2, "0")}`;
}

export function duration(sec: number): string {
  if (sec >= 60) {
    const m = Math.floor(sec / 60);
    const s = Math.round(sec % 60);
    return s ? `${m}m ${s}s` : `${m}m`;
  }
  return `${Math.round(sec)}s`;
}

export function bufferLabel(sec: number): string {
  return sec >= 60 && sec % 60 === 0 ? `${sec / 60}m` : `${sec}s`;
}

export function bytes(n: number): string {
  if (n < 1024) return `${n} B`;
  const u = ["KB", "MB", "GB", "TB"];
  let v = n / 1024;
  let i = 0;
  while (v >= 1024 && i < u.length - 1) {
    v /= 1024;
    i++;
  }
  return `${v.toFixed(v >= 100 ? 0 : 1)} ${u[i]}`;
}

export function relativeTime(ms: number, now = Date.now()): string {
  const d = Math.max(0, now - ms) / 1000;
  if (d < 60) return "just now";
  if (d < 3600) return `${Math.floor(d / 60)}m ago`;
  if (d < 86400) return `${Math.floor(d / 3600)}h ago`;
  if (d < 86400 * 7) return `${Math.floor(d / 86400)}d ago`;
  return new Date(ms).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
}

/** "Elden Ring 2026-12-12 23-40-12 (trim)" -> "Dec 12, 23:40 (trim)"; renamed clips keep their name. */
export function clipLabel(title: string, game: string): string {
  const m = title.startsWith(`${game} `) && /^(\d{4})-(\d\d)-(\d\d) (\d\d)-(\d\d)-\d\d(.*)$/.exec(title.slice(game.length + 1));
  if (!m) return title;
  const day = new Date(+m[1], +m[2] - 1, +m[3]).toLocaleDateString(undefined, {
    month: "short", day: "numeric", year: +m[1] === new Date().getFullYear() ? undefined : "numeric",
  });
  return `${day}, ${m[4]}:${m[5]}${m[6]}`;
}

export function resolution(w: number, h: number): string {
  return `${w}×${h}`;
}

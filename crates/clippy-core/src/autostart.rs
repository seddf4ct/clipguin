//! Launch at login via the freedesktop autostart folder
//! (`~/.config/autostart/clipguin.desktop`), which KDE, GNOME and most
//! session managers honor. The file itself is the setting, so turning it off
//! in the desktop's own Autostart settings is reflected here too.
use std::path::{Path, PathBuf};

fn file() -> Option<PathBuf> {
    dirs::config_dir().map(|d| d.join("autostart").join("clipguin.desktop"))
}

/// Up to 0.3.2 the app was called Clippy: take over its entry, but not the one
/// of an unrelated app with that name.
pub fn migrate() {
    let Some(old) = file().map(|f| f.with_file_name("clippy.desktop")) else { return };
    if std::fs::read_to_string(&old).is_ok_and(|s| s.contains("Comment=Game clipping for Linux")) {
        if let Err(e) = set(true).and_then(|_| Ok(std::fs::remove_file(&old)?)) {
            log::warn!("could not take over {}: {e}", old.display());
        }
    }
}

pub fn is_enabled() -> bool {
    file().is_some_and(|f| f.exists())
}

pub fn set(enabled: bool) -> anyhow::Result<()> {
    let f = file().ok_or_else(|| anyhow::anyhow!("no config directory"))?;
    if !enabled {
        return match std::fs::remove_file(&f) {
            Err(e) if e.kind() != std::io::ErrorKind::NotFound => Err(e.into()),
            _ => Ok(()),
        };
    }
    std::fs::create_dir_all(f.parent().unwrap())?;
    std::fs::write(&f, entry(&std::env::current_exe()?))?;
    Ok(())
}

/// Starts hidden in the tray; the main window opens from the tray icon.
fn entry(exe: &Path) -> String {
    let exe = exe.to_string_lossy().replace('\\', "\\\\").replace('"', "\\\"");
    format!(
        "[Desktop Entry]\nType=Application\nName=Clipguin\nComment=Game clipping for Linux\nExec=\"{exe}\" --hidden\nIcon=clipguin\nTerminal=false\nX-GNOME-Autostart-enabled=true\n"
    )
}

#[test]
fn entry_quotes_exec() {
    let e = entry(Path::new("/opt/My Apps/clipguin"));
    assert!(e.contains("Exec=\"/opt/My Apps/clipguin\" --hidden\n"), "{e}");
}

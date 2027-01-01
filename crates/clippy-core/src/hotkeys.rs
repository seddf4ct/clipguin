//! Global shortcuts through the xdg-desktop-portal GlobalShortcuts
//! interface (KDE Plasma, GNOME 48+, Hyprland via xdph). X11 fallback lives
//! in the Tauri app (tauri-plugin-global-shortcut).
use ashpd::desktop::global_shortcuts::{GlobalShortcuts, NewShortcut};
use ashpd::zbus;
use futures_util::StreamExt;

pub const SAVE_CLIP_ID: &str = "save-clip";
pub const SCREENSHOT_ID: &str = "screenshot";

/// `Ctrl+Shift+F8` -> `CTRL+SHIFT+F8` (freedesktop shortcuts spec: upper-case
/// modifiers, XKB keysym names for keys; letters are lower-case keysyms).
pub fn accelerator_to_portal(accel: &str) -> Option<String> {
    let parts: Vec<&str> = accel.split('+').map(str::trim).filter(|s| !s.is_empty()).collect();
    let (key, mods) = parts.split_last()?;
    let mut out: Vec<String> = vec![];
    for m in mods {
        out.push(
            match m.to_lowercase().as_str() {
                "ctrl" | "control" | "cmdorctrl" | "commandorcontrol" => "CTRL",
                "shift" => "SHIFT",
                "alt" | "option" => "ALT",
                "super" | "meta" | "cmd" | "command" | "logo" | "win" => "LOGO",
                _ => return None,
            }
            .to_string(),
        );
    }
    let k = match key.to_lowercase().as_str() {
        s if s.len() == 1 && s.chars().all(|c| c.is_ascii_alphanumeric()) => s.to_string(),
        s if s.starts_with('f') && s[1..].parse::<u8>().map(|n| (1..=24).contains(&n)).unwrap_or(false) => s.to_uppercase(),
        "space" => "space".into(),
        "enter" | "return" => "Return".into(),
        "tab" => "Tab".into(),
        "escape" | "esc" => "Escape".into(),
        "backspace" => "BackSpace".into(),
        "delete" => "Delete".into(),
        "insert" => "Insert".into(),
        "home" => "Home".into(),
        "end" => "End".into(),
        "pageup" => "Prior".into(),
        "pagedown" => "Next".into(),
        "printscreen" | "print" => "Print".into(),
        "pause" => "Pause".into(),
        "scrolllock" => "Scroll_Lock".into(),
        "up" | "arrowup" => "Up".into(),
        "down" | "arrowdown" => "Down".into(),
        "left" | "arrowleft" => "Left".into(),
        "right" | "arrowright" => "Right".into(),
        s if s.starts_with("numpad") && s.len() == 7 => format!("KP_{}", &s[6..]),
        _ => return None,
    };
    out.push(k);
    Some(out.join("+"))
}

/// A portal connection that says who we are: the name of the installed
/// `Clipguin.desktop`. Otherwise the portal guesses from how we were launched,
/// and refuses some launches. ashpd's own call rejects names without a dot.
pub async fn connect() -> zbus::Result<zbus::Connection> {
    let conn = zbus::Connection::session().await?;
    let none = std::collections::HashMap::<&str, zbus::Variant>::new();
    let registry = Some("org.freedesktop.host.portal.Registry");
    if let Err(e) = conn.call_method(Some("org.freedesktop.portal.Desktop"), "/org/freedesktop/portal/desktop", registry, "Register", &("Clipguin", none)).await {
        // Older portals have no registry, and a dev build may not be installed.
        log::warn!("portal registration: {e}");
    }
    Ok(conn)
}

/// Bind the (id, description, accelerator) shortcuts and forward activations. Runs until the portal session
/// ends or the task is aborted (drop the JoinHandle via `abort()` to rebind).
pub async fn run_portal(
    wanted: [(&'static str, &'static str, String); 2],
    on_bound: impl Fn([String; 2]) + Send + 'static,
    on_activate: impl Fn(&str) + Send + 'static,
) -> anyhow::Result<()> {
    let portal = GlobalShortcuts::with_connection(connect().await?).await?;
    let session = portal.create_session(Default::default()).await?;
    let shortcuts = wanted.each_ref().map(|(id, desc, accel)| NewShortcut::new(*id, *desc).preferred_trigger(accelerator_to_portal(accel).as_deref()));
    let bound = portal.bind_shortcuts(&session, &shortcuts, None, Default::default()).await?.response()?;
    // What the desktop really bound, in the order asked.
    let triggers = wanted.each_ref().map(|(id, ..)| bound.shortcuts().iter().find(|s| s.id() == *id).map(|s| s.trigger_description().to_string()).unwrap_or_default());
    log::info!("portal shortcuts bound: {triggers:?}");
    on_bound(triggers);
    let mut activated = portal.receive_activated().await?;
    while let Some(a) = activated.next().await {
        on_activate(a.shortcut_id());
    }
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::accelerator_to_portal as p;
    #[test]
    fn converts() {
        assert_eq!(p("F8").as_deref(), Some("F8"));
        assert_eq!(p("Ctrl+Shift+S").as_deref(), Some("CTRL+SHIFT+s"));
        assert_eq!(p("Alt+PageUp").as_deref(), Some("ALT+Prior"));
        assert_eq!(p("Super+Numpad5").as_deref(), Some("LOGO+KP_5"));
        assert_eq!(p("Hyper+X"), None);
        assert_eq!(p(""), None);
    }
}

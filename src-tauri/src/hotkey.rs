//! Save-clip and screenshot shortcuts: xdg-desktop-portal GlobalShortcuts first (works on
//! Wayland and on X11 desktops that ship the portal), X11 key grab second,
//! and always the `clipguin --save-clip` / `--screenshot` CLI for DE/WM keybinding settings.
use crate::state::{self, AppState, HotkeyStatus};
use clippy_core::deps::SessionType;
use clippy_core::hotkeys::{run_portal, SAVE_CLIP_ID, SCREENSHOT_ID};
use tauri::{AppHandle, Manager};
use tauri_plugin_global_shortcut::{GlobalShortcutExt, ShortcutState};

/// Human label for the toast badge.
pub fn display_trigger(app: &AppHandle) -> String {
    let st = app.state::<AppState>();
    let h = st.hotkey.lock().unwrap().clone();
    if h.backend == "portal" && !h.trigger.is_empty() {
        h.trigger
    } else {
        st.config.lock().unwrap().hotkey.clone()
    }
}

fn set_status(app: &AppHandle, s: HotkeyStatus) {
    *app.state::<AppState>().hotkey.lock().unwrap() = s;
    state::emit_state(app);
}

fn activate(app: &AppHandle, id: &str) {
    let action = match id {
        SAVE_CLIP_ID => state::save_clip,
        SCREENSHOT_ID => state::take_screenshot,
        _ => return,
    };
    let app = app.clone();
    std::thread::spawn(move || {
        let _ = action(&app);
    });
}

fn unbind_x11(app: &AppHandle) {
    for old in app.state::<AppState>().x11_shortcuts.lock().unwrap().drain(..) {
        let _ = app.global_shortcut().unregister(old.as_str());
    }
}

fn bind_x11(app: &AppHandle, accel: &str, id: &'static str) -> Result<(), String> {
    app.global_shortcut()
        .on_shortcut(accel, move |app, _sc, ev| {
            if ev.state == ShortcutState::Pressed {
                activate(app, id);
            }
        })
        .map_err(|e| e.to_string())?;
    app.state::<AppState>().x11_shortcuts.lock().unwrap().push(accel.to_string());
    Ok(())
}

/// (Re)bind the shortcuts from the current config.
pub fn rebind(app: &AppHandle) {
    let st = app.state::<AppState>();
    if let Some(t) = st.hotkey_task.lock().unwrap().take() {
        t.abort();
    }
    unbind_x11(app);
    let (accel, shot) = {
        let c = st.config.lock().unwrap();
        (c.hotkey.clone(), c.screenshot_hotkey.clone())
    };
    let session = st.session;

    let app2 = app.clone();
    let skip_portal = std::env::var_os("CLIPGUIN_NO_PORTAL").is_some();
    let task = tauri::async_runtime::spawn(async move {
        let a_bound = app2.clone();
        let a_act = app2.clone();
        let res = if skip_portal {
            Err(anyhow::anyhow!("disabled by CLIPGUIN_NO_PORTAL"))
        } else {
            run_portal(
            [(SAVE_CLIP_ID, "Save the last N seconds as a clip", accel.clone()), (SCREENSHOT_ID, "Take a screenshot", shot.clone())],
            move |[trigger, screenshot_trigger]| {
                let trigger = if trigger.is_empty() { accel_label(&a_bound) } else { trigger };
                set_status(&a_bound, HotkeyStatus { backend: "portal".into(), trigger, screenshot_trigger, error: None });
            },
            move |id| activate(&a_act, id),
            )
            .await
        };
        let err = match res {
            Ok(()) => "portal session closed".to_string(),
            Err(e) => e.to_string(),
        };
        log::warn!("GlobalShortcuts portal unavailable: {err}");
        // Fallbacks.
        let app3 = app2.clone();
        let accel2 = accel.clone();
        let _ = app2.run_on_main_thread(move || {
            if session == SessionType::X11 {
                unbind_x11(&app3);
                let screenshot_trigger = match bind_x11(&app3, &shot, SCREENSHOT_ID) {
                    Ok(()) => shot,
                    Err(e) => {
                        log::warn!("screenshot shortcut: {e}");
                        String::new()
                    }
                };
                match bind_x11(&app3, &accel2, SAVE_CLIP_ID) {
                    Ok(()) => set_status(&app3, HotkeyStatus { backend: "x11".into(), trigger: accel2, screenshot_trigger, error: None }),
                    Err(e) => set_status(&app3, HotkeyStatus { backend: "cli".into(), screenshot_trigger, error: Some(e), ..Default::default() }),
                }
            } else {
                set_status(&app3, HotkeyStatus { backend: "cli".into(), error: Some(err), ..Default::default() });
            }
        });
    });
    *st.hotkey_task.lock().unwrap() = Some(task);
}

fn accel_label(app: &AppHandle) -> String {
    app.state::<AppState>().config.lock().unwrap().hotkey.clone()
}

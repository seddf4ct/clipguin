// Prevents an extra console window on Windows release builds (no-op on Linux).
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use clippy_core::ipc;
use std::time::Duration;

const HELP: &str = "Clipguin - game clipping for Linux

USAGE:
    clipguin                 Start Clipguin (or focus the running instance)
    clipguin --hidden        Start minimized to the tray
    clipguin --save-clip     Save the replay buffer of the running instance
    clipguin --screenshot    Take a screenshot with the running instance
    clipguin --toggle-buffer Start/stop the replay buffer
    clipguin --status        Print the running instance's status

Bind `clipguin --save-clip` to a key in your desktop's shortcut settings if the
global shortcut portal is unavailable (e.g. on some wlroots compositors).";

fn remote(cmd: &str) -> ! {
    match ipc::send(&ipc::socket_path(), cmd, Duration::from_secs(20)) {
        Ok(reply) => {
            println!("{reply}");
            std::process::exit(if reply.starts_with("ok") { 0 } else { 1 })
        }
        Err(e) => {
            eprintln!("clipguin: {e}");
            std::process::exit(2)
        }
    }
}

fn main() {
    let args: Vec<String> = std::env::args().skip(1).collect();
    for a in &args {
        match a.as_str() {
            "--save-clip" => remote("save-clip"),
            "--screenshot" => remote("screenshot"),
            "--toggle-buffer" => remote("toggle-buffer"),
            "--status" => remote("status"),
            "-h" | "--help" => {
                println!("{HELP}");
                return;
            }
            _ => {}
        }
    }
    clippy_app_lib::run(args.iter().any(|a| a == "--hidden"));
}

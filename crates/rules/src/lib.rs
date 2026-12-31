//! Rules that work something out. Each exists once and runs in the apps, on a server and, as
//! WebAssembly, in the screens, so they never disagree.
//!
//! Nothing here reads a file, the clock or the network. What day it is comes in as an argument.

pub mod calculate;
pub mod days;
pub mod fraction;

#[cfg(target_arch = "wasm32")]
mod wasm;

//! The app itself, on this device.

use serde::Serialize;
use ts_rs::TS;

use crate::{Command, Level, Nothing};

#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize, TS)]
#[serde(rename_all = "lowercase")]
pub enum Platform {
    Mac,
    Windows,
    Linux,
    Iphone,
    Ipad,
    Android,
    Web,
}

/// Something that not every platform can do. The screens hide what isn't in the list.
#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize, TS)]
#[serde(rename_all = "lowercase")]
pub enum Ability {
    /// Runs commands in a terminal.
    Terminal,
    /// Has an icon in the menu bar or the tray.
    Tray,
    /// Opens the vault with a face, a finger or Windows Hello.
    Biometric,
    /// Has widgets on the home screen.
    Widgets,
    /// Draws with a pen that knows how hard it is pressed.
    Pen,
    /// Brings its own updates, instead of a store or the system.
    Updates,
}

/// What Mugai knows about itself and this device.
#[derive(Clone, Debug, PartialEq, Eq, Serialize, TS)]
pub struct App {
    pub version: String,
    pub platform: Platform,
    /// Language and region of the device, such as `en-IN`.
    pub region: String,
    /// What a new personal workspace calls its person. Empty until somebody says so.
    pub name: Option<String>,
    pub can: Vec<Ability>,
}

pub struct Get;

impl Command for Get {
    const NAME: &'static str = "app.get";
    const LEVEL: Level = Level::Device;
    type Input = Nothing;
    type Output = App;
}

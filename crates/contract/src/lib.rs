//! What goes in and out of every command. The TypeScript side is made from these types, so the
//! screens and the core can't drift apart. There is no logic here.

pub mod app;
pub mod error;
pub mod export;

pub use error::{Error, ErrorCode};

use serde::{Deserialize, Serialize, de::DeserializeOwned};
use ts_rs::TS;

/// Who may call a command. It is checked in one place in the core.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Level {
    /// No sign-in needed. Server only.
    Anyone,
    /// Everybody in the workspace, guests too.
    Person,
    Read,
    Comment,
    Edit,
    /// Everybody in the workspace except guests.
    Member,
    Lead,
    Delete,
    /// Opening a vault.
    Open,
    /// Changing a vault.
    Change,
    Admin,
    Owner,
    /// Somebody who is signed in, for their own account.
    Account,
    /// Who looks after the server.
    Keeper,
    /// The person at this device. A server never offers it.
    Device,
}

/// One thing Mugai can do.
pub trait Command {
    const NAME: &'static str;
    const LEVEL: Level;
    type Input: DeserializeOwned + TS;
    type Output: Serialize + TS;
}

/// A command that takes nothing.
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq, Serialize, Deserialize, TS)]
#[serde(deny_unknown_fields)]
#[ts(type = "Record<string, never>")]
pub struct Nothing {}

/// The command that takes a change back.
#[derive(Clone, Debug, PartialEq, Serialize, TS)]
pub struct Undo {
    pub command: String,
    #[ts(type = "unknown")]
    pub input: serde_json::Value,
}

/// The answer to every command.
#[derive(Clone, Debug, PartialEq)]
pub enum Reply {
    Done {
        value: serde_json::Value,
        undo: Option<Undo>,
    },
    Failed(Error),
}

impl Serialize for Reply {
    fn serialize<S: serde::Serializer>(&self, to: S) -> Result<S::Ok, S::Error> {
        #[derive(Serialize)]
        struct Out<'a> {
            ok: bool,
            #[serde(skip_serializing_if = "Option::is_none")]
            value: Option<&'a serde_json::Value>,
            #[serde(skip_serializing_if = "Option::is_none")]
            undo: Option<&'a Undo>,
            #[serde(skip_serializing_if = "Option::is_none")]
            error: Option<&'a Error>,
        }
        match self {
            Self::Done { value, undo } => Out {
                ok: true,
                value: Some(value),
                undo: undo.as_ref(),
                error: None,
            },
            Self::Failed(error) => Out {
                ok: false,
                value: None,
                undo: None,
                error: Some(error),
            },
        }
        .serialize(to)
    }
}

use std::collections::BTreeMap;

use serde::Serialize;
use ts_rs::TS;

macro_rules! codes {
    ($($(#[$doc:meta])* $name:ident = $code:literal, $http:literal;)*) => {
        /// Why a command didn't work. The screens turn a code into words.
        #[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize, TS)]
        pub enum ErrorCode {
            $($(#[$doc])* #[serde(rename = $code)] $name,)*
        }

        impl ErrorCode {
            pub const ALL: &[Self] = &[$(Self::$name),*];

            pub fn code(self) -> &'static str {
                match self { $(Self::$name => $code),* }
            }

            pub fn http(self) -> u16 {
                match self { $(Self::$name => $http),* }
            }
        }
    };
}

codes! {
    /// Input isn't allowed; `field` says which.
    Invalid = "E_INVALID", 400;
    /// It doesn't exist, or the person may not know that it does.
    NotFound = "E_NOT_FOUND", 404;
    /// The person can see it but may not do this.
    Forbidden = "E_FORBIDDEN", 403;
    SignedOut = "E_SIGNED_OUT", 401;
    /// A code, password or passphrase is wrong.
    WrongCode = "E_WRONG_CODE", 400;
    /// The person has to prove again who they are.
    Fresh = "E_FRESH", 403;
    /// Too many tries; `facts.seconds` says how long.
    Wait = "E_WAIT", 429;
    /// An invitation, link or code has ended.
    Expired = "E_EXPIRED", 410;
    /// The vault is locked, or the page is.
    Locked = "E_LOCKED", 423;
    /// It was changed since; `facts` holds the new version.
    Changed = "E_CHANGED", 409;
    /// It would be inside itself.
    Loop = "E_LOOP", 400;
    /// The name, number or folder is taken, or something of the kind is already running.
    InUse = "E_IN_USE", 409;
    /// No room; `facts.where` is `device`, `carrier` or `server`.
    Full = "E_FULL", 507;
    /// It needs a connection and there is none.
    Offline = "E_OFFLINE", 503;
    /// Another service failed.
    Outside = "E_OUTSIDE", 502;
    /// None left; `facts.what` says of what.
    Limit = "E_LIMIT", 402;
    /// A person has to agree first; `facts.what` says why.
    AskFirst = "E_ASK_FIRST", 409;
    /// The system has to allow it: microphone, notifications, folder.
    NeedsSystem = "E_NEEDS_SYSTEM", 403;
    /// Not on this platform or not in this version.
    Unavailable = "E_UNAVAILABLE", 501;
    /// App and server no longer understand each other.
    OldApp = "E_OLD_APP", 426;
    /// The file was written by a newer version.
    NewerData = "E_NEWER_DATA", 409;
    /// A file, document or model can't be read or fails its check.
    Damaged = "E_DAMAGED", 422;
    /// A mistake in Mugai. The report says where.
    Broken = "E_BROKEN", 500;
}

#[derive(Clone, Debug, PartialEq, Serialize, TS)]
pub struct Error {
    pub code: ErrorCode,
    #[serde(skip_serializing_if = "Option::is_none")]
    #[ts(optional)]
    pub field: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    #[ts(optional, type = "Record<string, unknown>")]
    pub facts: Option<BTreeMap<String, serde_json::Value>>,
}

impl Error {
    pub fn new(code: ErrorCode) -> Self {
        Self {
            code,
            field: None,
            facts: None,
        }
    }

    pub fn invalid(field: impl Into<String>) -> Self {
        Self {
            field: Some(field.into()),
            ..Self::new(ErrorCode::Invalid)
        }
    }

    pub fn with(mut self, name: &str, fact: impl Into<serde_json::Value>) -> Self {
        self.facts
            .get_or_insert_default()
            .insert(name.to_owned(), fact.into());
        self
    }
}

impl From<ErrorCode> for Error {
    fn from(code: ErrorCode) -> Self {
        Self::new(code)
    }
}

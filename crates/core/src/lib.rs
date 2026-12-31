//! Every command of Mugai. The apps call [`Core::run`] inside the app, and with the feature
//! `dev-web` a browser on this computer calls it over HTTP. Nothing here knows which it was.

mod app;
#[cfg(feature = "dev-web")]
pub mod dev_web;
mod permission;

use std::path::PathBuf;
use std::sync::{Mutex, PoisonError};

use mugai_contract::app::{Ability, Platform};
use mugai_contract::{Command, Error, ErrorCode, Reply};
use mugai_store::{Kind, Store, StoreError};
use serde_json::Value;

/// What the shell around the core knows and the core can't find out by itself.
#[derive(Clone, Debug)]
pub struct Shell {
    /// Where the databases of this device are.
    pub data: PathBuf,
    pub version: String,
    pub platform: Platform,
    pub can: Vec<Ability>,
}

/// Who is calling.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Caller {
    /// The person at this device.
    Device,
}

pub struct Core {
    shell: Shell,
    device: Mutex<Store>,
}

impl Core {
    /// Opens what belongs to this device, or makes it at the first start.
    pub fn start(shell: Shell) -> Result<Self, Error> {
        std::fs::create_dir_all(&shell.data).map_err(|e| match e.kind() {
            std::io::ErrorKind::StorageFull => full(),
            _ => Error::new(ErrorCode::NeedsSystem).with("what", "folder"),
        })?;
        let device =
            Store::open(&shell.data.join("device.db"), Kind::Device).map_err(from_store)?;
        Ok(Self {
            shell,
            device: Mutex::new(device),
        })
    }

    /// Runs a command by its name. This is the only way in.
    pub fn run(&self, caller: Caller, command: &str, input: Value) -> Reply {
        let done = match command {
            mugai_contract::app::Get::NAME => {
                self.call::<mugai_contract::app::Get>(caller, input, |core, _| app::get(core))
            }
            _ => Err(Error::new(ErrorCode::NotFound).with("what", "command")),
        };
        match done {
            Ok(value) => Reply::Done { value, undo: None },
            Err(error) => Reply::Failed(error),
        }
    }

    /// Permission first, then the input, then the work: the same for every command.
    fn call<C: Command>(
        &self,
        caller: Caller,
        input: Value,
        work: impl FnOnce(&Self, C::Input) -> Result<C::Output, Error>,
    ) -> Result<Value, Error> {
        permission::check(caller, C::LEVEL)?;
        // A command that takes nothing may be called with nothing.
        let input = if input.is_null() {
            Value::Object(Default::default())
        } else {
            input
        };
        let input = serde_json::from_value(input).map_err(|_| Error::invalid("input"))?;
        serde_json::to_value(work(self, input)?).map_err(|_| Error::new(ErrorCode::Broken))
    }

    fn device<T>(
        &self,
        work: impl FnOnce(&mut Store) -> Result<T, StoreError>,
    ) -> Result<T, Error> {
        // A command that stopped halfway has rolled its transaction back, so the store is sound.
        let mut store = self.device.lock().unwrap_or_else(PoisonError::into_inner);
        work(&mut store).map_err(from_store)
    }
}

fn full() -> Error {
    Error::new(ErrorCode::Full).with("where", "device")
}

fn from_store(e: StoreError) -> Error {
    match e {
        StoreError::Newer { .. } => ErrorCode::NewerData.into(),
        StoreError::Damaged => Error::new(ErrorCode::Damaged).with("what", "file"),
        StoreError::Full => full(),
        StoreError::Sqlite(_) => ErrorCode::Broken.into(),
    }
}

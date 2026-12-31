//! The databases. This is the only crate that knows SQLite.
//!
//! Migrations only go forward, each in one transaction. A file that a newer version wrote is
//! refused and left as it is.

mod migrations;

use std::path::Path;
use std::time::Duration;

use rusqlite::{Connection, OpenFlags, OptionalExtension, TransactionBehavior};

pub use migrations::Kind;
/// For crates that fill a database directly, such as the one with sample data.
pub use rusqlite;

#[derive(Debug, thiserror::Error)]
pub enum StoreError {
    #[error("the file has version {found}, and this version of Mugai knows {known}")]
    Newer { found: u32, known: u32 },
    #[error("the file isn't a database of Mugai, or it is damaged")]
    Damaged,
    #[error("the device is full")]
    Full,
    #[error(transparent)]
    Sqlite(rusqlite::Error),
}

impl From<rusqlite::Error> for StoreError {
    fn from(e: rusqlite::Error) -> Self {
        use rusqlite::ErrorCode::*;
        match e.sqlite_error_code() {
            Some(DiskFull) => Self::Full,
            Some(DatabaseCorrupt | NotADatabase) => Self::Damaged,
            _ => Self::Sqlite(e),
        }
    }
}

pub type Result<T> = std::result::Result<T, StoreError>;

/// An open database that has the newest schema.
#[derive(Debug)]
pub struct Store {
    connection: Connection,
}

impl Store {
    /// Opens the file, or makes it, and brings it up to date.
    pub fn open(path: &Path, kind: Kind) -> Result<Self> {
        // The version is read before anything can be written, so a newer file stays untouched.
        if path.exists() {
            let flags = OpenFlags::SQLITE_OPEN_READ_WRITE | OpenFlags::SQLITE_OPEN_NO_MUTEX;
            migrations::check(&Connection::open_with_flags(path, flags)?, kind)?;
        }
        Self::prepare(Connection::open(path)?, kind)
    }

    /// A database that is gone when it is closed.
    pub fn in_memory(kind: Kind) -> Result<Self> {
        Self::prepare(Connection::open_in_memory()?, kind)
    }

    fn prepare(mut connection: Connection, kind: Kind) -> Result<Self> {
        connection.busy_timeout(Duration::from_secs(5))?;
        // With WAL, reading goes on while something is written. FULL waits until a change is on the
        // disk, so a power cut takes nothing that was saved.
        connection.pragma_update(None, "journal_mode", "WAL")?;
        connection.pragma_update(None, "synchronous", "FULL")?;
        migrations::run(&mut connection, kind)?;
        Ok(Self { connection })
    }

    pub fn version(&self) -> Result<u32> {
        migrations::version(&self.connection)
    }

    /// Everything in `work` is written, or nothing.
    pub fn write<T, E: From<StoreError>>(
        &mut self,
        work: impl FnOnce(&rusqlite::Transaction) -> std::result::Result<T, E>,
    ) -> std::result::Result<T, E> {
        let tx = self
            .connection
            .transaction_with_behavior(TransactionBehavior::Immediate)
            .map_err(StoreError::from)?;
        let out = work(&tx)?;
        tx.commit().map_err(StoreError::from)?;
        Ok(out)
    }

    pub fn read<T>(&self, work: impl FnOnce(&Connection) -> rusqlite::Result<T>) -> Result<T> {
        Ok(work(&self.connection)?)
    }

    /// A setting of this device, as JSON.
    pub fn device_setting(&self, key: &str) -> Result<Option<String>> {
        self.read(|c| {
            c.query_row(
                "SELECT value FROM device_settings WHERE key = ?1",
                [key],
                |r| r.get(0),
            )
            .optional()
        })
    }
}

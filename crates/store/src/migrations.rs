use rusqlite::{Connection, TransactionBehavior};

use crate::{Result, StoreError};

/// Which database a file is. Each has its own migrations.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Kind {
    Device,
    Workspace,
}

/// In their order. One that was released never changes; what comes later is a new file.
const DEVICE: &[&str] = &[include_str!("../migrations/device/0001_start.sql")];
const WORKSPACE: &[&str] = &[
    include_str!("../migrations/workspace/0001_start.sql"),
    include_str!("../migrations/workspace/0002_tables_issues_files.sql"),
];

impl Kind {
    pub(crate) fn migrations(self) -> &'static [&'static str] {
        match self {
            Self::Device => DEVICE,
            Self::Workspace => WORKSPACE,
        }
    }

    /// Written into the file, so a workspace is never opened as something else.
    fn mark(self) -> i32 {
        match self {
            Self::Device => 0x4d47_4456,    // MGDV
            Self::Workspace => 0x4d47_5753, // MGWS
        }
    }
}

pub(crate) fn version(c: &Connection) -> Result<u32> {
    Ok(c.pragma_query_value(None, "user_version", |r| r.get(0))?)
}

/// Refuses a file from a newer version, and one that isn't ours.
pub(crate) fn check(c: &Connection, kind: Kind) -> Result<()> {
    let (found, known) = (version(c)?, kind.migrations().len() as u32);
    let mark: i32 = c.pragma_query_value(None, "application_id", |r| r.get(0))?;
    let tables: i64 = c.query_row("SELECT count(*) FROM sqlite_schema", [], |r| r.get(0))?;
    if mark != kind.mark() && (mark != 0 || found != 0 || tables != 0) {
        return Err(StoreError::Damaged);
    }
    if found > known {
        return Err(StoreError::Newer { found, known });
    }
    Ok(())
}

pub(crate) fn run(c: &mut Connection, kind: Kind) -> Result<()> {
    check(c, kind)?;
    for (i, sql) in kind.migrations().iter().enumerate() {
        let to = i as u32 + 1;
        let tx = c.transaction_with_behavior(TransactionBehavior::Immediate)?;
        // Asked again inside the transaction: another process may have been faster.
        if version(&tx)? >= to {
            continue;
        }
        tx.execute_batch(sql)?;
        tx.pragma_update(None, "application_id", kind.mark())?;
        tx.pragma_update(None, "user_version", to)?;
        tx.commit()?;
    }
    Ok(())
}

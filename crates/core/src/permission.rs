//! Who may do what. Every command goes through [`check`], and nothing else decides it.

use mugai_contract::{Error, ErrorCode, Level};

use crate::Caller;

pub(crate) fn check(caller: Caller, level: Level) -> Result<(), Error> {
    match (caller, level) {
        // A server's own levels have nobody to stand for them on a device.
        (Caller::Device, Level::Account | Level::Keeper) => Err(ErrorCode::Forbidden.into()),
        // In a personal workspace its person is the owner, so every other level is met.
        (Caller::Device, _) => Ok(()),
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn the_person_at_a_device_is_the_owner_but_keeps_no_server() {
        for level in [
            Level::Device,
            Level::Person,
            Level::Edit,
            Level::Admin,
            Level::Owner,
        ] {
            assert!(check(Caller::Device, level).is_ok(), "{level:?}");
        }
        for level in [Level::Account, Level::Keeper] {
            assert_eq!(
                check(Caller::Device, level).unwrap_err().code,
                ErrorCode::Forbidden
            );
        }
    }
}

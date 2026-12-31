use mugai_contract::Error;
use mugai_contract::app::App;

use crate::Core;

pub(crate) fn get(core: &Core) -> Result<App, Error> {
    let name = core.device(|d| d.device_setting("name"))?;
    Ok(App {
        version: core.shell.version.clone(),
        platform: core.shell.platform,
        region: sys_locale::get_locale().unwrap_or_else(|| "en-US".into()),
        name: name.and_then(|n| serde_json::from_str(&n).ok()),
        can: core.shell.can.clone(),
    })
}

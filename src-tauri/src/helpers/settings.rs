use crate::types::enums::settings::SettingKeyBool;
use tauri_plugin_store::StoreExt;

pub fn get_settings_as_bool(
    app: &tauri::AppHandle,
    setting: SettingKeyBool,
) -> Result<bool, String> {
    let store = app.store("settings.json").map_err(|e| e.to_string())?;

    let value = match store.get(setting.as_str()) {
        Some(v) => v,
        None => return Ok(false),
    };

    match value {
        serde_json::Value::Bool(value) => Ok(value),
        _ => {
            eprintln!("Invalid settings format, expected bool");
            Ok(false)
        }
    }
}

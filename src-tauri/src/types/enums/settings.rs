use serde::{Deserialize, Serialize};
use specta::Type;

#[derive(Serialize, Deserialize, Type, Debug, PartialEq, Eq, Hash, Copy, Clone)]
#[serde(rename_all = "camelCase")]
pub enum SettingKeyBool {
    SortKeys,
}

impl SettingKeyBool {
    pub fn as_str(&self) -> &'static str {
        match self {
            SettingKeyBool::SortKeys => "sortKeys",
        }
    }
}

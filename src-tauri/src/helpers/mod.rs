use std::{collections::HashMap, fs};

use crate::{
    helpers::settings::get_settings_as_bool,
    types::{
        enums::{settings::SettingKeyBool, XmlFormat},
        structs::{SaveXmlOptions, TranslationEntry},
    },
};
use indexmap::IndexMap;
use serde_json::{Map, Value};

pub mod json;
pub mod resx;
pub mod settings;
pub mod xliff;
pub mod xml_android;
pub mod xml_desktop;

pub fn process(
    value: &Value,
    prefix: String,
    entries: &mut Vec<TranslationEntry>,
    line_number: &mut usize,
) -> Value {
    match value {
        Value::Object(map) => {
            let mut result = Map::new();
            for (key, value) in map {
                let full_key = if prefix.is_empty() {
                    key.clone()
                } else {
                    format!("{}.{}", prefix, key)
                };
                result.insert(key.clone(), process(value, full_key, entries, line_number));
            }
            Value::Object(result)
        }
        Value::String(text) => {
            entries.push(TranslationEntry {
                key_name: prefix,
                base_string: text.clone(),
                translation_string: String::new(),
                line_number: *line_number,
            });
            *line_number += 1;
            Value::String(String::new())
        }
        _ => value.clone(),
    }
}

pub fn detect_xml_format(content: &str) -> XmlFormat {
    if content.contains("<resources") {
        XmlFormat::Android
    } else {
        XmlFormat::Desktop
    }
}

pub fn sort_xml_elements(
    content: &str,
    element: &str,
    entries: &[TranslationEntry],
    sort_keys: bool,
) -> Result<String, String> {
    use quick_xml::{events::Event, Reader, XmlVersion};

    let mut reader = Reader::from_str(content);
    let mut depth = 0usize;
    let mut active: Option<(usize, String)> = None;
    let mut slots = Vec::new();

    loop {
        let start = reader.buffer_position() as usize;
        let event = reader.read_event().map_err(|e| e.to_string())?;
        let empty = matches!(&event, Event::Empty(_));

        match event {
            Event::Start(e) | Event::Empty(e) => {
                if depth == 1 && e.name().as_ref() == element.as_bytes() {
                    if let Some(attr) = e.try_get_attribute("name").map_err(|e| e.to_string())? {
                        let key = attr
                            .decoded_and_normalized_value(XmlVersion::Explicit1_0, reader.decoder())
                            .map_err(|e| e.to_string())?
                            .into_owned();

                        if empty {
                            slots.push((start, reader.buffer_position() as usize, key));
                        } else {
                            active = Some((start, key));
                        }
                    }
                }

                if !empty {
                    depth += 1;
                }
            }
            Event::End(e) => {
                if depth == 2 && e.name().as_ref() == element.as_bytes() {
                    if let Some((start, key)) = active.take() {
                        slots.push((start, reader.buffer_position() as usize, key));
                    }
                }
                depth = depth.saturating_sub(1);
            }
            Event::Eof => break,
            _ => {}
        }
    }

    #[cfg(debug_assertions)]
    println!(
        "XML sorting: element={}, enabled={}, slots={}, entries={}",
        element,
        sort_keys,
        slots.len(),
        entries.len()
    );

    let mut sorted = slots.clone();

    if sort_keys {
        sorted.sort_by(|a, b| a.2.cmp(&b.2));
    } else {
        let order: HashMap<&str, usize> = entries
            .iter()
            .enumerate()
            .map(|(index, entry)| (entry.key_name.as_str(), index))
            .collect();

        sorted.sort_by_key(|slot| order.get(slot.2.as_str()).copied().unwrap_or(usize::MAX));
    }

    let mut output = String::with_capacity(content.len());
    let mut cursor = 0;

    for (original, replacement) in slots.iter().zip(sorted.iter()) {
        output.push_str(&content[cursor..original.0]);
        output.push_str(&content[replacement.0..replacement.1]);
        cursor = original.1;
    }

    output.push_str(&content[cursor..]);
    Ok(output)
}

pub fn save_xml_with_callback(
    target_path: String,
    entries: Vec<TranslationEntry>,
    base_lang: Option<String>,
    target_lang: Option<String>,
    upsert_callback: impl FnOnce(SaveXmlOptions) -> Result<String, String>,
) -> Result<(), String> {
    if target_path.trim().is_empty() {
        return Err("Target path is missing.".into());
    }
    let original = fs::read_to_string(&target_path).map_err(|e| e.to_string())?;
    let options = SaveXmlOptions {
        content: original,
        entries,
        base_lang,
        target_lang,
    };
    fs::write(target_path, upsert_callback(options)?).map_err(|e| e.to_string())?;
    Ok(())
}

pub fn open_xml_with_callback(
    app: &tauri::AppHandle,
    base_path: String,
    target_path: String,
    parse_callback: impl Fn(&String) -> Result<IndexMap<String, String>, String>,
) -> Result<Vec<TranslationEntry>, String> {
    let base_content = fs::read_to_string(base_path).map_err(|e| e.to_string())?;
    if base_content.trim().is_empty() {
        return Err("Base file is empty".into());
    }

    let target_content = fs::read_to_string(target_path).map_err(|e| e.to_string())?;
    if target_content.trim().is_empty() {
        return Err("Target file is empty".into());
    }

    let base_map = parse_callback(&base_content)?;
    let target_map = parse_callback(&target_content)?;

    let sort_keys = get_settings_as_bool(app, SettingKeyBool::SortKeys)?;

    let mut keys: Vec<_> = base_map.keys().cloned().collect();

    if sort_keys {
        keys.sort();
    }

    let entries: Vec<TranslationEntry> = keys
        .into_iter()
        .enumerate()
        .map(|(index, key)| TranslationEntry {
            base_string: base_map.get(&key).cloned().unwrap_or_default(),
            translation_string: target_map.get(&key).cloned().unwrap_or_default(),
            key_name: key,
            line_number: index + 1,
        })
        .collect();

    Ok(entries)
}

use indexmap::IndexMap;
use quick_xml::{
    events::{BytesDecl, BytesEnd, BytesStart, BytesText, Event},
    Reader, Writer,
};
use std::{fs, path::Path};

use crate::{
    helpers::{open_xml_with_callback, save_xml_with_callback, settings::get_settings_as_bool},
    types::{
        enums::settings::SettingKeyBool,
        structs::{CreateTranslationResult, TranslationEntry},
    },
};

enum XmlNode {
    Text(String),
    Children(IndexMap<String, XmlNode>),
}

fn parse_xml(content: &str) -> Result<IndexMap<String, String>, String> {
    let mut reader = Reader::from_str(content.trim_start_matches('\u{FEFF}'));
    reader.config_mut().trim_text(true);

    let mut buf = Vec::new();
    let mut stack: Vec<String> = Vec::new();
    let mut map = IndexMap::new();

    loop {
        match reader
            .read_event_into(&mut buf)
            .map_err(|e| e.to_string())?
        {
            Event::Start(e) => {
                let name = String::from_utf8_lossy(e.name().as_ref()).to_string();

                // Ignore root <Language>
                if !(stack.is_empty() && name == "Language") {
                    stack.push(name);
                }
            }
            Event::Empty(e) => {
                let name = String::from_utf8_lossy(e.name().as_ref()).to_string();

                if !(stack.is_empty() && name == "Language") {
                    let mut key_parts = stack.clone();
                    key_parts.push(name);
                    map.insert(key_parts.join("."), String::new());
                }
            }
            Event::Text(e) => {
                if !stack.is_empty() {
                    let key = stack.join(".");
                    let raw = String::from_utf8_lossy(e.as_ref()).to_string();

                    map.entry(key)
                        .and_modify(|value| value.push_str(&raw))
                        .or_insert(raw);
                }
            }
            Event::GeneralRef(e) => {
                if !stack.is_empty() {
                    let key = stack.join(".");
                    let entity = format!("&{};", String::from_utf8_lossy(e.as_ref()));

                    map.entry(key)
                        .and_modify(|value| value.push_str(&entity))
                        .or_insert(entity.to_owned());
                }
            }
            Event::CData(e) => {
                if !stack.is_empty() {
                    let text = String::from_utf8_lossy(e.as_ref()).to_string();
                    let key = stack.join(".");

                    map.entry(key)
                        .and_modify(|value| value.push_str(&text))
                        .or_insert(text);
                }
            }
            Event::End(e) => {
                let name = String::from_utf8_lossy(e.name().as_ref()).to_string();

                if !(stack.is_empty() && name == "Language") {
                    stack.pop();
                }
            }
            Event::Eof => break,
            _ => {}
        }

        buf.clear();
    }

    Ok(map)
}

fn insert_node(root: &mut IndexMap<String, XmlNode>, parts: &[&str], value: String) {
    if parts.len() == 1 {
        root.insert(parts[0].to_string(), XmlNode::Text(value));
        return;
    }

    let entry = root
        .entry(parts[0].to_string())
        .or_insert_with(|| XmlNode::Children(IndexMap::new()));

    if let XmlNode::Children(children) = entry {
        insert_node(children, &parts[1..], value);
    }
}

fn write_node(writer: &mut Writer<Vec<u8>>, name: &str, node: &XmlNode) -> Result<(), String> {
    match node {
        XmlNode::Text(text) => {
            if text.is_empty() {
                writer
                    .write_event(Event::Empty(BytesStart::new(name)))
                    .map_err(|e| e.to_string())?;
            } else {
                writer
                    .write_event(Event::Start(BytesStart::new(name)))
                    .map_err(|e| e.to_string())?;
                writer
                    .write_event(Event::Text(BytesText::from_escaped(text)))
                    .map_err(|e| e.to_string())?;
                writer
                    .write_event(Event::End(BytesEnd::new(name)))
                    .map_err(|e| e.to_string())?;
            }
        }
        XmlNode::Children(children) => {
            writer
                .write_event(Event::Start(BytesStart::new(name)))
                .map_err(|e| e.to_string())?;
            for (child_name, child_node) in children {
                write_node(writer, child_name, child_node)?;
            }
            writer
                .write_event(Event::End(BytesEnd::new(name)))
                .map_err(|e| e.to_string())?;
        }
    }

    Ok(())
}

fn build_xml(entries: &[TranslationEntry]) -> Result<String, String> {
    let mut root = IndexMap::new();

    for entry in entries {
        let parts: Vec<&str> = entry.key_name.split('.').collect();
        insert_node(&mut root, &parts, entry.translation_string.clone());
    }

    let mut writer = Writer::new_with_indent(Vec::new(), b' ', 4);
    writer
        .write_event(Event::Decl(BytesDecl::new("1.0", Some("utf-8"), None)))
        .map_err(|e| e.to_string())?;
    writer
        .write_event(Event::Start(BytesStart::new("Language")))
        .map_err(|e| e.to_string())?;

    for (name, node) in &root {
        write_node(&mut writer, name, node)?;
    }

    writer
        .write_event(Event::End(BytesEnd::new("Language")))
        .map_err(|e| e.to_string())?;
    String::from_utf8(writer.into_inner()).map_err(|e| e.to_string())
}

pub fn create(
    app: &tauri::AppHandle,
    base_path: String,
    target_language_code: String,
) -> Result<CreateTranslationResult, String> {
    let base = Path::new(&base_path);
    let parent = base.parent().ok_or("Invalid base language file")?;
    let target_file = parent.join(format!("{}.xml", target_language_code));

    let content = fs::read_to_string(base).map_err(|e| e.to_string())?;
    if content.trim().is_empty() {
        return Err("File is empty".into());
    }

    let base_map = parse_xml(&content)?;

    let mut keys: Vec<_> = base_map.keys().cloned().collect();
    if get_settings_as_bool(app, SettingKeyBool::SortKeys)? {
        keys.sort();
    }

    let entries: Vec<TranslationEntry> = keys
        .into_iter()
        .enumerate()
        .map(|(index, key)| TranslationEntry {
            key_name: key.clone(),
            base_string: base_map.get(&key).cloned().unwrap_or_default(),
            translation_string: String::new(),
            line_number: index + 1,
        })
        .collect();

    fs::write(&target_file, build_xml(&entries)?).map_err(|e| e.to_string())?;

    Ok(CreateTranslationResult {
        entries,
        target_path: target_file.to_string_lossy().to_string(),
    })
}
pub fn open(
    app: &tauri::AppHandle,
    base_path: String,
    target_path: String,
) -> Result<Vec<TranslationEntry>, String> {
    open_xml_with_callback(app, base_path, target_path, |c| parse_xml(c))
}
pub fn save(target_path: String, entries: Vec<TranslationEntry>) -> Result<(), String> {
    save_xml_with_callback(target_path, entries, None, None, |o| build_xml(&o.entries))
}

//! The way in from the screens. Text goes in and JSON comes out, so both sides stay simple.

use serde::{Deserialize, Serialize};
use wasm_bindgen::prelude::*;

use crate::calculate::{Line, Names, Settings, calculate};
use crate::days::Day;

#[derive(Deserialize)]
struct Block {
    id: String,
    text: String,
}

#[derive(Serialize)]
struct Worked {
    id: String,
    lines: Vec<Line>,
}

/// Works out calculation blocks from top to bottom. Names carry on from one to the next.
#[wasm_bindgen(js_name = calculate)]
pub fn calculate_blocks(blocks: &str, settings: &str, today: &str) -> Result<String, JsError> {
    let blocks: Vec<Block> = serde_json::from_str(blocks)?;
    let settings: Settings = serde_json::from_str(settings)?;
    let today = Day::from_iso(today).ok_or_else(|| JsError::new("today isn't a day"))?;
    let mut names = Names::default();
    let worked: Vec<Worked> = blocks
        .into_iter()
        .map(|b| Worked {
            lines: calculate(&b.text, &settings, &mut names, Some(&b.id), today),
            id: b.id,
        })
        .collect();
    Ok(serde_json::to_string(&worked)?)
}

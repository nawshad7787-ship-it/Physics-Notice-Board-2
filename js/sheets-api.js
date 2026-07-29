/**
 * Google Sheets as shared live database for the class.
 * Tabs: Notices | Notes | Events | Faculty | Users | Meta
 */

const SHEET_TABS = {
  notices: "Notices",
  notes: "Notes",
  events: "Events",
  faculty: "Faculty",
  users: "Users"
};

function sheetsEnabled() {
  return typeof SHEETS_ID !== "undefined" && SHEETS_ID && SHEETS_ID.length > 10;
}

async function sheetsFetch(path, options = {}) {
  const token = await ensureDriveToken();
  const url = "https://sheets.googleapis.com/v4/spreadsheets/" + SHEETS_ID + path;
  const res = await fetch(url, {
    ...options,
    headers: {
      Authorization: "Bearer " + token,
      "Content-Type": "application/json",
      ...(options.headers || {})
    }
  });
  if (!res.ok) {
    const text = await res.text();
    console.error("Sheets API error", res.status, text);
    throw new Error("Sheets error " + res.status + ". Enable Sheets API & set SHEETS_ID. " + text.slice(0, 120));
  }
  if (res.status === 204) return null;
  return res.json();
}

/** Ensure tabs exist (CR calls once) */
async function ensureSheetStructure() {
  if (!sheetsEnabled()) return;
  const meta = await sheetsFetch("?fields=sheets.properties.title");
  const existing = (meta.sheets || []).map(s => s.properties.title);
  const need = Object.values(SHEET_TABS).filter(t => !existing.includes(t));
  if (!need.length) return;
  await sheetsFetch(":batchUpdate", {
    method: "POST",
    body: JSON.stringify({
      requests: need.map(title => ({ addSheet: { properties: { title } } }))
    })
  });
  // headers
  for (const title of need) {
    let header = ["json"];
    await sheetsFetch("/values/" + encodeURIComponent(title) + "!A1", {
      method: "PUT",
      body: JSON.stringify({ values: [header] })
    });
  }
}

async function readJsonTab(tabName) {
  if (!sheetsEnabled()) return null;
  try {
    const data = await sheetsFetch(
      "/values/" + encodeURIComponent(tabName) + "!A:A?majorDimension=COLUMNS"
    );
    const col = (data.values && data.values[0]) || [];
    // row0 = header "json", rest = one JSON object per row
    const rows = col.slice(1).filter(Boolean);
    return rows.map(r => {
      try { return JSON.parse(r); } catch (_) { return null; }
    }).filter(Boolean);
  } catch (e) {
    console.warn("readJsonTab", tabName, e);
    return null;
  }
}

async function writeJsonTab(tabName, items) {
  if (!sheetsEnabled()) throw new Error("SHEETS_ID not set");
  await ensureSheetStructure();
  const values = [["json"], ...items.map(obj => [JSON.stringify(obj)])];
  // clear then write
  await sheetsFetch("/values/" + encodeURIComponent(tabName) + "!A:A:clear", { method: "POST", body: "{}" });
  await sheetsFetch(
    "/values/" + encodeURIComponent(tabName) + "!A1?valueInputOption=RAW",
    { method: "PUT", body: JSON.stringify({ values }) }
  );
}

async function readUsersConfigFromSheet() {
  const rows = await readJsonTab(SHEET_TABS.users);
  if (!rows || !rows.length) return null;
  return rows[0];
}

async function writeUsersConfigToSheet(cfg) {
  await writeJsonTab(SHEET_TABS.users, [cfg]);
}

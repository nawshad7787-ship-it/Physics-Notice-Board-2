/**
 * Google OAuth + Drive + Sheets (shared live data)
 */
const GOOGLE_CLIENT_ID = "1067682935696-lpl78rc00k0fm1c84jote55e681jmncb.apps.googleusercontent.com";

/**
 * Primary permanent CR (cannot be removed in the app)
 */
const CR_EMAILS = [
  "nawshad7787@gmail.com"
];

/**
 * Optional Drive folder for PDFs (leave "" for My Drive)
 */
const DRIVE_FOLDER_ID = "";

/**
 * Google Sheet ID for LIVE shared data (notices, notes meta, events, faculty, users).
 * From the Sheet URL:
 *   https://docs.google.com/spreadsheets/d/SHEET_ID_HERE/edit
 * Create a new blank spreadsheet, then paste the ID below.
 * Share the sheet with: Anyone with the link can VIEW
 * (CR will edit via API while signed in.)
 */
const SHEETS_ID = "1KLMpTJq9hppTlMV_Pb6zlgmNyBXYpngxhXxFE9HFmas"; // ← PASTE YOUR SHEET ID HERE

const GOOGLE_SCOPES = [
  "https://www.googleapis.com/auth/userinfo.email",
  "https://www.googleapis.com/auth/userinfo.profile",
  "https://www.googleapis.com/auth/drive.file",
  "https://www.googleapis.com/auth/spreadsheets"
].join(" ");

/** How often (ms) other devices refresh shared data */
const SYNC_INTERVAL_MS = 5000;

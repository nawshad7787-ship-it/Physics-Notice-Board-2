# Physics Notice Board — Google login + Drive PDFs

## Your Client ID (already in the app)

```
1067682935696-lpl78rc00k0fm1c84jote55e681jmncb.apps.googleusercontent.com
```

CR email (edit/upload): `nawshad7787@gmail.com`

Config file: `js/google-config.js`

---

## Critical: do NOT open as file://

Google login **blocks** `file:///.../login.html`.

### Run on laptop (Windows / Mac / Linux)

Open a terminal **inside the `app` folder**, then:

**Python (easiest):**
```bash
cd app
python -m http.server 8080
```

**Node (if you have it):**
```bash
npx serve -p 8080
```

Then open browser:

```
http://localhost:8080/login.html
```

In Google Cloud → **Clients** → your Web client, Authorized JavaScript origins must include:

- `http://localhost`
- `http://127.0.0.1`
- (optional) `http://localhost:8080`

---

## Checklist in Google Cloud

1. **Branding** saved (App name: Physics Notice Board)
2. **Audience** → External → **Test users** include `nawshad7787@gmail.com`
3. **Data Access** scopes:
   - userinfo.email
   - userinfo.profile
   - **drive.file** (enable Drive API first if missing)
4. **Clients** → Web application → Client ID matches config
5. **Google Drive API** enabled in API Library

---

## How roles work

| Account | Role |
|---------|------|
| Email listed in `CR_EMAILS` | CR — edit everything + upload PDF to Drive |
| Any other Gmail | Student — view / download only |

Edit `js/google-config.js` to add more CR emails.

---

## PDF upload

1. Login as CR with Google  
2. Notes → **Upload Note / PDF**  
3. File is uploaded to **your Google Drive**  
4. Permission set to “anyone with the link”  
5. Students use **Download PDF** on the note card  

Optional shared folder: set `DRIVE_FOLDER_ID` in `google-config.js`.

---

## Data storage note

Without a backend:

- **PDF files** → Google Drive (shared across everyone via link)
- **Notices / events / faculty text** → this browser’s localStorage  

So text edits on one laptop are not auto-synced to another device unless you later add a Google Sheet backend.

---

## Demo buttons

On login page, offline demo still works (no Drive upload for demo CR).

---

## Live sync (all devices) — Google Sheet

1. Create a new Google Spreadsheet (blank).
2. Copy the ID from the URL:
   `https://docs.google.com/spreadsheets/d/ **SHEET_ID** /edit`
3. Paste into `js/google-config.js` → `SHEETS_ID = "..."`
4. Enable **Google Sheets API** in Google Cloud Library.
5. Data Access scopes: add `.../auth/spreadsheets` (or re-login after update).
6. Redeploy site. Sign in as CR once — tabs are created automatically.
7. Devices refresh shared data about every 5 seconds.

Until `SHEETS_ID` is set, data stays on one device only.

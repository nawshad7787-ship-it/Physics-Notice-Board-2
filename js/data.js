/**
 * Data layer: Google Sheets when SHEETS_ID is set (live sync),
 * otherwise localStorage (single device only).
 * PDFs still go to Google Drive.
 */

const DEFAULT_NOTICES = [
  { id: "n1", title: "Mid-Semester Exam Schedule – Physics", category: "exam", date: "2026-07-25",
    summary: "Mid-semester exams for all Physics papers: 10–18 August 2026.",
    body: "All B.Sc./M.Sc. Physics students: Mid-Semester Examinations start 10 August 2026." },
  { id: "n2", title: "Urgent: Optics Lab Rescheduled", category: "urgent", date: "2026-07-26",
    summary: "Optics lab postponed to 30–31 July due to equipment maintenance.",
    body: "Batch A: 30 July. Batch B: 31 July." },
  { id: "n3", title: "Guest Lecture: Gravitational Waves & LIGO", category: "academic", date: "2026-07-22",
    summary: "Prof. R. Banerjee (IUCAA) — 5 August, 3:00 PM, Seminar Hall.",
    body: "Open to all science students. Venue: Seminar Hall, Block B." }
];

const DEFAULT_NOTES = [
  { id: "note1", title: "Mechanics – Lecture Notes", year: "1", desc: "Newton’s laws, work-energy", icon: "📄", pages: "42 pages", fileUrl: "", fileName: "", driveFileId: "" },
  { id: "note2", title: "Mathematical Physics", year: "2", desc: "Vector calculus, DEs, Fourier", icon: "∑", pages: "55 pages", fileUrl: "", fileName: "", driveFileId: "" },
  { id: "note3", title: "Quantum Mechanics – I", year: "3", desc: "Schrödinger equation, operators", icon: "ψ", pages: "62 pages", fileUrl: "", fileName: "", driveFileId: "" },
  { id: "note4", title: "General Physics Lab Manual", year: "lab", desc: "Error analysis, basic experiments", icon: "🔬", pages: "65 pages", fileUrl: "", fileName: "", driveFileId: "" }
];

const DEFAULT_EVENTS = [
  { id: "e1", day: "05", month: "Aug", title: "Guest Lecture: Gravitational Waves", desc: "Seminar Hall · 3:00 PM", tag: "Seminar" },
  { id: "e2", day: "18", month: "Aug", title: "Workshop: Python for Physicists", desc: "Computer Lab · 10 AM–1 PM", tag: "Workshop" }
];

const DEFAULT_FACULTY = [
  { id: "f1", name: "Prof. A. Sharma", role: "Head of Department", specialty: "Condensed Matter Physics", initials: "AS" },
  { id: "f2", name: "Dr. S. Patel", role: "Associate Professor", specialty: "Quantum Optics", initials: "SP" },
  { id: "f3", name: "Dr. M. Khan", role: "Assistant Professor", specialty: "Astrophysics & Cosmology", initials: "MK" }
];

function uid() {
  return "id_" + Date.now() + "_" + Math.random().toString(36).slice(2, 8);
}

function loadLocal(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    if (raw) return JSON.parse(raw);
  } catch (_) {}
  const copy = JSON.parse(JSON.stringify(fallback));
  localStorage.setItem(key, JSON.stringify(copy));
  return copy;
}

function saveLocal(key, data) {
  localStorage.setItem(key, JSON.stringify(data));
}

function formatDate(iso) {
  try {
    return new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
  } catch (_) {
    return iso;
  }
}

async function getNotices() {
  if (typeof sheetsEnabled === "function" && sheetsEnabled()) {
    const rows = await readJsonTab(SHEET_TABS.notices);
    if (rows && rows.length) return rows;
    if (isCR()) {
      await writeJsonTab(SHEET_TABS.notices, DEFAULT_NOTICES);
      return DEFAULT_NOTICES.slice();
    }
    return DEFAULT_NOTICES.slice();
  }
  return loadLocal("phys_notices", DEFAULT_NOTICES);
}

async function saveNotice(notice) {
  const list = await getNotices();
  if (notice.id) {
    const i = list.findIndex(x => x.id === notice.id);
    if (i >= 0) list[i] = notice; else list.unshift(notice);
  } else {
    notice.id = uid();
    list.unshift(notice);
  }
  if (typeof sheetsEnabled === "function" && sheetsEnabled()) {
    await writeJsonTab(SHEET_TABS.notices, list);
  } else {
    saveLocal("phys_notices", list);
  }
  return notice;
}

async function deleteNotice(id) {
  const list = (await getNotices()).filter(x => x.id !== id);
  if (typeof sheetsEnabled === "function" && sheetsEnabled()) {
    await writeJsonTab(SHEET_TABS.notices, list);
  } else {
    saveLocal("phys_notices", list);
  }
}

async function getNotes(year) {
  let list;
  if (typeof sheetsEnabled === "function" && sheetsEnabled()) {
    list = await readJsonTab(SHEET_TABS.notes);
    if (!list || !list.length) {
      list = DEFAULT_NOTES.slice();
      if (isCR()) await writeJsonTab(SHEET_TABS.notes, list);
    }
  } else {
    list = loadLocal("phys_notes", DEFAULT_NOTES);
  }
  if (year && year !== "all") list = list.filter(n => n.year === year);
  return list;
}

async function uploadToGoogleDrive(file) {
  if (!file) return { fileUrl: "", fileName: "", driveFileId: "" };
  let token;
  try {
    token = await ensureDriveToken();
  } catch (e) {
    throw new Error("Sign in with Google (CR) to upload PDFs. " + (e.message || ""));
  }
  if (!token) throw new Error("No Google access token. Sign in again.");

  const metadata = { name: file.name, mimeType: file.type || "application/pdf" };
  if (typeof DRIVE_FOLDER_ID !== "undefined" && DRIVE_FOLDER_ID) {
    metadata.parents = [DRIVE_FOLDER_ID];
  }

  const form = new FormData();
  form.append("metadata", new Blob([JSON.stringify(metadata)], { type: "application/json" }));
  form.append("file", file);

  const uploadRes = await fetch(
    "https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name,webViewLink,webContentLink",
    { method: "POST", headers: { Authorization: "Bearer " + token }, body: form }
  );
  if (!uploadRes.ok) {
    throw new Error("Drive upload failed. Enable Drive API and drive.file scope.");
  }
  const uploaded = await uploadRes.json();
  await fetch("https://www.googleapis.com/drive/v3/files/" + uploaded.id + "/permissions", {
    method: "POST",
    headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" },
    body: JSON.stringify({ role: "reader", type: "anyone" })
  });
  const fileUrl = uploaded.webContentLink || uploaded.webViewLink ||
    ("https://drive.google.com/file/d/" + uploaded.id + "/view");
  return { fileUrl, fileName: uploaded.name || file.name, driveFileId: uploaded.id };
}

async function saveNote(note, file) {
  if (file) {
    const up = await uploadToGoogleDrive(file);
    note.fileUrl = up.fileUrl || note.fileUrl || "";
    note.fileName = up.fileName || note.fileName || file.name;
    note.driveFileId = up.driveFileId || note.driveFileId || "";
  }
  const list = await getNotes();
  if (note.id) {
    const i = list.findIndex(x => x.id === note.id);
    if (i >= 0) list[i] = { ...list[i], ...note };
    else list.unshift(note);
  } else {
    note.id = uid();
    list.unshift(note);
  }
  if (typeof sheetsEnabled === "function" && sheetsEnabled()) {
    await writeJsonTab(SHEET_TABS.notes, list);
  } else {
    saveLocal("phys_notes", list);
  }
  return note;
}

async function deleteNote(id) {
  const list = await getNotes();
  const note = list.find(x => x.id === id);
  if (note && note.driveFileId) {
    try {
      const token = await ensureDriveToken();
      await fetch("https://www.googleapis.com/drive/v3/files/" + note.driveFileId, {
        method: "DELETE", headers: { Authorization: "Bearer " + token }
      });
    } catch (_) {}
  }
  const next = list.filter(x => x.id !== id);
  if (typeof sheetsEnabled === "function" && sheetsEnabled()) {
    await writeJsonTab(SHEET_TABS.notes, next);
  } else {
    saveLocal("phys_notes", next);
  }
}

async function getEvents() {
  if (typeof sheetsEnabled === "function" && sheetsEnabled()) {
    const rows = await readJsonTab(SHEET_TABS.events);
    if (rows && rows.length) return rows;
    if (isCR()) await writeJsonTab(SHEET_TABS.events, DEFAULT_EVENTS);
    return DEFAULT_EVENTS.slice();
  }
  return loadLocal("phys_events", DEFAULT_EVENTS);
}

async function saveEvent(ev) {
  const list = await getEvents();
  if (ev.id) {
    const i = list.findIndex(x => x.id === ev.id);
    if (i >= 0) list[i] = ev; else list.push(ev);
  } else {
    ev.id = uid();
    list.push(ev);
  }
  if (typeof sheetsEnabled === "function" && sheetsEnabled()) {
    await writeJsonTab(SHEET_TABS.events, list);
  } else {
    saveLocal("phys_events", list);
  }
  return ev;
}

async function deleteEvent(id) {
  const list = (await getEvents()).filter(x => x.id !== id);
  if (typeof sheetsEnabled === "function" && sheetsEnabled()) {
    await writeJsonTab(SHEET_TABS.events, list);
  } else {
    saveLocal("phys_events", list);
  }
}

async function getFaculty() {
  if (typeof sheetsEnabled === "function" && sheetsEnabled()) {
    const rows = await readJsonTab(SHEET_TABS.faculty);
    if (rows && rows.length) return rows;
    if (isCR()) await writeJsonTab(SHEET_TABS.faculty, DEFAULT_FACULTY);
    return DEFAULT_FACULTY.slice();
  }
  return loadLocal("phys_faculty", DEFAULT_FACULTY);
}

async function saveFaculty(f) {
  const list = await getFaculty();
  if (f.id) {
    const i = list.findIndex(x => x.id === f.id);
    if (i >= 0) list[i] = f; else list.push(f);
  } else {
    f.id = uid();
    list.push(f);
  }
  if (typeof sheetsEnabled === "function" && sheetsEnabled()) {
    await writeJsonTab(SHEET_TABS.faculty, list);
  } else {
    saveLocal("phys_faculty", list);
  }
  return f;
}

async function deleteFaculty(id) {
  const list = (await getFaculty()).filter(x => x.id !== id);
  if (typeof sheetsEnabled === "function" && sheetsEnabled()) {
    await writeJsonTab(SHEET_TABS.faculty, list);
  } else {
    saveLocal("phys_faculty", list);
  }
}

/** Start polling so other devices see updates (~every 5s) */
function startLiveSync(onTick) {
  if (typeof sheetsEnabled !== "function" || !sheetsEnabled()) return null;
  const ms = typeof SYNC_INTERVAL_MS !== "undefined" ? SYNC_INTERVAL_MS : 5000;
  return setInterval(() => {
    if (typeof onTick === "function") onTick();
  }, ms);
}

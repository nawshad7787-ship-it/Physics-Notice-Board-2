/**
 * User management — shared via Google Sheet when SHEETS_ID is set.
 * Permanent CR: nawshad7787@gmail.com cannot be removed.
 */

const USERS_KEY = "phys_users_config";
const PERMANENT_CRS = ["nawshad7787@gmail.com"];

function defaultUsersConfig() {
  const cr = (typeof CR_EMAILS !== "undefined" ? CR_EMAILS : []).map(e => e.toLowerCase());
  const permanent = PERMANENT_CRS.map(e => e.toLowerCase());
  return {
    allowlistEnabled: false,
    allowedEmails: [],
    crEmails: [...new Set([...permanent, ...cr])]
  };
}

function loadUsersConfigLocal() {
  try {
    const raw = localStorage.getItem(USERS_KEY);
    if (raw) {
      const cfg = JSON.parse(raw);
      const d = defaultUsersConfig();
      const permanent = PERMANENT_CRS.map(e => e.toLowerCase());
      let crEmails = Array.isArray(cfg.crEmails) && cfg.crEmails.length
        ? cfg.crEmails.map(e => e.toLowerCase().trim()).filter(Boolean)
        : d.crEmails;
      crEmails = [...new Set([...permanent, ...crEmails])];
      return {
        allowlistEnabled: !!cfg.allowlistEnabled,
        allowedEmails: Array.isArray(cfg.allowedEmails)
          ? cfg.allowedEmails.map(e => e.toLowerCase().trim()).filter(Boolean)
          : [],
        crEmails
      };
    }
  } catch (_) {}
  return defaultUsersConfig();
}

function saveUsersConfigLocal(cfg) {
  localStorage.setItem(USERS_KEY, JSON.stringify(cfg));
}

function loadUsersConfig() {
  return loadUsersConfigLocal();
}

async function loadUsersConfigAsync() {
  if (typeof sheetsEnabled === "function" && sheetsEnabled() && typeof readUsersConfigFromSheet === "function") {
    try {
      const remote = await readUsersConfigFromSheet();
      if (remote && remote.crEmails) {
        const permanent = PERMANENT_CRS.map(e => e.toLowerCase());
        remote.crEmails = [...new Set([...permanent, ...(remote.crEmails || []).map(e => e.toLowerCase())])];
        remote.allowedEmails = (remote.allowedEmails || []).map(e => e.toLowerCase());
        saveUsersConfigLocal(remote);
        return remote;
      }
      // seed sheet with defaults
      const d = defaultUsersConfig();
      if (typeof isCR === "function" && isCR()) {
        await writeUsersConfigToSheet(d);
      }
      return d;
    } catch (e) {
      console.warn("Sheet users fallback", e);
    }
  }
  return loadUsersConfigLocal();
}

async function saveUsersConfig(cfg) {
  const permanent = PERMANENT_CRS.map(e => e.toLowerCase());
  cfg.crEmails = [...new Set([...permanent, ...(cfg.crEmails || []).map(e => e.toLowerCase())])];
  saveUsersConfigLocal(cfg);
  if (typeof sheetsEnabled === "function" && sheetsEnabled() && typeof writeUsersConfigToSheet === "function") {
    try {
      await writeUsersConfigToSheet(cfg);
    } catch (e) {
      console.error(e);
      throw e;
    }
  }
  return cfg;
}

function normalizeEmail(email) {
  return (email || "").toLowerCase().trim();
}

function isEmailAllowed(email) {
  const cfg = loadUsersConfig();
  const e = normalizeEmail(email);
  if (!e) return false;
  if (!cfg.allowlistEnabled) return true;
  return cfg.allowedEmails.includes(e) || cfg.crEmails.includes(e);
}

function isEmailCR(email) {
  return loadUsersConfig().crEmails.includes(normalizeEmail(email));
}

function isPermanentCR(email) {
  return PERMANENT_CRS.map(e => e.toLowerCase()).includes(normalizeEmail(email));
}

async function addAllowedEmail(email) {
  const cfg = await loadUsersConfigAsync();
  const e = normalizeEmail(email);
  if (!e || !e.includes("@")) throw new Error("Invalid email");
  if (!cfg.allowedEmails.includes(e)) cfg.allowedEmails.push(e);
  await saveUsersConfig(cfg);
  return cfg;
}

async function removeAllowedEmail(email) {
  const cfg = await loadUsersConfigAsync();
  const e = normalizeEmail(email);
  if (isPermanentCR(e)) throw new Error("Primary CR cannot be removed.");
  cfg.allowedEmails = cfg.allowedEmails.filter(x => x !== e);
  await saveUsersConfig(cfg);
  return cfg;
}

async function addCREmail(email) {
  const cfg = await loadUsersConfigAsync();
  const e = normalizeEmail(email);
  if (!e || !e.includes("@")) throw new Error("Invalid email");
  if (!cfg.crEmails.includes(e)) cfg.crEmails.push(e);
  if (!cfg.allowedEmails.includes(e)) cfg.allowedEmails.push(e);
  await saveUsersConfig(cfg);
  return cfg;
}

async function removeCREmail(email) {
  const cfg = await loadUsersConfigAsync();
  const e = normalizeEmail(email);
  if (isPermanentCR(e)) throw new Error("This is the permanent primary CR and cannot be removed.");
  if (cfg.crEmails.length <= 1 && cfg.crEmails.includes(e)) {
    throw new Error("You must keep at least one CR");
  }
  cfg.crEmails = cfg.crEmails.filter(x => x !== e);
  await saveUsersConfig(cfg);
  return cfg;
}

async function setAllowlistEnabled(on) {
  const cfg = await loadUsersConfigAsync();
  cfg.allowlistEnabled = !!on;
  await saveUsersConfig(cfg);
  return cfg;
}

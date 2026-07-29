/**
 * Google Gmail login + CR / Student roles
 * Uses Google Identity Services (OAuth 2.0 token client)
 */

let currentUser = null; // { email, name, photo, role, accessToken }
let tokenClient = null;
let authReady = false;
const authListeners = [];

function onAuthReady(cb) {
  if (authReady) cb(currentUser);
  else authListeners.push(cb);
}

function notifyAuth() {
  authReady = true;
  authListeners.forEach(cb => cb(currentUser));
}

function isCR() {
  return currentUser && currentUser.role === "cr";
}

function isLoggedIn() {
  return !!currentUser;
}

function requireAuth() {
  if (!isLoggedIn()) {
    window.location.href = "login.html";
    return false;
  }
  return true;
}

function requireCR() {
  if (!requireAuth()) return false;
  if (!isCR()) {
    showToast("Only Class Representatives can do this.", "error");
    return false;
  }
  return true;
}

function getRoleForEmail(email) {
  if (!email) return "student";
  if (typeof isEmailCR === "function" && isEmailCR(email)) return "cr";
  const e = email.toLowerCase().trim();
  return (typeof CR_EMAILS !== "undefined" && CR_EMAILS.map(x => x.toLowerCase()).includes(e))
    ? "cr" : "student";
}

/** After Google login: block users not on allowlist (when enabled) */
function enforceAllowlistOrLogout(email) {
  if (typeof isEmailAllowed === "function" && !isEmailAllowed(email)) {
    showToast("Access denied. Your Gmail is not on the approved list. Ask the CR to add you.", "error");
    saveSession(null);
    currentUser = null;
    setTimeout(() => { window.location.href = "login.html"; }, 2000);
    return false;
  }
  return true;
}

function getAccessToken() {
  return currentUser && currentUser.accessToken ? currentUser.accessToken : null;
}

function saveSession(user) {
  currentUser = user;
  if (user) {
    // Don't persist access token long-term in plain localStorage for security;
    // keep profile for UI, re-auth for Drive when needed.
    localStorage.setItem("phys_user", JSON.stringify({
      email: user.email,
      name: user.name,
      photo: user.photo,
      role: user.role
    }));
    sessionStorage.setItem("phys_token", user.accessToken || "");
  } else {
    localStorage.removeItem("phys_user");
    sessionStorage.removeItem("phys_token");
  }
}

function restoreSession() {
  try {
    const raw = localStorage.getItem("phys_user");
    if (!raw) return null;
    const u = JSON.parse(raw);
    const token = sessionStorage.getItem("phys_token") || "";
    return {
      email: u.email,
      name: u.name,
      photo: u.photo,
      role: getRoleForEmail(u.email),
      accessToken: token
    };
  } catch (_) {
    return null;
  }
}

async function fetchUserInfo(accessToken) {
  const res = await fetch("https://www.googleapis.com/oauth2/v3/userinfo", {
    headers: { Authorization: "Bearer " + accessToken }
  });
  if (!res.ok) throw new Error("Failed to load Google profile");
  return res.json();
}

function initGoogleAuth() {
  return new Promise((resolve) => {
    if (typeof google === "undefined" || !google.accounts) {
      console.warn("Google Identity script not loaded");
      resolve(false);
      return;
    }
    tokenClient = google.accounts.oauth2.initTokenClient({
      client_id: GOOGLE_CLIENT_ID,
      scope: GOOGLE_SCOPES,
      callback: async (tokenResponse) => {
        if (tokenResponse.error) {
          showToast("Login failed: " + tokenResponse.error, "error");
          return;
        }
        try {
          const info = await fetchUserInfo(tokenResponse.access_token);
          const email = (info.email || "").toLowerCase();
          if (!enforceAllowlistOrLogout(email)) return;
          saveSession({
            email,
            name: info.name || email.split("@")[0],
            photo: info.picture || null,
            role: getRoleForEmail(email),
            accessToken: tokenResponse.access_token
          });
          showToast("Signed in as " + email + " (" + getRoleForEmail(email).toUpperCase() + ")", "success");
          // If on login page, go home
          if (location.pathname.endsWith("login.html") || location.href.includes("login.html")) {
            window.location.href = "index.html";
          } else {
            updateHeaderUI();
            notifyAuth();
          }
        } catch (err) {
          console.error(err);
          showToast("Login error: " + err.message, "error");
        }
      }
    });
    resolve(true);
  });
}

/** Start Google login popup / account picker */
function loginWithGoogle() {
  if (!tokenClient) {
    showToast("Google login not ready. Use http://localhost (not file://).", "error");
    return;
  }
  // prompt: '' uses existing session if possible; 'consent' forces account chooser
  tokenClient.requestAccessToken({ prompt: "consent" });
}

/** Request a fresh token if Drive upload needs it */
function ensureDriveToken() {
  return new Promise((resolve, reject) => {
    if (currentUser && currentUser.accessToken) {
      resolve(currentUser.accessToken);
      return;
    }
    if (!tokenClient) {
      reject(new Error("Google not initialized"));
      return;
    }
    const prev = tokenClient.callback;
    tokenClient.callback = async (tokenResponse) => {
      tokenClient.callback = prev;
      if (tokenResponse.error) {
        reject(new Error(tokenResponse.error));
        return;
      }
      if (currentUser) {
        currentUser.accessToken = tokenResponse.access_token;
        sessionStorage.setItem("phys_token", tokenResponse.access_token);
      }
      resolve(tokenResponse.access_token);
    };
    tokenClient.requestAccessToken({ prompt: "" });
  });
}

function logout() {
  const token = getAccessToken();
  if (token && typeof google !== "undefined" && google.accounts && google.accounts.oauth2) {
    google.accounts.oauth2.revoke(token, () => {});
  }
  saveSession(null);
  currentUser = null;
  window.location.href = "login.html";
}

/** Demo login without Google (offline testing) */
function setUserDemo(email, name, role) {
  saveSession({
    email,
    name,
    photo: null,
    role,
    accessToken: ""
  });
}

function updateHeaderUI() {
  const userBar = document.getElementById("userBar");
  const adminBar = document.getElementById("adminBar");
  if (!userBar) return;

  if (!currentUser) {
    userBar.innerHTML = `<a href="login.html" class="btn btn-sm btn-primary">Login</a>`;
    if (adminBar) adminBar.style.display = "none";
    return;
  }

  const initials = (currentUser.name || "U").split(" ").map(w => w[0]).join("").slice(0, 2).toUpperCase();
  const roleClass = currentUser.role === "cr" ? "role-cr" : "role-student";
  const roleLabel = currentUser.role === "cr" ? "CR" : "Student";

  userBar.innerHTML = `
    <div class="user-avatar">${currentUser.photo ? `<img src="${currentUser.photo}" alt="">` : initials}</div>
    <div class="user-info">
      <span class="name">${escapeHtml(currentUser.name)}</span>
      <span class="role ${roleClass}">${roleLabel}</span>
    </div>
    <button class="btn-logout" type="button" onclick="logout()">Logout</button>
  `;

  if (adminBar) {
    adminBar.style.display = currentUser.role === "cr" ? "block" : "none";
  }
  document.querySelectorAll("[data-cr-only]").forEach(el => {
    el.style.display = currentUser.role === "cr" ? "" : "none";
  });
}

function escapeHtml(str) {
  const d = document.createElement("div");
  d.textContent = str || "";
  return d.innerHTML;
}

function showToast(msg, type = "info") {
  let box = document.querySelector(".toast-container");
  if (!box) {
    box = document.createElement("div");
    box.className = "toast-container";
    document.body.appendChild(box);
  }
  const t = document.createElement("div");
  t.className = "toast " + type;
  t.textContent = msg;
  box.appendChild(t);
  setTimeout(() => t.remove(), 3500);
}

async function initAuth() {
  currentUser = restoreSession();
  // Wait for GIS script
  let tries = 0;
  while (typeof google === "undefined" && tries < 40) {
    await new Promise(r => setTimeout(r, 50));
    tries++;
  }
  await initGoogleAuth();
  notifyAuth();
  updateHeaderUI();
}

document.addEventListener("DOMContentLoaded", () => {
  const toggle = document.getElementById("navToggle");
  const nav = document.getElementById("nav");
  if (toggle && nav) {
    toggle.addEventListener("click", () => nav.classList.toggle("open"));
    nav.querySelectorAll(".nav-link").forEach(l => {
      l.addEventListener("click", () => nav.classList.remove("open"));
    });
  }
  initAuth();
});

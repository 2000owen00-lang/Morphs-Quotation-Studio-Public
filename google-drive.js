/**
 * Client-side Google Drive & Google Picker integration for Morphs Quotation Studio.
 * Uses Google Identity Services (GSI) OAuth 2.0 with strictly in-memory access tokens
 * and least-privilege Picker scopes (drive.file + drive.metadata.readonly).
 */

export const SCOPES = [
  "https://www.googleapis.com/auth/drive.file",
  "https://www.googleapis.com/auth/drive.metadata.readonly",
];

// Public GCP project metadata for evident-bonfire-5m2sj (Starter Tier).
const GCP_PROJECT_ID = "evident-bonfire-5m2sj";
const GCP_APP_NUMBER = "237110789410";
const CLIENTS_CONSOLE_URL = `https://console.cloud.google.com/auth/clients?project=${GCP_PROJECT_ID}&utm_source=antigravity`;
const AUDIENCE_CONSOLE_URL = `https://console.cloud.google.com/auth/audience?project=${GCP_PROJECT_ID}&utm_source=antigravity`;

// Optional built-in public Web OAuth Client ID (*.apps.googleusercontent.com).
// Never store a client secret here.
const DEFAULT_GOOGLE_CLIENT_ID = "";
const CLIENT_ID_STORAGE_KEY = "morphs.googleDrive.clientId";
const CLIENT_ID_RE = /^[0-9]+-[a-z0-9-]+\.apps\.googleusercontent\.com$/i;

const DEFAULT_EXPIRY_S = 3599;
const EXPIRY_BUFFER_S = 300;
const AUTH_TIMEOUT_MS = 60_000;

let tokenClient = null;
let tokenClientForId = "";
let inFlightRequest = null;
// In-memory token cache only — NEVER persisted to localStorage, sessionStorage, IndexedDB, or cookies.
let cachedAccessToken = null;
let tokenExpiryTime = null;
let pendingResolve = null;
let pendingReject = null;
let pickerApiPromise = null;

function zh() {
  return document.querySelector("#language")?.textContent === "English";
}

function t(en, tc) {
  return zh() ? tc : en;
}

function showInlineError(message) {
  const errEl = document.getElementById("file-error");
  if (errEl) {
    errEl.textContent = message || "";
    errEl.hidden = !message;
  }
  const statusEl = document.getElementById("status");
  if (statusEl && message) statusEl.textContent = message;
}

function setStatus(message) {
  const statusEl = document.getElementById("status");
  if (statusEl) statusEl.textContent = message;
}

function readStoredClientId() {
  try {
    const val = window.localStorage?.getItem(CLIENT_ID_STORAGE_KEY) || "";
    return val.trim();
  } catch {
    return "";
  }
}

function writeStoredClientId(clientId) {
  try {
    const clean = String(clientId || "").trim();
    if (clean) window.localStorage?.setItem(CLIENT_ID_STORAGE_KEY, clean);
    else window.localStorage?.removeItem(CLIENT_ID_STORAGE_KEY);
  } catch {
    /* ignore storage errors in private browsing */
  }
}

export function getGoogleClientId() {
  const metaOverride = document.querySelector('meta[name="google-client-id"]')?.content?.trim() || "";
  const stored = readStoredClientId();
  return stored || DEFAULT_GOOGLE_CLIENT_ID || metaOverride || "";
}

export function setGoogleClientId(nextId) {
  const clean = String(nextId || "").trim();
  if (clean && !CLIENT_ID_RE.test(clean)) {
    throw new Error(t(
      "Client ID should end with .apps.googleusercontent.com (from Google Cloud Auth Clients).",
      "用戶端 ID 應以 .apps.googleusercontent.com 結尾（於 Google Cloud Auth Clients 複製）。",
    ));
  }
  const prev = getGoogleClientId();
  writeStoredClientId(clean);
  if (clean !== prev) {
    clearAccessToken();
    tokenClient = null;
    tokenClientForId = "";
  }
  syncDriveUi();
}

export function setAccessToken(token, expiresInSeconds = DEFAULT_EXPIRY_S) {
  cachedAccessToken = token;
  tokenExpiryTime = Date.now() + Math.max(60, expiresInSeconds - EXPIRY_BUFFER_S) * 1000;
  syncDriveUi();
}

export function hasValidAccessToken() {
  return Boolean(cachedAccessToken && tokenExpiryTime && Date.now() < tokenExpiryTime);
}

export function clearAccessToken() {
  cachedAccessToken = null;
  tokenExpiryTime = null;
  const reject = pendingReject;
  pendingResolve = null;
  pendingReject = null;
  inFlightRequest = null;
  reject?.(new Error("Authentication cleared"));
  syncDriveUi();
}

export function revokeAccessToken() {
  const token = cachedAccessToken;
  clearAccessToken();
  if (token && window.google?.accounts?.oauth2?.revoke) {
    try {
      window.google.accounts.oauth2.revoke(token, () => {});
    } catch {
      /* ignore revoke failure */
    }
  }
  setStatus(t("Disconnected from Google Drive.", "已中斷 Google Drive 連線。"));
}

function waitForGlobal(predicate, timeoutMs = 8000) {
  if (predicate()) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const start = Date.now();
    const timer = window.setInterval(() => {
      if (predicate()) {
        window.clearInterval(timer);
        resolve();
      } else if (Date.now() - start >= timeoutMs) {
        window.clearInterval(timer);
        reject(new Error(t(
          "Google scripts did not finish loading. Check your internet connection or ad blocker and try again.",
          "Google 腳本未能載入。請檢查網絡連線或廣告攔截器後再試。",
        )));
      }
    }, 100);
  });
}

export function initGoogleAuth(clientId = getGoogleClientId()) {
  if (!clientId || !window.google?.accounts?.oauth2) return false;
  if (tokenClient && tokenClientForId === clientId) return true;
  tokenClient = window.google.accounts.oauth2.initTokenClient({
    client_id: clientId,
    scope: SCOPES.join(" "),
    callback: (res) => {
      const resolve = pendingResolve;
      const reject = pendingReject;
      pendingResolve = null;
      pendingReject = null;
      if (res?.error) {
        reject?.(new Error(res.error_description || res.error));
        return;
      }
      if (!res?.access_token) {
        reject?.(new Error(t("No access token returned by Google.", "Google 未有回傳存取權杖。")));
        return;
      }
      setAccessToken(res.access_token, Number(res.expires_in) || DEFAULT_EXPIRY_S);
      resolve?.(res.access_token);
    },
    error_callback: (err) => {
      const reject = pendingReject;
      pendingResolve = null;
      pendingReject = null;
      const code = err?.type || err?.message || "popup_closed_or_blocked";
      reject?.(new Error(code));
    },
  });
  tokenClientForId = clientId;
  return true;
}

export async function getAccessToken({ interactive = true, prompt } = {}) {
  if (hasValidAccessToken() && cachedAccessToken) return cachedAccessToken;
  if (!interactive) throw new Error("Not authenticated");
  const clientId = getGoogleClientId();
  if (!clientId) throw new Error("missing_client_id");
  await waitForGlobal(() => Boolean(window.google?.accounts?.oauth2));
  if (!initGoogleAuth(clientId) || !tokenClient) {
    throw new Error(t("Google Sign-In failed to initialize.", "無法初始化 Google 登入。"));
  }
  if (inFlightRequest) return inFlightRequest;

  const client = tokenClient;
  inFlightRequest = new Promise((resolve, reject) => {
    const tid = window.setTimeout(() => {
      if (!pendingReject) return;
      pendingResolve = null;
      pendingReject = null;
      inFlightRequest = null;
      reject(new Error("timeout"));
    }, AUTH_TIMEOUT_MS);

    pendingResolve = (tok) => {
      window.clearTimeout(tid);
      inFlightRequest = null;
      resolve(tok);
    };
    pendingReject = (err) => {
      window.clearTimeout(tid);
      inFlightRequest = null;
      reject(err);
    };

    try {
      client.requestAccessToken(prompt !== undefined ? { prompt } : {});
    } catch (err) {
      window.clearTimeout(tid);
      pendingResolve = null;
      pendingReject = null;
      inFlightRequest = null;
      reject(err instanceof Error ? err : new Error(String(err)));
    }
  });
  return inFlightRequest;
}

function loadPickerApi() {
  if (window.google?.picker?.PickerBuilder) return Promise.resolve();
  if (pickerApiPromise) return pickerApiPromise;
  pickerApiPromise = (async () => {
    await waitForGlobal(() => Boolean(window.gapi?.load));
    await new Promise((resolve, reject) => {
      let done = false;
      const tid = window.setTimeout(() => {
        if (!done) {
          done = true;
          reject(new Error(t("Google Picker failed to load.", "無法載入 Google 檔案選擇器。")));
        }
      }, 10000);
      window.gapi.load("picker", {
        callback: () => {
          if (done) return;
          done = true;
          window.clearTimeout(tid);
          resolve();
        },
        onerror: () => {
          if (done) return;
          done = true;
          window.clearTimeout(tid);
          reject(new Error(t("Google Picker failed to load.", "無法載入 Google 檔案選擇器。")));
        },
      });
    });
  })().catch((err) => {
    pickerApiPromise = null;
    throw err;
  });
  return pickerApiPromise;
}

async function fetchDriveRaw(url, init = {}, { interactive = true } = {}) {
  const token = await getAccessToken({ interactive });
  const headers = new Headers(init.headers || {});
  headers.set("Authorization", `Bearer ${token}`);
  const response = await fetch(url, { ...init, headers });
  if (response.status === 401) {
    clearAccessToken();
    throw new Error("401_unauthorized");
  }
  if (!response.ok) {
    let detail = response.statusText;
    try {
      const body = await response.json();
      if (body?.error?.message) detail = body.error.message;
    } catch {
      /* ignore non-JSON error body */
    }
    throw new Error(`Google Drive API (${response.status}): ${detail}`);
  }
  return response;
}

function formatDriveError(err) {
  const msg = String(err?.message || err || "");
  if (msg === "popup_closed" || msg === "popup_closed_or_blocked") {
    return t("Google sign-in popup was closed before completing.", "Google 登入視窗在完成前已關閉。");
  }
  if (msg === "popup_failed_to_open" || /popup_blocked/i.test(msg)) {
    return t("Popup blocked by browser. Allow popups for this site and try again.", "瀏覽器已封鎖彈出視窗，請允許本網站彈出視窗後再試。");
  }
  if (msg === "timeout") {
    return t("Google sign-in timed out. Please click Open from Google Drive again.", "Google 登入逾時，請再按一次「從 Google Drive 開啟」。");
  }
  if (msg === "401_unauthorized") {
    return t("Google Drive session expired. Please click Open from Google Drive to sign in again.", "Google Drive 登入階段已過期，請再按一次以重新授權。");
  }
  if (/access_denied/i.test(msg)) {
    return t(
      "Access denied by Google. If the OAuth app is in Testing mode, add your Google account under Test users in Google Cloud Auth Audience.",
      "Google 拒絕存取。如 OAuth 應用程式處於測試模式，請於 Google Cloud Auth Audience 新增測試使用者。",
    );
  }
  if (/origin_mismatch|redirect_uri_mismatch/i.test(msg)) {
    return t(
      `Origin mismatch: add ${location.origin} to Authorized JavaScript origins in Google Cloud Auth Clients.`,
      `來源網址不符：請於 Google Cloud Auth Clients 的「已授權 JavaScript 來源」加入 ${location.origin}。`,
    );
  }
  return msg || t("Google Drive request failed.", "Google Drive 要求失敗。");
}

function showGooglePicker(accessToken) {
  return new Promise((resolve) => {
    const pickerOrigin = window.location.ancestorOrigins?.length
      ? window.location.ancestorOrigins[window.location.ancestorOrigins.length - 1]
      : window.location.origin;

    const jsonView = new window.google.picker.DocsView(window.google.picker.ViewId.DOCS)
      .setIncludeFolders(true)
      .setQuery(".json");
    if (typeof jsonView.setLabel === "function") {
      jsonView.setLabel(t("JSON Projects", "JSON 專案檔"));
    }

    const myDriveView = new window.google.picker.DocsView(window.google.picker.ViewId.DOCS)
      .setIncludeFolders(true);
    if (typeof myDriveView.setLabel === "function") {
      myDriveView.setLabel(t("My Drive", "我的雲端硬碟"));
    }

    const sharedView = new window.google.picker.DocsView(window.google.picker.ViewId.DOCS)
      .setOwnedByMe(false)
      .setIncludeFolders(true);
    if (typeof sharedView.setLabel === "function") {
      sharedView.setLabel(t("Shared with me", "與我共用"));
    }

    // Starter Tier rule: omit .setDeveloperKey(); .setOAuthToken + .setOrigin + .setAppId works without an API key.
    const builder = new window.google.picker.PickerBuilder()
      .setTitle(t("Select a Morphs project (.json) from Google Drive", "從 Google Drive 選擇 Morphs 專案 (.json)"))
      .setLocale(zh() ? "zh-TW" : "en")
      .setAppId(GCP_APP_NUMBER)
      .setOAuthToken(accessToken)
      .setOrigin(pickerOrigin)
      .addView(jsonView)
      .addView(myDriveView)
      .addView(sharedView)
      .setCallback((data) => {
        if (data?.action === window.google.picker.Action.PICKED) {
          resolve({ ok: true, doc: data.docs?.[0] || null });
        } else if (data?.action === window.google.picker.Action.CANCEL) {
          resolve({ ok: false, cancelled: true });
        }
      });

    builder.build().setVisible(true);
  });
}

async function downloadDriveFile(fileId, fallbackName = "project.json") {
  const id = encodeURIComponent(fileId);
  const metaRes = await fetchDriveRaw(
    `https://www.googleapis.com/drive/v3/files/${id}?fields=id,name,modifiedTime,mimeType,size&supportsAllDrives=true`,
  );
  const meta = await metaRes.json();
  if (meta?.size && Number(meta.size) > 128e6) {
    throw new Error(t("File exceeds 128 MB.", "檔案超過 128 MB。"));
  }
  const mediaRes = await fetchDriveRaw(
    `https://www.googleapis.com/drive/v3/files/${id}?alt=media&supportsAllDrives=true`,
  );
  const buffer = await mediaRes.arrayBuffer();
  const rawText = window.MorphsLibrary?.decodeBuffer
    ? window.MorphsLibrary.decodeBuffer(buffer)
    : new TextDecoder("utf-8").decode(new Uint8Array(buffer));
  const stripped = rawText.replace(/^\uFEFF/, "").trim();
  if (!stripped) {
    throw new Error(t("The selected Google Drive file is empty.", "所選 Google Drive 檔案是空的。"));
  }
  try {
    JSON.parse(stripped);
  } catch (err) {
    throw new Error(t(
      `Selected file "${meta?.name || fallbackName}" is not valid JSON: ${err.message}`,
      `所選檔案「${meta?.name || fallbackName}」並非有效的 JSON：${err.message}`,
    ));
  }
  const normalized = window.MorphsLibrary?.normalizeJsonText
    ? window.MorphsLibrary.normalizeJsonText(stripped)
    : stripped;
  return {
    ok: true,
    id: meta?.id || fileId,
    name: meta?.name || fallbackName,
    modified: meta?.modifiedTime || null,
    text: normalized,
    target: `gdrive:${meta?.id || fileId}`,
    location: "Google Drive",
    readOnly: false,
  };
}

export async function saveExistingDriveFile(fileId, text, name) {
  try {
    const id = encodeURIComponent(fileId);
    const res = await fetchDriveRaw(
      `https://www.googleapis.com/upload/drive/v3/files/${id}?uploadType=media&fields=id,name,modifiedTime&supportsAllDrives=true`,
      {
        method: "PATCH",
        headers: { "Content-Type": "application/json; charset=UTF-8" },
        body: text,
      },
    );
    const meta = await res.json();
    showInlineError("");
    return {
      ok: true,
      name: meta?.name || name || "Morphs-project.json",
      target: `gdrive:${meta?.id || fileId}`,
      modified: meta?.modifiedTime || null,
      location: "Google Drive",
    };
  } catch (err) {
    console.error("[Morphs Google Drive Save]", err);
    const message = formatDriveError(err);
    showInlineError(message);
    return { ok: false, error: err?.message === "401_unauthorized" ? "auth" : "failed", message };
  }
}

export async function createDriveFile(name, text) {
  const safeName = window.MorphsLibrary?.suggestName
    ? window.MorphsLibrary.suggestName(name, text)
    : (name || "Morphs-project.json");
  const boundary = `morphs_${Date.now().toString(36)}`;
  const metadata = JSON.stringify({ name: safeName, mimeType: "application/json" });
  const body = [
    `--${boundary}`,
    "Content-Type: application/json; charset=UTF-8",
    "",
    metadata,
    `--${boundary}`,
    "Content-Type: application/json; charset=UTF-8",
    "",
    text,
    `--${boundary}--`,
  ].join("\r\n");

  const res = await fetchDriveRaw(
    "https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name,modifiedTime&supportsAllDrives=true",
    {
      method: "POST",
      headers: { "Content-Type": `multipart/related; boundary=${boundary}` },
      body,
    },
  );
  const meta = await res.json();
  return {
    ok: true,
    id: meta?.id || "",
    name: meta?.name || safeName,
    modified: meta?.modifiedTime || null,
    target: meta?.id ? `gdrive:${meta.id}` : null,
    location: "Google Drive",
  };
}

export async function openFromGoogleDrive() {
  const clientId = getGoogleClientId();
  if (!clientId) {
    openDriveDialog({ showNotice: t(
      "Paste your public Web OAuth Client ID once to enable Google Drive.",
      "只需貼上您的公開 Web OAuth 用戶端 ID 一次，即可啟用 Google Drive。",
    ) });
    return { ok: false, needsSetup: true };
  }
  const btn = document.getElementById("gdrive-open");
  if (btn) btn.disabled = true;
  showInlineError("");
  setStatus(t("Connecting to Google Drive…", "正在連接 Google Drive…"));
  try {
    const token = await getAccessToken({ interactive: true });
    await loadPickerApi();
    setStatus(t("Choose a project file in Google Drive…", "請在 Google Drive 選擇專案檔案…"));
    const picked = await showGooglePicker(token);
    if (!picked.ok || !picked.doc?.id) {
      setStatus("");
      return { ok: false, cancelled: true };
    }
    setStatus(t(`Loading ${picked.doc.name || "project"} from Google Drive…`, `正在從 Google Drive 載入 ${picked.doc.name || "專案"}…`));
    const fileResult = await downloadDriveFile(picked.doc.id, picked.doc.name);
    if (typeof window.MorphsOpenText === "function") {
      const opened = window.MorphsOpenText(fileResult.text, fileResult);
      return { ok: Boolean(opened), ...fileResult };
    }
    throw new Error(t("Studio open handler is unavailable.", "工作室開啟功能暫時無法使用。"));
  } catch (err) {
    if (err?.message === "missing_client_id") {
      openDriveDialog();
      return { ok: false, needsSetup: true };
    }
    console.error("[Morphs Google Drive Open]", err);
    const message = formatDriveError(err);
    showInlineError(message);
    return { ok: false, error: err?.message || "failed", message };
  } finally {
    if (btn) btn.disabled = false;
  }
}

async function saveCurrentCopyToDrive() {
  const clientId = getGoogleClientId();
  if (!clientId) {
    setDialogFeedback(t("Enter and save your Web OAuth Client ID first.", "請先輸入並儲存 Web OAuth 用戶端 ID。"), "error");
    return;
  }
  if (typeof window.MorphsGetSavePayload !== "function") {
    setDialogFeedback(t("Unable to read current project data.", "無法讀取目前專案資料。"), "error");
    return;
  }
  const saveBtn = document.getElementById("gdrive-save-new");
  if (saveBtn) saveBtn.disabled = true;
  setDialogFeedback(t("Saving a copy to Google Drive…", "正在儲存副本至 Google Drive…"), "info");
  try {
    const payload = await window.MorphsGetSavePayload();
    const saved = await createDriveFile(payload.name, payload.text);
    if (saved.ok && typeof window.MorphsSetFileTarget === "function") {
      window.MorphsSetFileTarget(saved, payload.fingerprint);
    }
    showInlineError("");
    setStatus(t(`Saved to Google Drive: ${saved.name}`, `已儲存至 Google Drive：${saved.name}`));
    setDialogFeedback(t(`Saved to Google Drive: ${saved.name}`, `已儲存至 Google Drive：${saved.name}`), "ok");
    syncDriveUi();
  } catch (err) {
    console.error("[Morphs Google Drive Save New]", err);
    const message = formatDriveError(err);
    setDialogFeedback(message, "error");
    showInlineError(message);
  } finally {
    if (saveBtn) saveBtn.disabled = false;
  }
}

function setDialogFeedback(message, kind = "") {
  const el = document.getElementById("gdrive-dialog-msg");
  if (!el) return;
  el.textContent = message || "";
  el.dataset.kind = kind;
  el.hidden = !message;
}

function openDriveDialog({ showNotice = "" } = {}) {
  const dialog = document.getElementById("gdrive-dialog");
  if (!dialog) return;
  syncDriveUi();
  const input = document.getElementById("gdrive-client-id");
  if (input) input.value = getGoogleClientId();
  setDialogFeedback(showNotice, showNotice ? "info" : "");
  if (!dialog.open) dialog.showModal();
}

function syncDriveUi() {
  const openBtn = document.getElementById("gdrive-open");
  const openLabel = document.getElementById("gdrive-open-label");
  const cfgBtn = document.getElementById("gdrive-settings");
  const connected = hasValidAccessToken();
  const configured = Boolean(getGoogleClientId());

  if (openLabel) {
    openLabel.textContent = t("Open from Google Drive", "從 Google Drive 開啟");
  }
  if (openBtn) {
    openBtn.title = configured
      ? t("Open a saved .json project from Google Drive", "從 Google Drive 開啟已儲存的 .json 專案")
      : t("Connect Google Drive to open .json projects", "連接 Google Drive 以開啟 .json 專案");
    openBtn.dataset.connected = connected ? "true" : "false";
  }
  if (cfgBtn) {
    const label = t("Google Drive settings", "Google Drive 設定");
    cfgBtn.setAttribute("aria-label", label);
    cfgBtn.title = label;
  }

  const titleEl = document.getElementById("gdrive-dialog-title");
  if (titleEl) titleEl.textContent = t("Google Drive", "Google Drive");

  const leadEl = document.getElementById("gdrive-dialog-lead");
  if (leadEl) {
    leadEl.textContent = configured
      ? t(
        "Open .json projects directly from Google Drive or save a copy of your current project to Drive. Projects opened from Drive save back to Drive when you press Save.",
        "可直接從 Google Drive 開啟 .json 專案，或將目前專案儲存副本至雲端硬碟。從 Google Drive 開啟的專案按「儲存」時會直接更新原檔。",
      )
      : t(
        "Your Google Cloud project (evident-bonfire-5m2sj) already has Google Drive API, Google Picker API, OAuth consent screen, and https://2000owen00-lang.github.io authorized. Paste your public Web OAuth Client ID below to connect.",
        "您的 Google Cloud 專案（evident-bonfire-5m2sj）已啟用 Google Drive API、Google Picker API、OAuth 同意畫面及 https://2000owen00-lang.github.io 授權。在下方貼上公開的 Web OAuth 用戶端 ID 即可連線。",
      );
  }

  const statusBadge = document.getElementById("gdrive-auth-state");
  if (statusBadge) {
    statusBadge.textContent = connected
      ? t("Connected (session active in memory)", "已連線（授權僅存於記憶體）")
      : configured
        ? t("Ready to sign in with Google", "已設定，按下即可使用 Google 登入")
        : t("Client ID needed (one-time setup)", "需要用戶端 ID（只需設定一次）");
    statusBadge.dataset.state = connected ? "connected" : configured ? "ready" : "setup";
  }

  const clientLabel = document.getElementById("gdrive-client-id-label");
  if (clientLabel) {
    clientLabel.textContent = t("Web OAuth Client ID (public)", "Web OAuth 用戶端 ID（公開）");
  }

  const clientsLink = document.getElementById("gdrive-clients-link");
  if (clientsLink) {
    clientsLink.href = CLIENTS_CONSOLE_URL;
    clientsLink.textContent = t("Open Google Cloud Auth Clients ↗", "開啟 Google Cloud Auth Clients ↗");
  }
  const audienceLink = document.getElementById("gdrive-audience-link");
  if (audienceLink) {
    audienceLink.href = AUDIENCE_CONSOLE_URL;
    audienceLink.textContent = t("Manage Test Users (Audience) ↗", "管理測試使用者（Audience）↗");
  }

  const saveConnectBtn = document.getElementById("gdrive-save-connect");
  if (saveConnectBtn) {
    saveConnectBtn.textContent = configured
      ? t("Save ID & Open Drive Picker", "儲存並開啟 Google Drive")
      : t("Connect & Open Google Drive", "連線並開啟 Google Drive");
  }
  const saveNewBtn = document.getElementById("gdrive-save-new");
  if (saveNewBtn) {
    saveNewBtn.textContent = t("Save current project to Drive", "儲存目前專案至 Google Drive");
    saveNewBtn.hidden = !configured;
  }
  const disconnectBtn = document.getElementById("gdrive-disconnect");
  if (disconnectBtn) {
    disconnectBtn.textContent = t("Disconnect Google Drive", "中斷 Google Drive 連線");
    disconnectBtn.hidden = !connected;
  }
  const closeBtn = document.getElementById("gdrive-dialog-close");
  if (closeBtn) {
    closeBtn.textContent = t("Close", "關閉");
  }
}

function wireDialogLightDismiss(dialog) {
  if (!dialog || "closedBy" in HTMLDialogElement.prototype) return;
  const outside = (e) => {
    const r = dialog.getBoundingClientRect();
    return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
  };
  let pressedOutside = false;
  dialog.addEventListener("pointerdown", (e) => { pressedOutside = outside(e); });
  dialog.addEventListener("pointerup", (e) => {
    if (pressedOutside && outside(e)) dialog.close();
  });
}

function bindDriveUi() {
  const openBtn = document.getElementById("gdrive-open");
  const cfgBtn = document.getElementById("gdrive-settings");
  const dialog = document.getElementById("gdrive-dialog");
  const form = document.getElementById("gdrive-setup-form");
  const saveNewBtn = document.getElementById("gdrive-save-new");
  const disconnectBtn = document.getElementById("gdrive-disconnect");

  openBtn?.addEventListener("click", () => {
    openFromGoogleDrive();
  });

  cfgBtn?.addEventListener("click", () => {
    openDriveDialog();
  });

  form?.addEventListener("submit", (event) => {
    event.preventDefault();
    const input = document.getElementById("gdrive-client-id");
    const nextId = input?.value?.trim() || "";
    if (!nextId) {
      setDialogFeedback(t("Please paste your Web OAuth Client ID.", "請貼上您的 Web OAuth 用戶端 ID。"), "error");
      input?.focus();
      return;
    }
    try {
      setGoogleClientId(nextId);
      setDialogFeedback("", "");
      dialog?.close();
      openFromGoogleDrive();
    } catch (err) {
      setDialogFeedback(err.message, "error");
      input?.focus();
    }
  });

  saveNewBtn?.addEventListener("click", () => {
    saveCurrentCopyToDrive();
  });

  disconnectBtn?.addEventListener("click", () => {
    revokeAccessToken();
    setDialogFeedback(t("Disconnected. In-memory access token cleared.", "已中斷連線，記憶體存取權杖已清除。"), "ok");
  });

  if (dialog) {
    wireDialogLightDismiss(dialog);
    dialog.addEventListener("close", () => {
      dialog.returnValue = "";
    });
  }

  const language = document.querySelector("#language");
  if (language) {
    new MutationObserver(() => syncDriveUi()).observe(language, {
      childList: true,
      characterData: true,
      subtree: true,
    });
  }

  syncDriveUi();
}

window.MorphsGoogleDrive = {
  SCOPES,
  getClientId: getGoogleClientId,
  setClientId: setGoogleClientId,
  hasValidAccessToken,
  clearAccessToken,
  revokeAccessToken,
  openFromGoogleDrive,
  saveExistingDriveFile,
  createDriveFile,
  openDialog: openDriveDialog,
};

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", bindDriveUi);
} else {
  bindDriveUi();
}

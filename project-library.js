const pending = { open: null };

let queuedJob = "";

window.MorphsLibrary = {
  save,
  open() {
    const job = queuedJob || takeJobParam();
    queuedJob = "";
    if (job) return loadDrive(job);
    pending.open ??= pickLocalJson().finally(() => {
      pending.open = null;
    });
    return pending.open;
  },
  queueJob(id) {
    queuedJob = typeof id === "string" ? id : "";
  },
  cancelQueuedJob() {
    queuedJob = "";
  },
};

function zh() {
  return document.querySelector("#language")?.textContent === "English";
}

function t(en, tc) {
  return zh() ? tc : en;
}

function sanitizeFilename(name, fallback = "Morphs-project.json") {
  const raw = typeof name === "string" && name.trim() ? name.trim().split(/[/\\]/).pop() : "";
  const cleaned = (raw || fallback).replace(/[^\w.-]+/g, "_").replace(/^_+|_+$/g, "");
  if (!cleaned) return fallback;
  return cleaned.toLowerCase().endsWith(".json") ? cleaned : `${cleaned}.json`;
}

function suggestName(name, text) {
  const base = typeof name === "string" && name.trim() ? name.trim().split(/[/\\]/).pop() : "";
  if (base) return sanitizeFilename(base);
  try {
    const doc = JSON.parse(stripBom(text));
    const number = typeof doc?.number === "string" ? doc.number.trim() : "";
    const project = typeof doc?.project === "string" ? doc.project.trim() : "";
    const label = (number || project || "Morphs-project").replace(/[^\w.-]+/g, "_").replace(/^_+|_+$/g, "").slice(0, 80);
    return `Morphs-${label || "project"}.json`;
  } catch {
    return "Morphs-project.json";
  }
}

function stripBom(text) {
  return typeof text === "string" ? text.replace(/^\uFEFF/, "") : "";
}

/**
 * Ensures opened JSON files parse cleanly with BOM stripped and safe defaults
 * for project metadata fields that might have been out of range or omitted.
 */
function normalizeOpenedJsonText(rawText) {
  const cleaned = stripBom(rawText);
  let doc;
  try {
    doc = JSON.parse(cleaned);
  } catch {
    return cleaned;
  }
  if (!doc || typeof doc !== "object" || Array.isArray(doc)) return cleaned;
  if (doc.version == null && (doc.projectNature === "consultancy" || doc.consultancy)) {
    doc.version = 6;
  }
  if (Array.isArray(doc.progressPercents)) {
    doc.progressPercents = doc.progressPercents
      .map(Number)
      .filter((n) => Number.isFinite(n) && n >= 0 && n <= 100);
  }
  if (doc.depositPercent != null) {
    const dp = Number(doc.depositPercent);
    doc.depositPercent = Number.isFinite(dp) ? Math.min(100, Math.max(0, dp)) : 50;
  }
  if (doc.paymentMethod && !["full", "deposit", "progress"].includes(doc.paymentMethod)) {
    doc.paymentMethod = "full";
  }
  if (doc.plates == null && (doc.projectNature === "consultancy" || doc.consultancy)) {
    doc.plates = [{
      id: 1,
      name: "Plate 01",
      process: "fdm",
      material: "PLA Matte",
      hours: 0,
      minutes: 0,
      grams: 0,
      rate: 52,
      repeats: 1,
      colour: "#FFFFFF",
      photos: [],
    }];
  }
  return JSON.stringify(doc);
}

async function save(input) {
  const target = typeof input?.target === "string" ? input.target : "";
  const drive = /^onedrive:(.+)$/i.exec(target);
  const library = /^db:([0-9a-f-]{36})$/i.exec(target);
  if (input?.saveAs === true || (!drive && !library)) {
    const downloaded = downloadJson(suggestName(input?.name, input?.text), input?.text);
    if (!downloaded.ok || !drive) return { ...downloaded, target: drive ? target : null, location: downloaded.ok && !drive ? t("Downloads", "下載資料夾") : downloaded.location };
    return { ...downloaded, target, modified: input?.knownModified ?? null, location: "OneDrive" };
  }
  if (drive) {
    const result = await putJson("/api/onedrive/file", {
      id: drive[1],
      text: input.text,
      knownModified: input.knownModified ?? null,
      force: input.force === true,
    });
    if (!result.ok && result.status === 401) location.href = "/login";
    return result;
  }
  const result = await postJson("/api/projects", input);
  if (!result.ok && result.status === 401) location.href = "/login";
  return result;
}

function downloadJson(name, text) {
  try {
    const blob = new Blob([text], { type: "application/json;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = name;
    link.rel = "noopener";
    link.style.display = "none";
    document.body.append(link);
    link.click();
    // Defer removal and revocation so browsers finish starting the async download.
    setTimeout(() => {
      link.remove();
      URL.revokeObjectURL(url);
    }, 10000);
    return { ok: true, name, browser: true, location: t("This computer", "本機") };
  } catch {
    return { ok: false, error: "failed" };
  }
}

function pickLocalJson() {
  return new Promise((resolve) => {
    let settled = false;
    let cancelTimer = 0;

    // Attach the file input to the DOM so Safari, iOS, and Chromium always fire change/cancel.
    const input = document.createElement("input");
    input.type = "file";
    input.accept = ".json,application/json,text/plain";
    input.style.position = "fixed";
    input.style.left = "-9999px";
    input.style.top = "0";
    input.style.opacity = "0";
    input.style.pointerEvents = "none";
    document.body.append(input);

    const cleanup = () => {
      clearTimeout(cancelTimer);
      window.removeEventListener("focus", onFocus);
      input.remove();
    };

    const finish = (value) => {
      if (settled) return;
      settled = true;
      cleanup();
      resolve(value);
    };

    input.addEventListener("change", async () => {
      clearTimeout(cancelTimer);
      const file = input.files?.[0];
      if (!file) return finish({ ok: false, cancelled: true });
      if (file.size > 128e6) return finish({ ok: false, error: "size" });
      try {
        const rawText = await file.text();
        finish({
          ok: true,
          text: normalizeOpenedJsonText(rawText),
          name: file.name,
          target: null,
          modified: null,
          location: t("This computer", "本機"),
          readOnly: false,
        });
      } catch {
        finish({ ok: false, error: "read" });
      }
    }, { once: true });

    input.addEventListener("cancel", () => {
      finish({ ok: false, cancelled: true });
    }, { once: true });

    const onFocus = () => {
      window.removeEventListener("focus", onFocus);
      // Wait generously before assuming cancel so slow OS dialogs finish populating input.files.
      cancelTimer = window.setTimeout(() => {
        if (!settled && !input.files?.length) finish({ ok: false, cancelled: true });
      }, 2500);
    };
    window.addEventListener("focus", onFocus, { once: true });

    try {
      input.click();
    } catch {
      finish({ ok: false, error: "failed" });
    }
  });
}

function takeJobParam() {
  const params = new URLSearchParams(location.search);
  const id = params.get("job");
  if (!id) return "";
  params.delete("job");
  const query = params.toString();
  history.replaceState(null, "", `${location.pathname}${query ? `?${query}` : ""}${location.hash}`);
  return id;
}

async function loadDrive(id) {
  const result = await getJson(`/api/onedrive/file?id=${encodeURIComponent(id)}`);
  if (!result.ok || typeof result.text !== "string") return { ok: false, error: result.error || "missing" };
  return {
    ok: true,
    text: normalizeOpenedJsonText(result.text),
    name: result.name || "job.json",
    target: `onedrive:${result.id || id}`,
    modified: result.modified ?? null,
    location: "OneDrive",
    readOnly: false,
  };
}

if (new URLSearchParams(location.search).get("job")) {
  window.addEventListener("load", () => document.querySelector("#load")?.click());
}

async function postJson(url, body) {
  try {
    const response = await fetch(url, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
      cache: "no-store",
    });
    return readResult(response);
  } catch {
    return { ok: false, error: "failed" };
  }
}

async function putJson(url, body) {
  try {
    const response = await fetch(url, {
      method: "PUT",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
      cache: "no-store",
    });
    return readResult(response);
  } catch {
    return { ok: false, error: "failed" };
  }
}

async function getJson(url) {
  try {
    const response = await fetch(url, { cache: "no-store" });
    return readResult(response);
  } catch {
    return { ok: false, error: "failed" };
  }
}

async function readResult(response) {
  let body = null;
  try {
    body = await response.json();
  } catch {
    body = null;
  }
  if (!response.ok) {
    const error = body && typeof body.error === "string" ? body.error : "failed";
    return { ok: false, error, status: response.status };
  }
  return body && typeof body === "object" ? { ok: true, ...body } : { ok: false, error: "failed" };
}

// Static public edition uses local JSON open/save directly in the browser without server session endpoints.
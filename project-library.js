const pending = { open: null, cancel: null };

let queuedJob = "";
let fileInputEl = null;

function zh() {
  return document.querySelector("#language")?.textContent === "English";
}

function t(en, tc) {
  return zh() ? tc : en;
}

function ensureFileInput() {
  if (fileInputEl && document.body.contains(fileInputEl)) return fileInputEl;
  const existing = document.querySelector("#project-json-input");
  if (existing) {
    fileInputEl = existing;
    return fileInputEl;
  }
  const input = document.createElement("input");
  input.id = "project-json-input";
  input.type = "file";
  input.accept = ".json,application/json,.txt,text/plain";
  input.tabIndex = -1;
  input.setAttribute("aria-hidden", "true");
  input.className = "project-file-input";
  const host = document.querySelector(".project-actions") || document.body;
  host.append(input);
  fileInputEl = input;
  return input;
}

window.MorphsLibrary = {
  save,
  open() {
    const job = queuedJob || takeJobParam();
    queuedJob = "";
    if (job) return loadDrive(job);
    // Cancel any stale unresolved picker so a blocked dialog never deadlocks Open…
    if (pending.cancel) pending.cancel();
    const promise = pickLocalJson().finally(() => {
      if (pending.open === promise) {
        pending.open = null;
        pending.cancel = null;
      }
    });
    pending.open = promise;
    return promise;
  },
  openFile(file) {
    return readLocalJsonFile(file);
  },
  decodeBuffer,
  suggestName,
  normalizeJsonText: normalizeOpenedJsonText,
  queueJob(id) {
    queuedJob = typeof id === "string" ? id : "";
  },
  cancelQueuedJob() {
    queuedJob = "";
  },
};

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
  return typeof text === "string" ? text.replace(/^\uFEFF/, "").trim() : "";
}

function decodeBuffer(buffer) {
  const bytes = new Uint8Array(buffer);
  if (bytes.length >= 2 && bytes[0] === 0xff && bytes[1] === 0xfe) {
    return new TextDecoder("utf-16le").decode(bytes.subarray(2));
  }
  if (bytes.length >= 2 && bytes[0] === 0xfe && bytes[1] === 0xff) {
    return new TextDecoder("utf-16be").decode(bytes.subarray(2));
  }
  if (bytes.length >= 3 && bytes[0] === 0xef && bytes[1] === 0xbb && bytes[2] === 0xbf) {
    return new TextDecoder("utf-8").decode(bytes.subarray(3));
  }
  return new TextDecoder("utf-8").decode(bytes);
}

const VALID_CURRENCIES = new Set(["HKD", "USD", "EUR", "GBP", "CNY", "JPY", "AUD", "CAD", "SGD"]);
const VALID_APPROVERS = new Set(["OW", "DC", "RM"]);
const DATA_IMAGE_RE = /^data:image\/(png|jpeg);base64,[A-Za-z0-9+/=]+$/;

const DEFAULT_PLATE = {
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
};

const NUMERIC_DEFAULTS = {
  discountBeforeStudent: 0,
  maintenance: 1.5,
  power: 200,
  electricity: 1.5,
  fdmFailure: 15,
  slaFailure: 35,
  labour: 0,
  labourRate: 80,
  packaging: 0,
  plateFee: 15,
  grossMargin: 55,
  discount: 0,
  spoolPrice: 50,
  spoolWeight: 1000,
  shipping: 2,
  slaSpoolPrice: 120,
  slaSpoolWeight: 1000,
  slaShipping: 5,
  slaPlateFee: 25,
  slaMaintenance: 3,
  slaPower: 200,
  slaElectricity: 1.5,
};

const STRING_DEFAULTS = {
  business: "Morphs Design Group",
  businessEmail: "morphswork@gmail.com",
  businessPhone: "+852 9167 0862",
  businessAddress: "",
  client: "-",
  company: "-",
  email: "-",
  phone: "-",
  address: "-",
  project: "",
  number: "",
  date: "",
  due: "",
  notes: "",
};

function toBool(value, fallback = false) {
  if (typeof value === "boolean") return value;
  if (typeof value === "number") return value !== 0;
  if (typeof value === "string") {
    const low = value.trim().toLowerCase();
    if (low === "true" || low === "1" || low === "yes") return true;
    if (low === "false" || low === "0" || low === "no" || low === "") return false;
  }
  return fallback;
}

function toFinite(value, fallback = 0, min = 0, max = Infinity) {
  if (value == null || value === "") return fallback;
  const n = Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, n));
}

function normalizeColour(value) {
  if (value == null || value === "") return "#FFFFFF";
  if (typeof value !== "string") return "#FFFFFF";
  const trimmed = value.trim();
  if (/^#[0-9a-f]{6}$/i.test(trimmed)) return trimmed.toUpperCase();
  const short = /^#([0-9a-f])([0-9a-f])([0-9a-f])$/i.exec(trimmed);
  if (short) return `#${short[1]}${short[1]}${short[2]}${short[2]}${short[3]}${short[3]}`.toUpperCase();
  return "#FFFFFF";
}

function normalizeApproval(raw) {
  const clean = { revision: 1, reference: "", fingerprint: "", records: [], history: [] };
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return clean;
  const rev = Math.round(toFinite(raw.revision, 1, 1, 1e5));
  clean.revision = Number.isInteger(rev) && rev >= 1 ? rev : 1;
  clean.reference = typeof raw.reference === "string" ? raw.reference.slice(0, 300) : "";
  clean.fingerprint = typeof raw.fingerprint === "string" ? raw.fingerprint.slice(0, 200) : "";
  const cleanRecords = (list) => {
    if (!Array.isArray(list)) return [];
    const seen = new Set();
    const out = [];
    for (const r of list) {
      if (!r || typeof r !== "object") continue;
      if (!VALID_APPROVERS.has(r.approver) || seen.has(r.approver)) continue;
      if (typeof r.recordedAt !== "string" || Number.isNaN(Date.parse(r.recordedAt))) continue;
      seen.add(r.approver);
      out.push({ approver: r.approver, recordedAt: new Date(r.recordedAt).toISOString() });
    }
    return out;
  };
  clean.records = cleanRecords(raw.records);
  if (Array.isArray(raw.history)) {
    clean.history = raw.history.slice(0, 500).map((entry) => {
      if (!entry || typeof entry !== "object") return null;
      const eRev = Number.isInteger(entry.revision) ? entry.revision : Math.round(toFinite(entry.revision, 1, 0, 1e6));
      return {
        revision: eRev,
        reference: typeof entry.reference === "string" ? entry.reference.slice(0, 300) : "",
        records: cleanRecords(entry.records),
        total: Number.isFinite(Number(entry.total)) ? Number(entry.total) : null,
        currency: typeof entry.currency === "string" ? entry.currency.slice(0, 8) : "",
        required: Number.isInteger(entry.required) ? entry.required : null,
        supersededAt: typeof entry.supersededAt === "string" ? entry.supersededAt.slice(0, 40) : "",
        reason: typeof entry.reason === "string" ? entry.reason.slice(0, 300) : "",
      };
    }).filter(Boolean);
  }
  return clean;
}

function normalizePaymentMethod(value) {
  if (typeof value !== "string") return "full";
  const low = value.trim().toLowerCase();
  if (["progress", "p/p", "pp"].includes(low)) return "progress";
  if (["deposit", "d/p", "dp", "d/p + b/p"].includes(low)) return "deposit";
  return "full";
}

function normalizePlate(plate, idx, isConsultancy) {
  if (!plate || typeof plate !== "object" || Array.isArray(plate)) {
    return { ...DEFAULT_PLATE, id: idx + 1 };
  }
  const procRaw = typeof plate.process === "string" ? plate.process.trim().toLowerCase() : "fdm";
  const process = procRaw === "sla" ? "sla" : "fdm";
  let photos = [];
  const rawPhotos = Array.isArray(plate.photos)
    ? plate.photos
    : (typeof plate.photo === "string" && plate.photo ? [plate.photo] : []);
  photos = rawPhotos
    .filter((item) => typeof item === "string" && item.length <= 3e6 && DATA_IMAGE_RE.test(item))
    .slice(0, 12);
  const out = {
    ...plate,
    id: Number.isInteger(plate.id) && plate.id >= 1 ? plate.id : idx + 1,
    name: typeof plate.name === "string" ? plate.name.slice(0, 20000) : String(plate.name ?? `Plate ${String(idx + 1).padStart(2, "0")}`).slice(0, 20000),
    material: typeof plate.material === "string" ? plate.material.slice(0, 20000) : String(plate.material ?? "PLA Matte").slice(0, 20000),
    process,
    hours: toFinite(plate.hours, 0, 0, 1e9),
    minutes: Math.min(59, Math.round(toFinite(plate.minutes, 0, 0, 59))),
    grams: toFinite(plate.grams, 0, 0, 1e9),
    rate: toFinite(plate.rate, 52, 0, 1e9),
    repeats: Math.max(1, Math.round(toFinite(plate.repeats, 1, 1, 1e9))),
    colour: normalizeColour(plate.colour),
    photos,
  };
  delete out.photo;
  if (isConsultancy && out.estimate !== undefined) {
    // Hidden placeholder plates are unused in Consultancy mode; drop corrupt legacy estimates.
    const est = out.estimate;
    const okSettings = est && typeof est === "object" && est.settings
      && ["standard", "fine"].includes(est.settings.quality)
      && ["PLA", "PETG", "ABS"].includes(est.settings.material)
      && Number.isFinite(est.settings.scale) && est.settings.scale > 0 && est.settings.scale <= 1000
      && Number.isFinite(est.settings.allowance) && est.settings.allowance >= 0 && est.settings.allowance <= 120;
    if (!okSettings) delete out.estimate;
  }
  return out;
}

/**
 * Ensures opened JSON files parse cleanly with BOM stripped and safe defaults
 * for project metadata fields saved by older versions or edited externally.
 */
function normalizeOpenedJsonText(rawText) {
  const cleaned = stripBom(rawText);
  if (!cleaned) return cleaned;
  let doc;
  try {
    doc = JSON.parse(cleaned);
  } catch {
    return cleaned;
  }
  if (!doc || typeof doc !== "object" || Array.isArray(doc)) return cleaned;

  // Unwrap accidental envelope exports such as { data: { ... } } or { project: { ... } }.
  if (doc.consultancy === undefined && doc.plates === undefined && doc.projectNature === undefined) {
    if (doc.data && typeof doc.data === "object" && !Array.isArray(doc.data)
      && (doc.data.consultancy || doc.data.plates || doc.data.projectNature)) {
      doc = doc.data;
    } else if (doc.project && typeof doc.project === "object" && !Array.isArray(doc.project)
      && (doc.project.consultancy || doc.project.plates || doc.project.projectNature)) {
      doc = doc.project;
    }
  }

  const isConsultancy = doc.projectNature === "consultancy"
    || (doc.consultancy && typeof doc.consultancy === "object" && !Array.isArray(doc.consultancy));

  const parsedVersion = Number(doc.version);
  if ([1, 2, 3, 4, 5, 6].includes(parsedVersion)) {
    doc.version = parsedVersion;
  } else {
    doc.version = 6;
  }

  if (doc.documentRevision == null || doc.documentRevision === "") {
    doc.documentRevision = 0;
  } else {
    doc.documentRevision = Math.round(toFinite(doc.documentRevision, 0, 0, 999999));
  }

  doc.approval = normalizeApproval(doc.approval);
  doc.studentDiscount = toBool(doc.studentDiscount, false);
  doc.expedited = toBool(doc.expedited, false);

  if (doc.lang !== undefined) {
    const lowLang = String(doc.lang ?? "").trim().toLowerCase();
    doc.lang = /^(zh|tc|hk|tw)/.test(lowLang) ? "zh" : "en";
  } else {
    doc.lang = "en";
  }

  if (doc.currency !== undefined) {
    const cur = String(doc.currency ?? "").trim().toUpperCase();
    doc.currency = VALID_CURRENCIES.has(cur) ? cur : "HKD";
  } else {
    doc.currency = "HKD";
  }

  if (doc.type !== undefined) {
    const lowType = String(doc.type ?? "").trim().toLowerCase();
    doc.type = lowType.includes("quot") ? "Quotation" : "Invoice";
  } else {
    doc.type = "Invoice";
  }

  for (const [key, fallback] of Object.entries(NUMERIC_DEFAULTS)) {
    if (doc[key] === undefined) continue;
    const max = key === "grossMargin" ? 99.99 : (key === "discount" || key === "discountBeforeStudent" ? 100 : Infinity);
    doc[key] = toFinite(doc[key], fallback, 0, max);
  }
  // Ensure legacy v1/v2 fields do not trigger false failures when missing or null.
  if (doc.version < 3) {
    if (doc.markup !== undefined && !Number.isFinite(Number(doc.markup))) doc.markup = 0;
    if (doc.spoolDiscount !== undefined && !Number.isFinite(Number(doc.spoolDiscount))) doc.spoolDiscount = 0;
  }

  for (const [key, fallback] of Object.entries(STRING_DEFAULTS)) {
    if (doc[key] === undefined) continue;
    if (doc[key] == null) doc[key] = fallback;
    else if (typeof doc[key] !== "string") doc[key] = String(doc[key]);
    if (doc[key].length > 20000) doc[key] = doc[key].slice(0, 20000);
  }

  if (isConsultancy) {
    doc.projectNature = "consultancy";
    const c = (doc.consultancy && typeof doc.consultancy === "object" && !Array.isArray(doc.consultancy))
      ? { ...doc.consultancy }
      : {};
    if (typeof c.deliverables === "string") c.deliverables = [c.deliverables];
    else if (!Array.isArray(c.deliverables)) c.deliverables = [""];
    else c.deliverables = c.deliverables.map((item) => (item == null ? "" : String(item)));
    if (!c.deliverables.length) c.deliverables = [""];
    c.paymentMethod = normalizePaymentMethod(c.paymentMethod ?? doc.paymentMethod);
    c.depositPercent = c.depositPercent == null || c.depositPercent === ""
      ? String(toFinite(doc.depositPercent, 50, 0, 100))
      : String(toFinite(c.depositPercent, 50, 0, 100));
    if (c.machineCost == null || c.machineCost === "") {
      if (c.machineHours != null && c.machineHours !== "" || c.machineRate != null && c.machineRate !== "") {
        c.machineCost = (toFinite(c.machineHours, 0) * toFinite(c.machineRate, 0)).toFixed(2);
      }
    }
    doc.consultancy = c;
  }

  // Align progressPayment and top-level paymentMethod so opening a clean file stays clean.
  if (doc.progressPayment && typeof doc.progressPayment === "object" && !Array.isArray(doc.progressPayment)) {
    const rawItems = Array.isArray(doc.progressPayment.items) ? doc.progressPayment.items : null;
    if (rawItems) {
      doc.progressPayment.items = rawItems.map((entry) => {
        if (entry && typeof entry === "object") {
          return {
            percent: toFinite(entry.percent, 0, 0, 100),
            description: entry.description == null ? "" : String(entry.description),
          };
        }
        return { percent: toFinite(entry, 0, 0, 100), description: "" };
      });
    }
    if (Array.isArray(doc.progressPayment.percents)) {
      doc.progressPayment.percents = doc.progressPayment.percents
        .map((v) => Number(v))
        .filter((n) => Number.isFinite(n) && n >= 0 && n <= 100);
    } else if (rawItems) {
      doc.progressPayment.percents = doc.progressPayment.items.map((item) => item.percent);
    }
  }

  const normalizedProgress = Array.isArray(doc.progressPercents)
    ? doc.progressPercents.map((v) => Number(v)).filter((n) => Number.isFinite(n) && n >= 0 && n <= 100)
    : (Array.isArray(doc.progressPayment?.percents)
      ? doc.progressPayment.percents.map((v) => Number(v)).filter((n) => Number.isFinite(n) && n >= 0 && n <= 100)
      : null);
  if (normalizedProgress) doc.progressPercents = normalizedProgress;

  if (doc.paymentMethod !== undefined) {
    doc.paymentMethod = normalizePaymentMethod(doc.paymentMethod);
  } else {
    doc.paymentMethod = isConsultancy ? doc.consultancy.paymentMethod : "full";
  }
  if (isConsultancy && (doc.progressPayment?.on === true || doc.consultancy.paymentMethod === "progress")) {
    doc.consultancy.paymentMethod = "progress";
    doc.paymentMethod = "progress";
  }
  if (doc.depositPercent != null) {
    doc.depositPercent = toFinite(doc.depositPercent, 50, 0, 100);
  }

  if (!Array.isArray(doc.plates) || !doc.plates.length) {
    doc.plates = [{ ...DEFAULT_PLATE }];
  } else {
    doc.plates = doc.plates.slice(0, 100).map((plate, idx) => normalizePlate(plate, idx, isConsultancy));
  }

  return JSON.stringify(doc);
}

async function save(input) {
  const target = typeof input?.target === "string" ? input.target : "";
  const gdrive = /^gdrive:(.+)$/i.exec(target);
  const drive = /^onedrive:(.+)$/i.exec(target);
  const library = /^db:([0-9a-f-]{36})$/i.exec(target);
  if (gdrive && input?.saveAs !== true && typeof window.MorphsGoogleDrive?.saveExistingDriveFile === "function") {
    return window.MorphsGoogleDrive.saveExistingDriveFile(gdrive[1], input.text, input.name);
  }
  if (input?.saveAs === true || (!drive && !library)) {
    const downloaded = downloadJson(suggestName(input?.name, input?.text), input?.text);
    if (!downloaded.ok || !drive) return { ...downloaded, target: drive ? target : (gdrive ? target : null), location: downloaded.ok && !drive ? t("Downloads", "下載資料夾") : downloaded.location };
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

async function readLocalJsonFile(file) {
  if (!file) return { ok: false, cancelled: true };
  if (file.size > 128e6) return { ok: false, error: "size", message: t("File exceeds 128 MB.", "檔案超過 128 MB。") };
  if (file.size === 0) return { ok: false, error: "empty", message: t("The selected file is empty.", "所選檔案是空的。") };
  let rawText = "";
  try {
    const buffer = await file.arrayBuffer();
    rawText = decodeBuffer(buffer);
  } catch (err) {
    console.error("[Morphs Open] File read failed", err);
    return { ok: false, error: "read", message: t("Could not read the selected file.", "無法讀取所選檔案。") };
  }
  const stripped = stripBom(rawText);
  if (!stripped) {
    return { ok: false, error: "empty", message: t("The selected file is empty.", "所選檔案是空的。") };
  }
  try {
    JSON.parse(stripped);
  } catch (err) {
    console.error("[Morphs Open] Invalid JSON", err);
    return {
      ok: false,
      error: "json",
      message: t(`Not valid JSON: ${err.message}`, `並非有效的 JSON：${err.message}`),
    };
  }
  return {
    ok: true,
    text: normalizeOpenedJsonText(stripped),
    name: file.name,
    target: null,
    modified: null,
    location: t("This computer", "本機"),
    readOnly: false,
  };
}

function pickLocalJson() {
  return new Promise((resolve) => {
    let settled = false;
    const input = ensureFileInput();
    input.value = "";

    const cleanup = () => {
      input.removeEventListener("change", onChange);
      input.removeEventListener("cancel", onCancel);
    };

    const finish = (value) => {
      if (settled) return;
      settled = true;
      cleanup();
      resolve(value);
    };

    const onChange = async () => {
      const file = input.files?.[0];
      if (!file) return finish({ ok: false, cancelled: true });
      finish(await readLocalJsonFile(file));
    };

    const onCancel = () => {
      finish({ ok: false, cancelled: true });
    };

    pending.cancel = () => finish({ ok: false, cancelled: true });
    input.addEventListener("change", onChange, { once: true });
    input.addEventListener("cancel", onCancel, { once: true });

    try {
      input.click();
    } catch (err) {
      console.error("[Morphs Open] File picker failed", err);
      finish({ ok: false, error: "failed", message: t("Could not open the file picker.", "無法開啟檔案選擇器。") });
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
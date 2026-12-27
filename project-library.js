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

function esc(value) {
  return String(value ?? "").replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[ch]);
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

function suggestName(name, text) {
  const base = typeof name === "string" && name.trim() ? name.trim().split(/[/\\]/).pop() : "";
  if (base) return base;
  try {
    const document = JSON.parse(text);
    const number = typeof document?.number === "string" ? document.number.trim() : "";
    const project = typeof document?.project === "string" ? document.project.trim() : "";
    const label = (number || project || "Morphs-project").replace(/[^\w#.-]+/g, "_").slice(0, 80);
    return `Morphs-${label}.json`;
  } catch {
    return "Morphs-project.json";
  }
}

function downloadJson(name, text) {
  try {
    const url = URL.createObjectURL(new Blob([text], { type: "application/json" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = name;
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
    return { ok: true, name, browser: true, location: t("This computer", "本機") };
  } catch {
    return { ok: false, error: "failed" };
  }
}

function pickLocalJson() {
  return new Promise((resolve) => {
    let settled = false;
    const finish = (value) => {
      if (settled) return;
      settled = true;
      resolve(value);
    };
    const input = document.createElement("input");
    input.type = "file";
    input.accept = ".json,application/json";
    input.onchange = async () => {
      const file = input.files?.[0];
      if (!file) return finish({ ok: false, cancelled: true });
      if (file.size > 128e6) return finish({ ok: false, error: "size" });
      finish({
        ok: true,
        text: await file.text(),
        name: file.name,
        target: null,
        modified: null,
        location: t("This computer", "本機"),
        readOnly: false,
      });
    };
    input.click();
    const onFocus = () => {
      window.removeEventListener("focus", onFocus);
      setTimeout(() => {
        if (!settled && !input.files?.length) finish({ ok: false, cancelled: true });
      }, 600);
    };
    window.addEventListener("focus", onFocus, { once: true });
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
    text: result.text,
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
import { richTextToHtml, hasRichText } from "./rich-text.js?v=consult-rich-4";

const STUDIO_VERSION = "2.8.0";

function lang() {
  return document.querySelector("#language")?.textContent === "English" ? "zh" : "en";
}
function t(en, zh) {
  return lang() === "zh" ? zh : en;
}
function filled(value) {
  const next = String(value ?? "").trim();
  return next && next !== "-" && next !== "—" ? next : "";
}
function field(key) {
  return filled(document.querySelector(`[data-key="${key}"]`)?.value);
}
function userNotes() {
  const notes = field("notes");
  if (!notes) return "";
  if (/PAYMENT METHOD:|付款方式|Hang Seng Bank|恒生銀行/.test(notes)) return "";
  return notes;
}
function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[ch]);
}
function text(value) {
  const next = String(value ?? "").trim();
  return next || "—";
}
function money(value) {
  const n = Number(value);
  return Number.isFinite(n) ? n.toFixed(2) : "0.00";
}
function num(value) {
  const n = Number(value);
  return Number.isFinite(n) ? n : 0;
}
function nature() {
  return document.documentElement.dataset.projectNature === "consultancy" ? "consultancy" : "print";
}
function consult() {
  return window.MorphsConsultState?.() || {};
}
function progressItems() {
  if (typeof window.MorphsPaymentItems === "function") {
    return window.MorphsPaymentItems();
  }
  return (window.MorphsPaymentProgress?.() || []).map((n) => ({ percent: Number(n), description: "" }));
}
function paymentHtml(total, currency) {
  const activeMethod = nature() === "consultancy"
    ? (consult().paymentMethod || "full")
    : (document.querySelector("#payment-method")?.value || "full");
  if (activeMethod === "deposit") {
    const rawPct = nature() === "consultancy"
      ? consult().depositPercent
      : document.querySelector("#deposit-percent")?.value;
    const pct = num(rawPct);
    return escapeHtml(`D/P + B/P · ${pct}%`);
  }
  if (activeMethod === "progress") {
    const items = progressItems();
    if (!items.length) return "P/P · —";
    const base = num(total);
    return `<div class="preview-rich-list">${items.map((item, idx) => {
      const pct = num(item.percent);
      const amt = base ? ` · ${escapeHtml(currency)} ${money(Math.round(base * pct) / 100)}` : "";
      const desc = hasRichText(item.description) ? `<div class="preview-rich-desc">${richTextToHtml(item.description)}</div>` : "";
      return `<div class="preview-progress-item"><span>${t("Progress", "進度")} ${idx + 1}: ${pct}%${amt}</span>${desc}</div>`;
    }).join("")}</div>`;
  }
  if (nature() !== "consultancy") {
    const grand = document.querySelector("#grand")?.textContent?.trim();
    return escapeHtml(grand ? `F/P · ${grand}` : "F/P · 100%");
  }
  return "F/P · 100%";
}
function deliverablesHtml(list) {
  const items = (list || []).filter((item) => hasRichText(item));
  if (!items.length) return "—";
  return `<div class="preview-rich-list">${items.map((item, idx) => (
    `<div class="preview-deliverable-item"><span class="preview-num">${idx + 1}.</span><span class="preview-rich-body">${richTextToHtml(item)}</span></div>`
  )).join("")}</div>`;
}
function plateRows() {
  return [...document.querySelectorAll("#plate-list .plate")].map((plate, index) => {
    const name = plate.querySelector(".plate-head input")?.value?.trim() || `${t("Plate", "工作板")} ${index + 1}`;
    const process = plate.querySelector('[data-p="process"]')?.value || "";
    const material = plate.querySelector('[data-p="material"]')?.value || "";
    return `${name} · ${[process, material].filter(Boolean).join(" · ") || "—"}`;
  });
}
function consultCost() {
  const c = consult();
  const machine = c.machineCost != null && c.machineCost !== ""
    ? num(c.machineCost)
    : num(c.machineHours) * num(c.machineRate);
  return num(c.labourHours) * num(c.labourRate) + num(c.filamentCost) + machine + num(c.packaging) + num(c.other);
}
function optional(label, value) {
  const next = String(value ?? "").trim();
  return next ? [[label, escapeHtml(next)]] : [];
}
function rows(items) {
  return items.map(([label, value, isHtml]) => (
    `<div class="preview-row"><span>${escapeHtml(label)}</span><div class="preview-val">${isHtml ? value : escapeHtml(text(value))}</div></div>`
  )).join("");
}

export function studioVersion() {
  return STUDIO_VERSION;
}

export function keepLanguage() {
  const button = document.querySelector("#language");
  const host = document.querySelector(".side-language");
  if (button && host && button.parentElement !== host) host.append(button);
}

export function placeApproval() {
  const box = document.querySelector("#approval-box");
  const host = document.querySelector("#preview-approval");
  if (box && host && box.parentElement !== host) host.append(box);
}

export function openPreviewForApproval() {
  document.querySelector('[data-tab="preview"]')?.click();
  placeApproval();
  document.querySelector("#approval-box")?.scrollIntoView({ block: "center" });
}

export function renderPreviewPage() {
  const root = document.querySelector("#preview-summary");
  if (!root) return;
  const currency = field("currency") || document.querySelector("#currency-label")?.textContent?.trim() || "HKD";
  const total = document.querySelector("#grand")?.textContent?.trim() || "";
  const profit = document.querySelector("#profit")?.textContent?.trim() || "";
  const dates = [field("date"), field("due")].filter(Boolean).join(" → ");
  const common = [
    [t("Document", "文件"), `${text(field("type"))} ${text(field("number"))}`],
    ...optional(t("Dates", "日期"), dates).map(([k, v]) => [k, v, true]),
    [t("Project", "項目"), field("project")],
    [t("From", "由"), field("business")],
    [t("Client", "客戶"), field("client")],
    [t("Company", "公司"), field("company")],
    ...optional(t("Contact", "聯絡"), [field("email"), field("phone")].filter(Boolean).join(" · ")).map(([k, v]) => [k, v, true]),
    ...optional(t("Notes", "備註"), userNotes()).map(([k, v]) => [k, v, true]),
  ];
  let extra = [];
  if (nature() === "consultancy") {
    const state = consult();
    extra = [
      [t("Category", "類別"), state.category],
      [t("Deliverables", "交付"), deliverablesHtml(state.deliverables), true],
      [t("Revisions", "修改"), state.revisionLimit],
      [t("Fee", "費用"), `${currency} ${money(state.fee)}`],
      [t("Cost", "成本"), `${currency} ${money(consultCost())}`],
      [t("Payment", "付款"), paymentHtml(state.fee, currency), true],
    ];
  } else {
    extra = [
      [t("Plates", "工作板"), plateRows().join(" · ")],
      [t("Total", "總額"), total ? `${currency} ${total}` : ""],
      [t("Profit", "利潤"), profit],
      [t("Payment", "付款"), paymentHtml(total.replace(/[^\d.-]/g, ""), currency), true],
    ];
  }
  root.innerHTML = `<div class="preview-grid">${rows([...common, ...extra])}</div>`;
  placeApproval();
}

export function installStudioPreview() {
  window.MorphsStudioVersion = STUDIO_VERSION;
  const version = document.querySelector(".pre-version");
  if (version) version.textContent = STUDIO_VERSION;
  const editor = document.querySelector(".editor");
  if (editor && !document.querySelector("#preview-data")) {
    const section = document.createElement("section");
    section.id = "preview-data";
    section.className = "panel";
    section.hidden = true;
    section.innerHTML = `<div class="section-top"><div><h2>${t("Preview", "預覽")}</h2></div></div><div id="preview-summary"></div><div id="preview-approval"></div>`;
    const settings = document.querySelector("#settings");
    if (settings) settings.before(section);
    else editor.append(section);
  }
  const client = document.querySelector("#client-fields");
  if (client) {
    new MutationObserver(() => placeApproval()).observe(client, { childList: true, subtree: true });
  }
  const panel = document.querySelector("#preview-data");
  if (panel) {
    new MutationObserver(() => {
      if (!panel.hidden) renderPreviewPage();
    }).observe(panel, { attributes: true, attributeFilter: ["hidden"] });
  }
  const nav = document.querySelector(".side-nav");
  if (nav) {
    new MutationObserver(() => keepLanguage()).observe(nav, { childList: true, subtree: true });
  }
  const status = document.querySelector("#status");
  if (status) {
    new MutationObserver(() => {
      const message = status.textContent || "";
      if (/Approval incomplete|審批未完成/.test(message)) openPreviewForApproval();
    }).observe(status, { childList: true, characterData: true, subtree: true });
  }
  document.querySelector("#language")?.addEventListener("click", () => {
    requestAnimationFrame(() => {
      const heading = document.querySelector("#preview-data h2");
      if (heading) heading.textContent = t("Preview", "預覽");
      if (!document.querySelector("#preview-data")?.hidden) renderPreviewPage();
    });
  });
  keepLanguage();
  placeApproval();
}

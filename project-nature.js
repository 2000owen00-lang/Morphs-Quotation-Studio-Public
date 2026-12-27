import { startWebsiteOpening, WORDMARK_SVG } from "./website-opening.js";
import { mountNatureHeroGlow } from "./nature-choice-glow.js?v=preview-1";
import { installDocumentGraphic } from "./document-graphic.js?v=consult-pdf-2";
import { installConsultancyPdf } from "./consultancy-pdf.js?v=consult-pdf-3";
import { installStudioPreview, renderPreviewPage, placeApproval, keepLanguage } from "./studio-preview.js?v=preview-4";

const PRINT_TABS = [
  ["database", "00", "nature"],
  ["client", "01", "client"],
  ["plates", "02", "plates"],
  ["pricing", "03", "pricing"],
  ["preview", "04", "preview"],
  ["settings", "05", "settings"],
];
const CONSULT_TABS = [
  ["database", "00", "nature"],
  ["client", "01", "client"],
  ["scope", "02", "scope"],
  ["fees", "03", "fees"],
  ["cost", "04", "cost"],
  ["preview", "05", "preview"],
  ["settings", "06", "settings"],
];

const copy = {
  en: {
    nature: "Please Select Project Nature",
    preview: "Preview",
    kicker: "Quotation Studio",
    hint: "Choose Print Upon Demand or Consultancy Services, then press Confirm.",
    print: "Print Upon Demand",
    printHint: "Open the current quotation studio at the print plate.",
    consult: "Consultancy Services",
    consultHint: "Enter service category, deliverables, and revision limit.",
    confirm: "Confirm",
    pickFirst: "Choose a project nature, then press Confirm.",
    confirmed: "Project nature confirmed.",
    unsaved: "You have unsaved work. Switch project nature anyway?",
    needConfirm: "Press Confirm before opening this section.",
    client: "Client",
    plates: "Print Plate",
    pricing: "Pricing & Costs",
    settings: "Settings",
    scope: "Consultancy Scope",
    fees: "Fees and Payment",
    cost: "Cost Estimation",
    category: "Service Category",
    deliverables: "Deliverable List",
    addDeliverable: "Add deliverable",
    revision: "Revision Limit",
    fee: "Consultancy fee",
    feeHint: "Approval is on the Preview page.",
    paymentPlan: "Payment plan",
    paymentMethod: "Payment method",
    fullPayment: "Full Payment",
    depositBalance: "Deposit + Balance",
    depositPercent: "Deposit percentage (%)",
    paymentSchedule: "Payment schedule",
    scheduleHint: "Enter each progress payment as a percentage.",
    addSchedule: "Add progress payment",
    removeSchedule: "Remove progress payment",
    scheduleTotal: "Progress total",
    depositAmount: "Deposit",
    balanceAmount: "Balance",
    fullAmount: "Full payment",
    labourHours: "Labour (hours)",
    labourRate: "Labour rate per hour",
    filament: "Filament use (g)",
    filamentCost: "Filament cost",
    machineHours: "Machine time (hours)",
    machineRate: "Machine cost per hour",
    other: "Other cost",
    packaging: "Packaging / other inputs",
    estimateTotal: "Estimated cost",
    progress: "Progress Payment",
    printStudio: "3D PRINT QUOTATION STUDIO",
    consultStudio: "CONSULTANCY QUOTATION STUDIO",
    progressHint: "Enter each progress payment as a percentage.",
    addProgress: "Add progress payment",
    removeProgress: "Remove progress payment",
    percent: "%",
  },
  zh: {
    nature: "請選擇項目性質",
    preview: "預覽",
    kicker: "報價工作室",
    hint: "請選擇按需求列印或顧問服務，然後按確認。",
    print: "按需求列印",
    printHint: "進入現有報價工作室，並由列印工作板開始。",
    consult: "顧問服務",
    consultHint: "填寫服務類別、交付清單及修改次數上限。",
    confirm: "確認",
    pickFirst: "請先選擇項目性質，然後按確認。",
    confirmed: "已確認項目性質。",
    unsaved: "尚有未儲存的工作。仍要切換項目性質嗎？",
    needConfirm: "請先按確認，然後才開啟此部分。",
    client: "客戶",
    plates: "列印工作板",
    pricing: "定價及成本",
    settings: "設定",
    scope: "顧問範圍",
    fees: "費用及付款",
    cost: "成本估算",
    category: "服務類別",
    deliverables: "交付清單",
    addDeliverable: "新增交付項目",
    revision: "修改次數上限",
    fee: "顧問費用",
    feeHint: "審批在預覽頁進行。",
    paymentPlan: "付款安排",
    paymentMethod: "付款方式",
    fullPayment: "全額付款",
    depositBalance: "訂金及尾款",
    depositPercent: "訂金百分比 (%)",
    paymentSchedule: "付款時間表",
    scheduleHint: "請以百分比輸入每期進度付款。",
    addSchedule: "新增進度付款",
    removeSchedule: "移除進度付款",
    scheduleTotal: "進度合計",
    depositAmount: "訂金",
    balanceAmount: "尾款",
    fullAmount: "全額付款",
    labourHours: "人工（小時）",
    labourRate: "每小時人工費",
    filament: "線材用量（克）",
    filamentCost: "線材成本",
    machineHours: "機器時間（小時）",
    machineRate: "每小時機器成本",
    other: "其他成本",
    packaging: "包裝／其他輸入",
    estimateTotal: "估算成本",
    progress: "進度付款",
    printStudio: "3D 列印報價工作室",
    consultStudio: "顧問服務報價工作室",
    progressHint: "請以百分比輸入每期進度付款。",
    addProgress: "新增進度付款",
    removeProgress: "移除進度付款",
    percent: "%",
  },
};

const state = {
  pending: "",
  confirmed: "",
  extraDirty: false,
  consult: {
    category: "",
    deliverables: [""],
    revisionLimit: "",
    fee: "",
    paymentMethod: "full",
    depositPercent: "50",
    labourHours: "",
    labourRate: "",
    filament: "",
    filamentCost: "",
    machineHours: "",
    machineRate: "",
    other: "",
    packaging: "",
  },
  progress: ["50"],
};

function lang() {
  return document.querySelector("#language")?.textContent === "English" ? "zh" : "en";
}
function t(key) {
  return copy[lang()][key] || copy.en[key] || key;
}
function studioDirty() {
  const status = document.querySelector("#file-status")?.textContent || "";
  return /unsaved|not saved|未儲存|尚未儲存/i.test(status) || state.extraDirty;
}
function markDirty() {
  state.extraDirty = true;
}

function paintShader() {
  mountNatureHeroGlow(state.pending || state.confirmed || "print");
}

function applyNatureUi() {
  const nature = state.confirmed === "consultancy" ? "consultancy" : state.confirmed === "print" ? "print" : "";
  if (nature) document.documentElement.dataset.projectNature = nature;
  else delete document.documentElement.dataset.projectNature;
  const logo = document.querySelector(".side-brand .brand-logo");
  if (logo) logo.src = nature === "consultancy" ? "morphs-logo-black.png" : "morphs-logo.png";
  const label = document.querySelector(".header-label");
  if (label) label.textContent = nature === "consultancy" ? t("consultStudio") : t("printStudio");
  paintConsultEstimate();
}
function paintConsultEstimate() {
  if (state.confirmed !== "consultancy") return;
  const fee = num(state.consult.fee);
  const cost = num(consultTotal());
  const profit = fee - cost;
  const grand = document.querySelector("#grand");
  const profitEl = document.querySelector("#profit");
  const lines = document.querySelector("#cost-lines");
  const feeText = fee.toFixed(Number.isInteger(fee) ? 0 : 2);
  if (grand && grand.textContent !== feeText) grand.textContent = feeText;
  if (profitEl && profitEl.textContent !== profit.toFixed(2)) profitEl.textContent = profit.toFixed(2);
  if (!lines) return;
  const rows = [
    [t("labourHours"), `${num(state.consult.labourHours)} × ${num(state.consult.labourRate).toFixed(2)}`, (num(state.consult.labourHours) * num(state.consult.labourRate)).toFixed(2)],
    [t("filamentCost"), "", num(state.consult.filamentCost).toFixed(2)],
    [t("machineHours"), `${num(state.consult.machineHours)} × ${num(state.consult.machineRate).toFixed(2)}`, (num(state.consult.machineHours) * num(state.consult.machineRate)).toFixed(2)],
    [t("other"), "", num(state.consult.other).toFixed(2)],
    [t("packaging"), "", num(state.consult.packaging).toFixed(2)],
    [t("estimateTotal"), "", cost.toFixed(2)],
  ];
  const html = rows.map(([label, note, value]) => `<div class="cost-row"><span>${label}${note ? ` · ${note}` : ""}</span><strong>${value}</strong></div>`).join("");
  if (lines.innerHTML !== html) lines.innerHTML = html;
  const margin = document.querySelector("#margin");
  const marginText = fee ? `${((profit / fee) * 100).toFixed(1)}% ${lang() === "zh" ? "淨利" : "Net Profit"}` : "";
  if (margin && margin.textContent !== marginText) margin.textContent = marginText;
  const badge = document.querySelector("#approval-badge");
  if (badge) {
    const currency = document.querySelector("#currency-label")?.textContent?.trim() || "HKD";
    const required = currency !== "HKD" || Math.round(fee * 100) > 200000 ? 2 : 1;
    const count = document.querySelectorAll('#approval-box [data-approver][aria-pressed="true"]').length;
    const complete = count >= required;
    const title = (document.querySelector('[data-key="type"]')?.value || "Quotation") === "Quotation"
      ? (lang() === "zh" ? "內部審批" : "Internal approval")
      : (lang() === "zh" ? "報價審批" : "Quotation approval");
    const status = complete
      ? (lang() === "zh" ? "審批已完成。" : "Approval complete.")
      : (lang() === "zh" ? "審批未完成。" : "Approval incomplete.");
    const need = required === 1
      ? (lang() === "zh" ? "需要 1 位審批人。" : "1 approver required.")
      : (lang() === "zh" ? "需要 2 位審批人。" : "2 approvers required.");
    const badgeClass = `approval-badge ${complete ? "is-complete" : "is-pending"}`;
    const badgeHtml = `<span>${title}</span><strong>${status} ${count}/${required}</strong><small>${need}</small>`;
    if (badge.className !== badgeClass) badge.className = badgeClass;
    if (badge.innerHTML !== badgeHtml) badge.innerHTML = badgeHtml;
  }
}
function restorePrintEstimate() {
  const input = document.querySelector("#plate-list input, #pricing-fields input, #client-fields input");
  input?.dispatchEvent(new Event("input", { bubbles: true }));
  input?.dispatchEvent(new Event("change", { bubbles: true }));
}

function naturePanel() {
  return document.querySelector("#database");
}

function renderNature() {
  const panel = naturePanel();
  if (!panel) return;
  const hero = panel.querySelector(".nature-hero");
  if (!hero || !panel.querySelector("#nature-shader")) {
    panel.innerHTML = `
    <div class="nature-hero">
      <canvas id="nature-shader" aria-hidden="true"></canvas>
      <div class="hero-logo">${WORDMARK_SVG}</div>
      <p class="nature-kicker">${t("kicker")}</p>
      <h2 id="database-title">${t("nature")}</h2>
      <p>${t("hint")}</p>
      <div class="nature-toggle" role="group" aria-label="${t("nature")}">
        <button type="button" class="nature-choice" data-nature="print" aria-pressed="${state.pending === "print"}"><strong>${t("print")}</strong><span>${t("printHint")}</span></button>
        <button type="button" class="nature-choice" data-nature="consultancy" aria-pressed="${state.pending === "consultancy"}"><strong>${t("consult")}</strong><span>${t("consultHint")}</span></button>
      </div>
      <div class="nature-actions">
        <button type="button" class="primary" id="nature-confirm">${t("confirm")}</button>
        <p class="nature-status" id="nature-status" role="status"></p>
      </div>
    </div>`;
  } else {
    hero.querySelector(".nature-kicker").textContent = t("kicker");
    hero.querySelector("#database-title").textContent = t("nature");
    hero.querySelector(".nature-hero > p:not(.nature-kicker)").textContent = t("hint");
    hero.querySelector(".nature-toggle")?.setAttribute("aria-label", t("nature"));
    const print = hero.querySelector('[data-nature="print"]');
    const consult = hero.querySelector('[data-nature="consultancy"]');
    if (print) {
      print.setAttribute("aria-pressed", String(state.pending === "print"));
      print.querySelector("strong").textContent = t("print");
      print.querySelector("span").textContent = t("printHint");
    }
    if (consult) {
      consult.setAttribute("aria-pressed", String(state.pending === "consultancy"));
      consult.querySelector("strong").textContent = t("consult");
      consult.querySelector("span").textContent = t("consultHint");
    }
    const confirm = hero.querySelector("#nature-confirm");
    if (confirm) confirm.textContent = t("confirm");
  }
  paintShader();
}

function field(id, label, value, type = "text") {
  return `<label>${label}<input id="${id}" type="${type}" value="${escapeAttr(value)}"></label>`;
}
function escapeAttr(value) {
  return String(value ?? "").replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[ch]);
}

function renderConsult() {
  const scope = document.querySelector("#scope");
  const fees = document.querySelector("#fees");
  const cost = document.querySelector("#cost");
  if (scope) {
    scope.innerHTML = `<div class="section-top"><div><h2>${t("scope")}</h2></div></div>
      <div class="form-grid">${field("consult-category", t("category"), state.consult.category)}</div>
      <h3>${t("deliverables")}</h3>
      <div class="consult-list" id="deliverable-list">${state.consult.deliverables.map((item, index) => `
        <div class="consult-row"><input data-deliverable="${index}" value="${escapeAttr(item)}" aria-label="${t("deliverables")} ${index + 1}"><button type="button" data-remove-deliverable="${index}">−</button></div>`).join("")}</div>
      <button type="button" id="add-deliverable">${t("addDeliverable")}</button>
      <div class="form-grid">${field("consult-revision", t("revision"), state.consult.revisionLimit, "number")}</div>`;
  }
  if (fees) {
    const method = state.consult.paymentMethod;
    const deposit = method === "deposit";
    const progress = method === "progress";
    fees.innerHTML = `<div class="section-top"><div><h2>${t("fees")}</h2><p>${t("feeHint")}</p></div></div>
      <fieldset class="payment-plan-box" id="consult-payment-plan">
        <legend>${t("paymentPlan")}</legend>
        <div class="form-grid">
          ${field("consult-fee", t("fee"), state.consult.fee, "number")}
          <label>${t("paymentMethod")}<select id="consult-payment-method"><option value="full"${method === "full" ? " selected" : ""}>F/P · ${t("fullPayment")}</option><option value="deposit"${deposit ? " selected" : ""}>D/P + B/P · ${t("depositBalance")}</option><option value="progress"${progress ? " selected" : ""}>P/P · ${t("progress")}</option></select></label>
          <label ${deposit ? "" : "hidden"}>${t("depositPercent")}<input id="consult-deposit-percent" type="number" min="0" max="100" step="0.1" value="${escapeAttr(state.consult.depositPercent)}" ${deposit ? "" : "disabled"}></label>
        </div>
        <p class="fee-pay-result" id="consult-payment-result">${paymentSummary()}</p>
        ${progress ? progressMarkup("fee-progress", "data-fee-progress", "data-remove-fee-progress") : ""}
      </fieldset>`;
  }
  if (cost) {
    cost.innerHTML = `<div class="section-top"><div><h2>${t("cost")}</h2></div></div>
      <div class="form-grid">
        ${field("consult-labour-hours", t("labourHours"), state.consult.labourHours, "number")}
        ${field("consult-labour-rate", t("labourRate"), state.consult.labourRate, "number")}
        ${field("consult-filament", t("filament"), state.consult.filament, "number")}
        ${field("consult-filament-cost", t("filamentCost"), state.consult.filamentCost, "number")}
        ${field("consult-machine-hours", t("machineHours"), state.consult.machineHours, "number")}
        ${field("consult-machine-rate", t("machineRate"), state.consult.machineRate, "number")}
        ${field("consult-other", t("other"), state.consult.other, "number")}
        ${field("consult-packaging", t("packaging"), state.consult.packaging, "number")}
      </div>
      <p class="cost-sum">${t("estimateTotal")}: <span id="consult-cost-total">${consultTotal()}</span></p>`;
  }
}

function num(value) {
  const n = Number(value);
  return Number.isFinite(n) ? n : 0;
}
function consultTotal() {
  const c = state.consult;
  const total = num(c.labourHours) * num(c.labourRate) + num(c.filamentCost) + num(c.machineHours) * num(c.machineRate) + num(c.other) + num(c.packaging);
  return total.toFixed(2);
}
function money(value) {
  return num(value).toFixed(2);
}
function paymentSummary() {
  const fee = num(state.consult.fee);
  if (state.consult.paymentMethod === "progress") {
    return state.progress.map((value, index) => `${t("progress")} ${index + 1} ${num(value)}%: ${money(Math.round(fee * num(value)) / 100)}`).join(" · ");
  }
  if (state.consult.paymentMethod !== "deposit") return `${t("fullAmount")} · 100%: ${money(fee)}`;
  const percent = Math.min(100, Math.max(0, num(state.consult.depositPercent)));
  const deposit = Math.round(fee * percent) / 100;
  const balance = Math.round((fee - deposit) * 100) / 100;
  return `${t("depositAmount")} ${percent}%: ${money(deposit)} · ${t("balanceAmount")} ${100 - percent}%: ${money(balance)}`;
}
function scheduleTotal() {
  return state.progress.reduce((sum, value) => sum + num(value), 0).toFixed(1).replace(/\.0$/, "");
}

function ensureConsultPanels() {
  const editor = document.querySelector(".editor");
  if (!editor) return;
  for (const id of ["scope", "fees", "cost"]) {
    if (!document.getElementById(id)) {
      const section = document.createElement("section");
      section.id = id;
      section.className = "panel";
      section.hidden = true;
      editor.append(section);
    }
  }
}

function nav() {
  return document.querySelector(".side-nav nav");
}

function ensureTab(id) {
  const bar = nav();
  if (!bar || bar.querySelector(`[data-tab="${id}"]`)) return;
  const button = document.createElement("button");
  button.className = "tab";
  button.type = "button";
  button.dataset.tab = id;
  bar.append(button);
}

function paintNav() {
  const bar = nav();
  if (!bar) return;
  ["scope", "fees", "cost", "preview", "settings"].forEach(ensureTab);
  const tabs = state.confirmed === "consultancy" ? CONSULT_TABS : PRINT_TABS;
  const allowed = new Set(tabs.map(([id]) => id));
  bar.querySelectorAll(".tab").forEach((tab) => {
    tab.hidden = !allowed.has(tab.dataset.tab) || (!state.confirmed && tab.dataset.tab !== "database");
    if (tab.dataset.tab === "preview") tab.hidden = !state.confirmed;
  });
  for (const [id, number, key] of tabs) {
    const tab = bar.querySelector(`[data-tab="${id}"]`);
    if (!tab) continue;
    const label = id === "database" ? t("nature") : t(key);
    tab.innerHTML = `${number} <span>${label}</span>`;
    bar.append(tab);
  }
}

function showPanel(id) {
  const panelId = id === "preview" ? "preview-data" : id;
  document.querySelectorAll(".panel").forEach((panel) => {
    panel.hidden = panel.id !== panelId;
  });
  document.querySelectorAll(".tab").forEach((tab) => {
    const on = tab.dataset.tab === id;
    tab.classList.toggle("active", on);
    tab.setAttribute("aria-current", on ? "step" : "false");
  });
  document.querySelector(".app-shell")?.classList.toggle("is-nature", id === "database");
}

function go(id) {
  if (id !== "database" && !state.confirmed) {
    showPanel("database");
    const status = document.querySelector("#nature-status");
    if (status) status.textContent = t("needConfirm");
    return;
  }
  if (["scope", "fees", "cost", "preview"].includes(id)) {
    showPanel(id);
    requestAnimationFrame(() => showPanel(id));
    if (id === "preview") {
      renderPreviewPage();
      placeApproval();
    }
    return;
  }
  document.querySelector(`[data-tab="${id}"]`)?.dispatchEvent(new MouseEvent("click", { bubbles: true }));
  requestAnimationFrame(() => showPanel(id));
}

function confirmNature() {
  const status = document.querySelector("#nature-status");
  if (!state.pending) {
    if (status) status.textContent = t("pickFirst");
    return;
  }
  if (state.confirmed && state.pending !== state.confirmed && studioDirty() && !confirm(t("unsaved"))) return;
  state.confirmed = state.pending;
  document.documentElement.dataset.projectNature = state.confirmed;
  applyNatureUi();
  state.extraDirty = false;
  paintNav();
  mountProgress();
  if (status) status.textContent = t("confirmed");
  if (state.confirmed === "print") {
    restorePrintEstimate();
    go("plates");
  } else go("client");
}

function progressMarkup(prefix, valueAttr = "data-progress", removeAttr = "data-remove-progress") {
  return `<div class="progress-box" id="${prefix}">
    <p class="hint">${t("progressHint")}</p>
    <div class="progress-rows" id="${prefix}-rows">
      ${state.progress.map((value, index) => `<div class="progress-row"><label>${t("progress")} ${index + 1}<span class="progress-input"><input ${valueAttr}="${index}" type="number" min="0" max="100" step="0.1" value="${escapeAttr(value)}"><span>${t("percent")}</span></span></label><button type="button" ${removeAttr}="${index}" aria-label="${t("removeProgress")}">−</button></div>`).join("")}
    </div>
    <button type="button" class="progress-add">${t("addProgress")}</button>
    <p class="hint progress-total">${t("scheduleTotal")}: ${scheduleTotal()}%</p>
  </div>`;
}

function printMethod() {
  return document.querySelector("#payment-method")?.value || "full";
}

function mountProgress() {
  document.querySelector("#progress-payment")?.remove();
  document.querySelector("#print-progress")?.remove();
  const plan = document.querySelector("#payment-plan");
  if (plan) plan.hidden = state.confirmed === "consultancy";
  paintProgress();
}

function syncStudioProgress() {
  window.MorphsPaymentProgress = () => state.progress.map(Number);
  window.MorphsConsultState = () => ({ ...state.consult, deliverables: [...state.consult.deliverables] });
  window.MorphsApplyPaymentPlan?.({ percents: state.progress.map(Number) });
}

function paintProgress() {
  const plan = document.querySelector("#payment-plan");
  if (plan) {
    plan.hidden = state.confirmed === "consultancy";
    plan.toggleAttribute("hidden", state.confirmed === "consultancy");
    const existing = plan.querySelector("#print-progress");
    if (state.confirmed !== "consultancy" && printMethod() === "progress") {
      if (!existing) plan.insertAdjacentHTML("beforeend", progressMarkup("print-progress"));
      else existing.outerHTML = progressMarkup("print-progress");
    } else {
      existing?.remove();
    }
  }
  const consultPlan = document.querySelector("#consult-payment-plan");
  if (consultPlan && state.consult.paymentMethod === "progress") {
    const existing = consultPlan.querySelector("#fee-progress");
    if (!existing) consultPlan.insertAdjacentHTML("beforeend", progressMarkup("fee-progress", "data-fee-progress", "data-remove-fee-progress"));
  }
  window.MorphsPaymentProgress = () => state.progress.map(Number);
  window.MorphsConsultState = () => ({ ...state.consult, deliverables: [...state.consult.deliverables] });
}

function readConsultInputs() {
  const map = {
    "consult-category": "category",
    "consult-revision": "revisionLimit",
    "consult-fee": "fee",
    "consult-deposit-percent": "depositPercent",
    "consult-labour-hours": "labourHours",
    "consult-labour-rate": "labourRate",
    "consult-filament": "filament",
    "consult-filament-cost": "filamentCost",
    "consult-machine-hours": "machineHours",
    "consult-machine-rate": "machineRate",
    "consult-other": "other",
    "consult-packaging": "packaging",
  };
  for (const [id, key] of Object.entries(map)) {
    const input = document.getElementById(id);
    if (input) state.consult[key] = input.value;
  }
  document.querySelectorAll("[data-deliverable]").forEach((input) => {
    state.consult.deliverables[Number(input.dataset.deliverable)] = input.value;
  });
  const method = document.querySelector("#consult-payment-method");
  if (method) state.consult.paymentMethod = ["deposit", "progress"].includes(method.value) ? method.value : "full";
  const depositInput = document.querySelector("#consult-deposit-percent");
  if (depositInput) {
    depositInput.disabled = state.consult.paymentMethod !== "deposit";
    depositInput.closest("label")?.toggleAttribute("hidden", state.consult.paymentMethod !== "deposit");
  }
  const pay = document.querySelector("#consult-payment-result");
  if (pay) pay.textContent = paymentSummary();
  document.querySelectorAll(".progress-total").forEach((el) => {
    el.textContent = `${t("scheduleTotal")}: ${scheduleTotal()}%`;
  });
  const total = document.querySelector("#consult-cost-total");
  if (total) total.textContent = consultTotal();
  paintConsultEstimate();
}

function wrapLibrary() {
  const library = window.MorphsLibrary;
  if (!library || library.__natureWrapped) return;
  const save = library.save.bind(library);
  const open = library.open.bind(library);
  library.save = async (input) => {
    try {
      const data = JSON.parse(input.text);
      data.projectNature = state.confirmed;
      data.consultancy = state.consult;
      data.progressPayment = { on: state.confirmed === "consultancy" ? state.consult.paymentMethod === "progress" : printMethod() === "progress", percents: state.progress.map(Number) };
      data.progressPercents = state.progress.map(Number);
      input = { ...input, text: JSON.stringify(data, null, 2) };
    } catch {
      /* keep the original studio file if it is not JSON */
    }
    const result = await save(input);
    if (result?.ok) state.extraDirty = false;
    return result;
  };
  library.open = async () => {
    const result = await open();
    if (result?.ok && typeof result.text === "string") hydrate(result.text);
    return result;
  };
  library.__natureWrapped = true;
}

function hydrate(text) {
  try {
    const data = JSON.parse(text);
    if (data.projectNature === "print" || data.projectNature === "consultancy") {
      state.confirmed = data.projectNature;
      state.pending = data.projectNature;
      document.documentElement.dataset.projectNature = state.confirmed;
      applyNatureUi();
    }
    if (data.consultancy && typeof data.consultancy === "object") {
      state.consult = { ...state.consult, ...data.consultancy };
      if (!["full", "deposit", "progress"].includes(state.consult.paymentMethod)) state.consult.paymentMethod = "full";
      if (state.consult.depositPercent == null || state.consult.depositPercent === "") state.consult.depositPercent = "50";
    }
    const percents = data.progressPayment?.percents || data.progressPercents;
    if (Array.isArray(percents) && percents.length) state.progress = percents.map(String);
    if (data.progressPayment?.on === true || data.paymentMethod === "progress") {
      if (state.confirmed === "consultancy" || data.projectNature === "consultancy") state.consult.paymentMethod = "progress";
      window.MorphsApplyPaymentPlan?.({ method: "progress", percents: state.progress.map(Number) });
    }
    state.extraDirty = false;
    renderConsult();
    paintProgress();
    paintNav();
  } catch {
    /* ignore invalid files; the studio already reports them */
  }
}

function bind() {
  document.addEventListener("click", (event) => {
    const nature = event.target.closest(".nature-choice[data-nature]");
    if (nature) {
      state.pending = nature.dataset.nature;
      renderNature();
      return;
    }
    if (event.target.closest("#nature-confirm")) {
      confirmNature();
      return;
    }
    if (event.target.closest("#add-deliverable")) {
      state.consult.deliverables.push("");
      markDirty();
      renderConsult();
      return;
    }
    const removeDeliverable = event.target.closest("[data-remove-deliverable]");
    if (removeDeliverable) {
      const index = Number(removeDeliverable.dataset.removeDeliverable);
      state.consult.deliverables.splice(index, 1);
      if (!state.consult.deliverables.length) state.consult.deliverables.push("");
      markDirty();
      renderConsult();
      return;
    }
    if (event.target.closest("#progress-add, .progress-add")) {
      state.progress.push("");
      markDirty();
      paintProgress();
      renderConsult();
      return;
    }
    const removeFeeProgress = event.target.closest("[data-remove-fee-progress]");
    if (removeFeeProgress) {
      state.progress.splice(Number(removeFeeProgress.dataset.removeFeeProgress), 1);
      if (!state.progress.length) state.progress.push("");
      markDirty();
      paintProgress();
      renderConsult();
      return;
    }
    const removeProgress = event.target.closest("[data-remove-progress]");
    if (removeProgress) {
      state.progress.splice(Number(removeProgress.dataset.removeProgress), 1);
      if (!state.progress.length) state.progress.push("");
      markDirty();
      paintProgress();
      renderConsult();
      return;
    }
    const tab = event.target.closest(".tab");
    if (tab?.dataset.tab) {
      if (tab.dataset.tab !== "database" && !state.confirmed) {
        event.preventDefault();
        event.stopImmediatePropagation();
        go("database");
        return;
      }
      if (["scope", "fees", "cost", "preview"].includes(tab.dataset.tab)) {
        event.preventDefault();
        event.stopImmediatePropagation();
        showPanel(tab.dataset.tab);
        requestAnimationFrame(() => {
          showPanel(tab.dataset.tab);
          if (tab.dataset.tab === "preview") {
            renderPreviewPage();
            placeApproval();
          }
        });
      } else {
        requestAnimationFrame(() => showPanel(tab.dataset.tab));
      }
    }
  }, true);

  document.addEventListener("input", (event) => {
    if (event.target.dataset.progress != null) {
      state.progress[Number(event.target.dataset.progress)] = event.target.value;
      markDirty();
      document.querySelectorAll(".progress-total").forEach((el) => {
        el.textContent = `${t("scheduleTotal")}: ${scheduleTotal()}%`;
      });
      syncStudioProgress();
      return;
    }
    if (event.target.dataset.feeProgress != null) {
      state.progress[Number(event.target.dataset.feeProgress)] = event.target.value;
      markDirty();
      document.querySelectorAll(".progress-total").forEach((el) => {
        el.textContent = `${t("scheduleTotal")}: ${scheduleTotal()}%`;
      });
      const pay = document.querySelector("#consult-payment-result");
      if (pay) pay.textContent = paymentSummary();
      syncStudioProgress();
      return;
    }
    if (event.target.closest("#scope, #fees, #cost")) {
      readConsultInputs();
      markDirty();
    }
  });

  document.addEventListener("change", (event) => {
    if (event.target.id === "consult-payment-method") {
      readConsultInputs();
      markDirty();
      renderConsult();
    }
    if (event.target.id === "payment-method") {
      paintProgress();
    }
  });
  document.addEventListener("morphs-payment-plan", () => paintProgress());
}

function watchStudio() {
  const client = document.querySelector("#client-fields");
  if (client) {
    new MutationObserver(() => mountProgress()).observe(client, { childList: true });
  }
  const language = document.querySelector("#language");
  if (language) {
    new MutationObserver(() => {
      renderNature();
      renderConsult();
      document.querySelector("#print-progress")?.remove();
      document.querySelector("#fee-progress")?.remove();
      paintProgress();
      paintNav();
      applyNatureUi();
      keepLanguage();
      paintConsultEstimate();
      renderPreviewPage();
    }).observe(language, { childList: true, characterData: true, subtree: true });
  }
  const observer = new MutationObserver(() => {
    if (document.querySelector('[data-tab="settings"]')) {
      paintNav();
      observer.disconnect();
    }
  });
  observer.observe(document.querySelector(".side-nav") || document.body, { childList: true, subtree: true });
  const estimate = document.querySelector(".estimate-pane");
  if (estimate) {
    new MutationObserver(() => paintConsultEstimate()).observe(estimate, { childList: true, subtree: true, characterData: true });
  }
}

function boot() {
  ensureConsultPanels();
  renderNature();
  renderConsult();
  paintNav();
  applyNatureUi();
  keepLanguage();
  showPanel("database");
  mountProgress();
  wrapLibrary();
  bind();
  watchStudio();
  installDocumentGraphic();
  installConsultancyPdf();
  installStudioPreview();
  startWebsiteOpening();
  setTimeout(() => syncStudioProgress(), 0);
}

if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
else boot();

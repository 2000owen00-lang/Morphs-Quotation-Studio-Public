import { startWebsiteOpening, WORDMARK_SVG } from "./website-opening.js";
import { mountNatureHeroGlow } from "./nature-choice-glow.js?v=preview-1";
import { installDocumentGraphic } from "./document-graphic.js?v=consult-pdf-2";
import { installConsultancyPdf } from "./consultancy-pdf.js?v=consult-rich-8";
import { installStudioPreview, renderPreviewPage, placeApproval, keepLanguage } from "./studio-preview.js?v=consult-rich-6";
import {
  richTextToHtml,
  richTextToPlain,
  hasRichText,
  readRichEditor,
  richToolbarMarkup,
  applyRichCommand,
  handleRichEditorKeydown,
  handleRichEditorPaste,
  syncRichToolbarStates,
  wireRichToolbarFallback,
} from "./rich-text.js?v=consult-rich-6";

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
    deliverablePlaceholder: "Describe deliverable (Enter for new line, - then Tab to indent)",
    addDeliverable: "Add deliverable",
    removeDeliverable: "Remove deliverable",
    revision: "Revision Limit",
    fee: "Consultancy fee",
    feeHint: "Approval is on the Preview page.",
    paymentPlan: "Payment plan",
    paymentMethod: "Payment method",
    fullPayment: "Full Payment",
    depositBalance: "Deposit + Balance",
    depositPercent: "Deposit percentage (%)",
    paymentSchedule: "Payment schedule",
    scheduleHint: "Manually enter each stage percentage based on its work deliverables.",
    addSchedule: "Add progress payment",
    removeSchedule: "Remove progress payment",
    scheduleTotal: "Progress total",
    remaining: "Remaining",
    overBy: "Over by",
    balanced: "100% allocated",
    workDeliverables: "Work deliverables / milestone",
    workDeliverablesPlaceholder: "e.g. Deposit upon confirmation, 1. Concept design…",
    linkDeliverable: "Insert deliverable…",
    depositAmount: "Deposit",
    balanceAmount: "Balance",
    fullAmount: "Full payment",
    labourHours: "Labour (hours)",
    labourRate: "Labour rate per hour",
    filamentCost: "Filament cost",
    machineCost: "Machine cost",
    packaging: "Packaging cost",
    other: "Other cost",
    estimateTotal: "Estimated cost",
    progress: "Progress Payment",
    printStudio: "3D PRINT QUOTATION STUDIO",
    consultStudio: "CONSULTANCY QUOTATION STUDIO",
    progressHint: "Manually enter each stage percentage according to its work deliverables.",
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
    deliverablePlaceholder: "輸入交付項目內容（Enter 換行，- 後按 Tab 縮排）",
    addDeliverable: "新增交付項目",
    removeDeliverable: "移除交付項目",
    revision: "修改次數上限",
    fee: "顧問費用",
    feeHint: "審批在預覽頁進行。",
    paymentPlan: "付款安排",
    paymentMethod: "付款方式",
    fullPayment: "全額付款",
    depositBalance: "訂金及尾款",
    depositPercent: "訂金百分比 (%)",
    paymentSchedule: "付款時間表",
    scheduleHint: "請按相應的工作交付項目，手動輸入每期付款百分比。",
    addSchedule: "新增進度付款",
    removeSchedule: "移除進度付款",
    scheduleTotal: "進度合計",
    remaining: "尚欠",
    overBy: "超出",
    balanced: "已分配 100%",
    workDeliverables: "工作交付項目／付款階段說明",
    workDeliverablesPlaceholder: "例如：確認後訂金、1. 概念設計…",
    linkDeliverable: "插入交付項目…",
    depositAmount: "訂金",
    balanceAmount: "尾款",
    fullAmount: "全額付款",
    labourHours: "人工（小時）",
    labourRate: "每小時人工費",
    filamentCost: "線材成本",
    machineCost: "機器成本",
    packaging: "包裝成本",
    other: "其他成本",
    estimateTotal: "估算成本",
    progress: "進度付款",
    printStudio: "3D 列印報價工作室",
    consultStudio: "顧問服務報價工作室",
    progressHint: "請按相應的工作交付項目，手動輸入每期付款百分比。",
    addProgress: "新增進度付款",
    removeProgress: "移除進度付款",
    percent: "%",
  },
};

function makeProgressItem(percent = "", description = "") {
  return { percent: String(percent ?? ""), description: String(description ?? "") };
}

function normalizeProgressList(items, legacyPercents) {
  if (Array.isArray(items) && items.length) {
    return items.map((entry) => {
      if (entry && typeof entry === "object") {
        return makeProgressItem(entry.percent ?? "", entry.description ?? "");
      }
      return makeProgressItem(entry, "");
    });
  }
  if (Array.isArray(legacyPercents) && legacyPercents.length) {
    return legacyPercents.map((p) => makeProgressItem(p, ""));
  }
  return [makeProgressItem("50", "")];
}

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
    filamentCost: "",
    machineCost: "",
    packaging: "",
    other: "",
  },
  progress: [makeProgressItem("50", "")],
};

let lastActiveRichEditor = null;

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

function activeCurrency() {
  return document.querySelector('[data-key="currency"]')?.value?.trim()
    || document.querySelector("#currency-label")?.textContent?.trim()
    || "HKD";
}

function printTotalValue() {
  const raw = document.querySelector("#grand")?.textContent?.replace(/[^\d.-]/g, "") || "0";
  return num(raw);
}

function currentPaymentBaseTotal(isConsult) {
  return isConsult ? num(state.consult.fee) : printTotalValue();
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
    [t("machineCost"), "", num(state.consult.machineCost).toFixed(2)],
    [t("packaging"), "", num(state.consult.packaging).toFixed(2)],
    [t("other"), "", num(state.consult.other).toFixed(2)],
    [t("estimateTotal"), "", cost.toFixed(2)],
  ];
  const html = rows.map(([label, note, value]) => `<div class="cost-row"><span>${label}${note ? ` · ${note}` : ""}</span><strong>${value}</strong></div>`).join("");
  if (lines.innerHTML !== html) lines.innerHTML = html;
  const margin = document.querySelector("#margin");
  const marginText = fee ? `${((profit / fee) * 100).toFixed(1)}% ${lang() === "zh" ? "淨利" : "Net Profit"}` : "";
  if (margin && margin.textContent !== marginText) margin.textContent = marginText;
  const badge = document.querySelector("#approval-badge");
  if (badge) {
    const currency = activeCurrency();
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

    // Keep #approval-box on 05 Preview consistent with the Consultancy fee threshold.
    const boxStatus = document.querySelector("#approval-box .approval-status");
    if (boxStatus) {
      const boxCls = `approval-status ${complete ? "is-complete" : "is-pending"}`;
      if (boxStatus.className !== boxCls) boxStatus.className = boxCls;
      const boxBadge = boxStatus.querySelector(".badge");
      if (boxBadge) {
        const bCls = `badge ${complete ? "is-ok" : "is-warn"}`;
        if (boxBadge.className !== bCls) boxBadge.className = bCls;
        const bText = complete
          ? (lang() === "zh" ? "審批已完成。" : "APPROVAL COMPLETE.")
          : (lang() === "zh" ? "審批未完成。" : "APPROVAL INCOMPLETE.");
        if (boxBadge.textContent !== bText) boxBadge.textContent = bText;
      }
      const boxNeed = boxStatus.querySelector("strong");
      if (boxNeed && boxNeed.textContent !== need) boxNeed.textContent = need;
      const boxCount = boxStatus.querySelector("span:last-child");
      const countText = `${count}/${required}`;
      if (boxCount && boxCount.textContent !== countText) boxCount.textContent = countText;
    }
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
  return `<label>${label}<input id="${id}" type="${type}" value="${escapeAttr(value)}"${type === "number" ? ' min="0" step="any"' : ""}></label>`;
}
function escapeAttr(value) {
  return String(value ?? "").replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[ch]);
}
function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[ch]);
}

function formatTotalStatus() {
  const sum = state.progress.reduce((acc, item) => acc + num(item.percent), 0);
  const rounded = Math.round(sum * 10) / 10;
  const diff = Math.round((100 - rounded) * 10) / 10;
  const label = `${t("scheduleTotal")}: ${String(rounded).replace(/\.0$/, "")}%`;
  if (Math.abs(diff) < 0.001) {
    return { cls: "is-complete", text: `${label} · ${t("balanced")}` };
  }
  if (diff > 0) {
    return { cls: "is-warn", text: `${label} · ${t("remaining")}: ${String(diff).replace(/\.0$/, "")}%` };
  }
  return { cls: "is-warn", text: `${label} · ${t("overBy")}: ${String(Math.abs(diff)).replace(/\.0$/, "")}%` };
}

function deliverableQuickSelect(rowIndex, isConsult) {
  if (!isConsult) return "";
  const filled = state.consult.deliverables
    .map((item, idx) => ({ idx, plain: richTextToPlain(item).split("\n")[0].trim() }))
    .filter((entry) => entry.plain);
  if (!filled.length) return "";
  const options = filled
    .map(({ idx, plain }) => {
      const short = plain.length > 48 ? `${plain.slice(0, 48)}…` : plain;
      return `<option value="${idx}">${idx + 1}. ${escapeHtml(short)}</option>`;
    })
    .join("");
  return `<select class="progress-link-select" data-insert-deliverable="${rowIndex}" aria-label="${t("linkDeliverable")}"><option value="">${t("linkDeliverable")}</option>${options}</select>`;
}

function renderConsult() {
  const scope = document.querySelector("#scope");
  const fees = document.querySelector("#fees");
  const cost = document.querySelector("#cost");
  if (scope) {
    scope.innerHTML = `<div class="section-top"><div><h2>${t("scope")}</h2></div></div>
      <div class="form-grid">${field("consult-category", t("category"), state.consult.category)}</div>
      <h3>${t("deliverables")}</h3>
      ${richToolbarMarkup("scope-rich-toolbar", lang())}
      <ol class="consult-list" id="deliverable-list">${state.consult.deliverables.map((item, index) => `
        <li class="consult-row">
          <span class="deliverable-num" aria-hidden="true">${index + 1}.</span>
          <div class="rich-input" contenteditable="true" role="textbox" aria-multiline="true" data-deliverable="${index}" aria-label="${t("deliverables")} ${index + 1}" data-placeholder="${escapeAttr(t("deliverablePlaceholder"))}">${richTextToHtml(item)}</div>
          <button type="button" class="consult-remove" data-remove-deliverable="${index}" aria-label="${t("removeDeliverable")} ${index + 1}" title="${t("removeDeliverable")}">−</button>
        </li>`).join("")}</ol>
      <button type="button" id="add-deliverable">${t("addDeliverable")}</button>
      <div class="form-grid consult-revision-grid">${field("consult-revision", t("revision"), state.consult.revisionLimit, "number")}</div>`;
    wireRichToolbarFallback(scope);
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
        <div class="fee-pay-result" id="consult-payment-result">${paymentSummaryHtml()}</div>
        ${progress ? progressMarkup("fee-progress", "data-fee-progress", "data-remove-fee-progress", true) : ""}
      </fieldset>`;
    wireRichToolbarFallback(fees);
  }
  if (cost) {
    cost.innerHTML = `<div class="section-top"><div><h2>${t("cost")}</h2></div></div>
      <div class="form-grid">
        ${field("consult-labour-hours", t("labourHours"), state.consult.labourHours, "number")}
        ${field("consult-labour-rate", t("labourRate"), state.consult.labourRate, "number")}
        ${field("consult-filament-cost", t("filamentCost"), state.consult.filamentCost, "number")}
        ${field("consult-machine-cost", t("machineCost"), state.consult.machineCost, "number")}
        ${field("consult-packaging", t("packaging"), state.consult.packaging, "number")}
        ${field("consult-other", t("other"), state.consult.other, "number")}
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
  const total = num(c.labourHours) * num(c.labourRate) + num(c.filamentCost) + num(c.machineCost) + num(c.packaging) + num(c.other);
  return total.toFixed(2);
}
function money(value) {
  return num(value).toFixed(2);
}
function paymentSummaryHtml() {
  const fee = num(state.consult.fee);
  const currency = activeCurrency();
  if (state.consult.paymentMethod === "progress") {
    return `<div class="progress-summary-list">${state.progress.map((item, index) => {
      const pct = num(item.percent);
      const amt = money(Math.round(fee * pct) / 100);
      const desc = hasRichText(item.description) ? `<div class="progress-summary-desc">${richTextToHtml(item.description)}</div>` : "";
      return `<div class="progress-summary-item"><strong>${t("progress")} ${index + 1} · ${pct}%: ${currency} ${amt}</strong>${desc}</div>`;
    }).join("")}</div>`;
  }
  if (state.consult.paymentMethod !== "deposit") return `${t("fullAmount")} · 100%: ${currency} ${money(fee)}`;
  const percent = Math.min(100, Math.max(0, num(state.consult.depositPercent)));
  const deposit = Math.round(fee * percent) / 100;
  const balance = Math.round((fee - deposit) * 100) / 100;
  return `${t("depositAmount")} ${percent}%: ${currency} ${money(deposit)} · ${t("balanceAmount")} ${100 - percent}%: ${currency} ${money(balance)}`;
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

function progressMarkup(prefix, valueAttr = "data-progress", removeAttr = "data-remove-progress", isConsult = false) {
  const descAttr = isConsult ? "data-fee-progress-desc" : "data-progress-desc";
  const baseTotal = currentPaymentBaseTotal(isConsult);
  const currency = activeCurrency();
  const totalState = formatTotalStatus();
  return `<div class="progress-box" id="${prefix}">
    <p class="hint">${t("progressHint")}</p>
    ${richToolbarMarkup(`${prefix}-toolbar`, lang())}
    <div class="progress-rows" id="${prefix}-rows">
      ${state.progress.map((item, index) => {
        const pct = num(item.percent);
        const amt = money(Math.round(baseTotal * pct) / 100);
        return `<div class="progress-card" data-progress-card="${index}">
          <div class="progress-row">
            <label>${t("progress")} ${index + 1}
              <span class="progress-input">
                <input ${valueAttr}="${index}" type="number" min="0" max="100" step="0.1" value="${escapeAttr(item.percent)}" aria-label="${t("progress")} ${index + 1} ${t("percent")}">
                <span>${t("percent")}</span>
                <span class="progress-amount" data-progress-amount="${index}">${escapeHtml(currency)} ${amt}</span>
              </span>
            </label>
            <button type="button" class="consult-remove" ${removeAttr}="${index}" aria-label="${t("removeProgress")} ${index + 1}" title="${t("removeProgress")}">−</button>
          </div>
          <div class="progress-desc-wrap">
            <div class="progress-desc-head">
              <span class="progress-desc-label">${t("workDeliverables")}</span>
              ${deliverableQuickSelect(index, isConsult)}
            </div>
            <div class="rich-input rich-input-progress" contenteditable="true" role="textbox" aria-multiline="true" ${descAttr}="${index}" aria-label="${t("progress")} ${index + 1} ${t("workDeliverables")}" data-placeholder="${escapeAttr(t("workDeliverablesPlaceholder"))}">${richTextToHtml(item.description)}</div>
          </div>
        </div>`;
      }).join("")}
    </div>
    <button type="button" class="progress-add">${t("addProgress")}</button>
    <p class="hint progress-total ${totalState.cls}">${totalState.text}</p>
  </div>`;
}

function updateProgressDerivedUi() {
  const isConsult = state.confirmed === "consultancy";
  const baseTotal = currentPaymentBaseTotal(isConsult);
  const currency = activeCurrency();
  const totalState = formatTotalStatus();

  document.querySelectorAll("[data-progress-amount]").forEach((el) => {
    const idx = Number(el.dataset.progressAmount);
    const pct = num(state.progress[idx]?.percent);
    el.textContent = `${currency} ${money(Math.round(baseTotal * pct) / 100)}`;
  });
  document.querySelectorAll(".progress-total").forEach((el) => {
    el.textContent = totalState.text;
    el.classList.toggle("is-complete", totalState.cls === "is-complete");
    el.classList.toggle("is-warn", totalState.cls === "is-warn");
  });
  const pay = document.querySelector("#consult-payment-result");
  if (pay) pay.innerHTML = paymentSummaryHtml();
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

function syncStudioProgress(apply = true) {
  window.MorphsPaymentProgress = () => state.progress.map((item) => num(item.percent));
  window.MorphsPaymentItems = () => state.progress.map((item) => ({ percent: num(item.percent), description: item.description || "" }));
  window.MorphsConsultState = () => ({ ...state.consult, deliverables: [...state.consult.deliverables] });
  if (apply) {
    window.MorphsApplyPaymentPlan?.({ percents: state.progress.map((item) => num(item.percent)) });
  }
}

function paintProgress() {
  const plan = document.querySelector("#payment-plan");
  if (plan) {
    plan.hidden = state.confirmed === "consultancy";
    plan.toggleAttribute("hidden", state.confirmed === "consultancy");
    const existing = plan.querySelector("#print-progress");
    if (state.confirmed !== "consultancy" && printMethod() === "progress") {
      if (!existing) plan.insertAdjacentHTML("beforeend", progressMarkup("print-progress", "data-progress", "data-remove-progress", false));
      else existing.outerHTML = progressMarkup("print-progress", "data-progress", "data-remove-progress", false);
      wireRichToolbarFallback(plan);
    } else {
      existing?.remove();
    }
  }
  const consultPlan = document.querySelector("#consult-payment-plan");
  if (consultPlan && state.consult.paymentMethod === "progress") {
    const existing = consultPlan.querySelector("#fee-progress");
    if (!existing) consultPlan.insertAdjacentHTML("beforeend", progressMarkup("fee-progress", "data-fee-progress", "data-remove-fee-progress", true));
    wireRichToolbarFallback(consultPlan);
  }
  window.MorphsPaymentProgress = () => state.progress.map((item) => num(item.percent));
  window.MorphsPaymentItems = () => state.progress.map((item) => ({ percent: num(item.percent), description: item.description || "" }));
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
    "consult-filament-cost": "filamentCost",
    "consult-machine-cost": "machineCost",
    "consult-packaging": "packaging",
    "consult-other": "other",
  };
  for (const [id, key] of Object.entries(map)) {
    const input = document.getElementById(id);
    if (input) state.consult[key] = input.value;
  }
  document.querySelectorAll("[data-deliverable]").forEach((el) => {
    state.consult.deliverables[Number(el.dataset.deliverable)] = readRichEditor(el);
  });
  document.querySelectorAll("[data-fee-progress-desc]").forEach((el) => {
    const idx = Number(el.dataset.feeProgressDesc);
    if (state.progress[idx]) state.progress[idx].description = readRichEditor(el);
  });
  document.querySelectorAll("[data-progress-desc]").forEach((el) => {
    const idx = Number(el.dataset.progressDesc);
    if (state.progress[idx]) state.progress[idx].description = readRichEditor(el);
  });
  const method = document.querySelector("#consult-payment-method");
  if (method) state.consult.paymentMethod = ["deposit", "progress"].includes(method.value) ? method.value : "full";
  const depositInput = document.querySelector("#consult-deposit-percent");
  if (depositInput) {
    depositInput.disabled = state.consult.paymentMethod !== "deposit";
    depositInput.closest("label")?.toggleAttribute("hidden", state.consult.paymentMethod !== "deposit");
  }
  updateProgressDerivedUi();
  const total = document.querySelector("#consult-cost-total");
  if (total) total.textContent = consultTotal();
  paintConsultEstimate();
  window.MorphsPaymentProgress = () => state.progress.map((item) => num(item.percent));
  window.MorphsPaymentItems = () => state.progress.map((item) => ({ percent: num(item.percent), description: item.description || "" }));
  window.MorphsConsultState = () => ({ ...state.consult, deliverables: [...state.consult.deliverables] });
}

function enrichSaveText(rawText) {
  try {
    readConsultInputs();
    const data = JSON.parse(rawText);
    const percents = state.progress.map((item) => num(item.percent));
    data.projectNature = state.confirmed;
    data.consultancy = state.consult;
    data.progressPayment = {
      on: state.confirmed === "consultancy" ? state.consult.paymentMethod === "progress" : printMethod() === "progress",
      percents,
      items: state.progress.map((item) => ({ percent: num(item.percent), description: item.description || "" })),
    };
    data.progressPercents = percents;
    return JSON.stringify(data, null, 2);
  } catch {
    return rawText;
  }
}

function wrapLibrary() {
  window.MorphsEnrichSaveText = enrichSaveText;
  window.MorphsMarkNatureClean = () => { state.extraDirty = false; };
  const library = window.MorphsLibrary;
  if (!library || library.__natureWrapped) return;
  const save = library.save.bind(library);
  const open = library.open.bind(library);
  library.save = async (input) => {
    input = { ...input, text: enrichSaveText(input.text) };
    const result = await save(input);
    if (result?.ok) state.extraDirty = false;
    return result;
  };
  library.open = async () => open();
  library.__natureWrapped = true;
}

function hydrate(text, navigate = false) {
  try {
    const cleanText = String(text ?? "").replace(/^\uFEFF/, "");
    const data = JSON.parse(cleanText);
    if (!data || typeof data !== "object" || Array.isArray(data)) return;
    if (data.projectNature === "print" || data.projectNature === "consultancy") {
      state.confirmed = data.projectNature;
      state.pending = data.projectNature;
      document.documentElement.dataset.projectNature = state.confirmed;
      applyNatureUi();
    } else if (data.consultancy && typeof data.consultancy === "object") {
      state.confirmed = "consultancy";
      state.pending = "consultancy";
      document.documentElement.dataset.projectNature = "consultancy";
      applyNatureUi();
    } else if (Array.isArray(data.plates)) {
      state.confirmed = "print";
      state.pending = "print";
      document.documentElement.dataset.projectNature = "print";
      applyNatureUi();
    }
    if (data.consultancy && typeof data.consultancy === "object") {
      const legacy = data.consultancy;
      const migratedMachineCost = legacy.machineCost != null && legacy.machineCost !== ""
        ? legacy.machineCost
        : (legacy.machineHours || legacy.machineRate
          ? (num(legacy.machineHours) * num(legacy.machineRate)).toFixed(2)
          : "");
      state.consult = {
        ...state.consult,
        ...legacy,
        machineCost: migratedMachineCost,
      };
      if (!Array.isArray(state.consult.deliverables) || !state.consult.deliverables.length) {
        state.consult.deliverables = [""];
      }
      if (!["full", "deposit", "progress"].includes(state.consult.paymentMethod)) state.consult.paymentMethod = "full";
      if (state.consult.depositPercent == null || state.consult.depositPercent === "") state.consult.depositPercent = "50";
    }
    state.progress = normalizeProgressList(data.progressPayment?.items, data.progressPayment?.percents || data.progressPercents);
    if (data.progressPayment?.on === true || data.paymentMethod === "progress") {
      if (state.confirmed === "consultancy" || data.projectNature === "consultancy") state.consult.paymentMethod = "progress";
    }
    state.extraDirty = false;
    renderConsult();
    paintProgress();
    paintNav();
    applyNatureUi();
    updateProgressDerivedUi();
    paintConsultEstimate();
    if (navigate && state.confirmed) {
      const target = state.confirmed === "consultancy" ? "scope" : "plates";
      go(target);
      renderPreviewPage();
    }
  } catch (err) {
    console.error("[Morphs Hydrate]", err);
  }
}

function bind() {
  document.addEventListener("focusin", (event) => {
    const editor = event.target.closest?.(".rich-input");
    if (editor) {
      lastActiveRichEditor = editor;
      syncRichToolbarStates(editor);
    }
  });

  document.addEventListener("selectionchange", () => {
    const active = document.activeElement?.closest?.(".rich-input");
    if (active) {
      lastActiveRichEditor = active;
      syncRichToolbarStates(active);
    }
  });

  document.addEventListener("mousedown", (event) => {
    const btn = event.target.closest?.("[data-rich-cmd]");
    if (btn) {
      // Keep focus and text selection inside the active rich-text editor.
      event.preventDefault();
    }
  }, true);

  document.addEventListener("keydown", (event) => {
    const editor = event.target.closest?.(".rich-input");
    if (!editor) return;
    handleRichEditorKeydown(event, editor, () => {
      markDirty();
      readConsultInputs();
      syncStudioProgress();
      syncRichToolbarStates(editor);
    });
  }, true);

  document.addEventListener("paste", (event) => {
    const editor = event.target.closest?.(".rich-input");
    if (!editor) return;
    handleRichEditorPaste(event, editor, () => {
      markDirty();
      readConsultInputs();
      syncStudioProgress();
      syncRichToolbarStates(editor);
    });
  });

  document.addEventListener("click", (event) => {
    const richBtn = event.target.closest?.("[data-rich-cmd]");
    if (richBtn) {
      event.preventDefault();
      const cmd = richBtn.dataset.richCmd;
      const scopeRoot = richBtn.closest("#scope, #fees, #print-progress");
      const targetEditor = (lastActiveRichEditor && scopeRoot?.contains(lastActiveRichEditor))
        ? lastActiveRichEditor
        : scopeRoot?.querySelector(".rich-input");
      if (!targetEditor) return;
      lastActiveRichEditor = targetEditor;
      applyRichCommand(cmd, targetEditor, () => {
        markDirty();
        readConsultInputs();
        syncStudioProgress();
        syncRichToolbarStates(targetEditor);
      });
      return;
    }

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
      const next = document.querySelector(`[data-deliverable="${state.consult.deliverables.length - 1}"]`);
      next?.focus();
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
      state.progress.push(makeProgressItem("", ""));
      markDirty();
      paintProgress();
      renderConsult();
      const isConsult = state.confirmed === "consultancy";
      const lastInput = document.querySelector(
        `[${isConsult ? "data-fee-progress" : "data-progress"}="${state.progress.length - 1}"]`,
      );
      lastInput?.focus();
      return;
    }
    const removeFeeProgress = event.target.closest("[data-remove-fee-progress]");
    if (removeFeeProgress) {
      state.progress.splice(Number(removeFeeProgress.dataset.removeFeeProgress), 1);
      if (!state.progress.length) state.progress.push(makeProgressItem("", ""));
      markDirty();
      paintProgress();
      renderConsult();
      syncStudioProgress();
      return;
    }
    const removeProgress = event.target.closest("[data-remove-progress]");
    if (removeProgress) {
      state.progress.splice(Number(removeProgress.dataset.removeProgress), 1);
      if (!state.progress.length) state.progress.push(makeProgressItem("", ""));
      markDirty();
      paintProgress();
      renderConsult();
      syncStudioProgress();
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
        if (tab.dataset.tab === "fees") {
          // Refresh quick-insert deliverable dropdowns when opening Fees.
          readConsultInputs();
          renderConsult();
        }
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
      const idx = Number(event.target.dataset.progress);
      if (state.progress[idx]) state.progress[idx].percent = event.target.value;
      markDirty();
      updateProgressDerivedUi();
      syncStudioProgress();
      return;
    }
    if (event.target.dataset.feeProgress != null) {
      const idx = Number(event.target.dataset.feeProgress);
      if (state.progress[idx]) state.progress[idx].percent = event.target.value;
      markDirty();
      updateProgressDerivedUi();
      syncStudioProgress();
      return;
    }
    if (event.target.dataset.progressDesc != null || event.target.dataset.feeProgressDesc != null) {
      const idx = Number(event.target.dataset.feeProgressDesc ?? event.target.dataset.progressDesc);
      if (state.progress[idx]) state.progress[idx].description = readRichEditor(event.target);
      markDirty();
      updateProgressDerivedUi();
      syncStudioProgress();
      return;
    }
    if (event.target.closest("#scope, #fees, #cost")) {
      readConsultInputs();
      markDirty();
    }
  });

  document.addEventListener("keyup", (event) => {
    const editor = event.target.closest?.(".rich-input");
    if (editor) syncRichToolbarStates(editor);
  });

  document.addEventListener("change", (event) => {
    if (event.target.dataset.insertDeliverable != null) {
      const rowIdx = Number(event.target.dataset.insertDeliverable);
      const delIdx = Number(event.target.value);
      if (event.target.value !== "" && Number.isInteger(delIdx) && state.consult.deliverables[delIdx] != null) {
        const refText = `${delIdx + 1}. ${state.consult.deliverables[delIdx]}`;
        const existing = state.progress[rowIdx]?.description || "";
        const nextDesc = existing ? `${existing}\n${refText}` : refText;
        state.progress[rowIdx].description = nextDesc;
        const editor = document.querySelector(`[data-fee-progress-desc="${rowIdx}"]`);
        if (editor) editor.innerHTML = richTextToHtml(nextDesc);
        event.target.value = "";
        markDirty();
        updateProgressDerivedUi();
        syncStudioProgress();
      }
      return;
    }
    if (event.target.id === "consult-payment-method") {
      readConsultInputs();
      markDirty();
      renderConsult();
    }
    if (event.target.id === "payment-method") {
      paintProgress();
    }
    if (event.target.dataset?.key === "currency") {
      updateProgressDerivedUi();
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
    new MutationObserver(() => {
      paintConsultEstimate();
      if (state.confirmed === "print") updateProgressDerivedUi();
    }).observe(estimate, { childList: true, subtree: true, characterData: true });
  }
}

function bindProjectDrop() {
  const box = document.querySelector(".project-actions");
  if (!box || box.__dropBound) return;
  box.__dropBound = true;
  const hasFiles = (event) => Array.from(event.dataTransfer?.types || []).includes("Files");
  box.addEventListener("dragover", (event) => {
    if (!hasFiles(event)) return;
    event.preventDefault();
    event.dataTransfer.dropEffect = "copy";
    box.classList.add("is-drop");
  });
  box.addEventListener("dragleave", (event) => {
    if (!box.contains(event.relatedTarget)) box.classList.remove("is-drop");
  });
  box.addEventListener("drop", async (event) => {
    box.classList.remove("is-drop");
    if (!hasFiles(event)) return;
    event.preventDefault();
    const file = Array.from(event.dataTransfer.files || []).find((f) => /\.json$/i.test(f.name) || f.type === "application/json")
      || event.dataTransfer.files?.[0];
    if (file) await window.MorphsOpenFile?.(file);
  });
}

function boot() {
  window.MorphsNatureDirty = () => state.extraDirty;
  document.addEventListener("morphs-project-opened", (event) => {
    const text = event.detail?.text;
    if (typeof text === "string") hydrate(text, true);
  });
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
  bindProjectDrop();
  watchStudio();
  installDocumentGraphic();
  installConsultancyPdf();
  installStudioPreview();
  startWebsiteOpening();
  syncStudioProgress(false);
}

if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
else boot();

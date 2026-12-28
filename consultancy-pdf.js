import { applyDocumentGraphic } from "./document-graphic.js?v=payment-plan-5";
import { richTextToHtml, richTextToLines, hasRichText } from "./rich-text.js?v=consult-rich-5";

const PAGE = [595.28, 841.89];
const MARGIN = 46;
const ITALIC_SLANT = 0.21255656; // tan(12°) for clean oblique italic rendering

let modalIsInternal = false;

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
function money(value, currency) {
  const n = Number(value);
  const amount = Number.isFinite(n) ? n : 0;
  return `${currency} ${amount.toFixed(2)}`;
}
function fmtAmount(value) {
  const n = Number(value);
  return Number.isFinite(n) ? n.toFixed(2) : "0.00";
}
function fmtPct(value) {
  const n = Number(value);
  if (!Number.isFinite(n)) return "0%";
  const rounded = Math.round(n * 10) / 10;
  return `${String(rounded).replace(/\.0$/, "")}%`;
}
function num(value) {
  const n = Number(value);
  return Number.isFinite(n) ? n : 0;
}
function consultState() {
  return window.MorphsConsultState?.() || {};
}
function progressItems() {
  if (typeof window.MorphsPaymentItems === "function") {
    return window.MorphsPaymentItems();
  }
  return (window.MorphsPaymentProgress?.() || []).map((n) => ({ percent: Number(n), description: "" }));
}
function safeFilePart(value, fallback = "project") {
  const clean = String(value || "").replace(/[^a-zA-Z0-9_-]+/g, "_").replace(/^_+|_+$/g, "");
  return clean || fallback;
}
function pdfFilename(doc, internal) {
  const prefix = internal ? "INTERNAL-" : doc.draft ? "DRAFT-" : "";
  const docType = safeFilePart(doc.type, "Quotation");
  const numPart = safeFilePart(doc.number, "consultancy");
  const revPart = `Rev${safeFilePart(doc.revision, "0")}`;
  const langTag = lang() === "zh" ? "TC" : "EN";
  return `${prefix}Morphs-${docType}-${numPart}-${revPart}-${langTag}.pdf`;
}

function setOutputStatus(message, kind = "") {
  const mainStatus = document.querySelector("#status");
  if (mainStatus) mainStatus.textContent = message;
  const host = document.querySelector(".estimate-details-inner");
  if (!host) return;
  let inline = document.querySelector("#output-status");
  if (!inline) {
    inline = document.createElement("p");
    inline.id = "output-status";
    inline.className = "output-status";
    inline.setAttribute("role", "status");
    inline.setAttribute("aria-live", "polite");
    const privateNote = host.querySelector(".private-note");
    if (privateNote) privateNote.before(inline);
    else host.append(inline);
  }
  inline.textContent = message;
  inline.dataset.kind = kind;
  inline.hidden = !message;
}

function paymentPlanData(total, currency) {
  const state = consultState();
  const method = state.paymentMethod || "full";
  if (method === "deposit") {
    const percent = Math.min(100, Math.max(0, num(state.depositPercent)));
    const deposit = Math.round(total * percent) / 100;
    const balance = Math.round((total - deposit) * 100) / 100;
    return {
      method,
      heading: t("D/P + B/P — Deposit + Balance", "D/P + B/P — 訂金及尾款"),
      totalPct: 100,
      totalAmount: total,
      rows: [
        {
          stage: t("Deposit", "訂金"),
          description: t("Upon quotation confirmation", "確認報價後支付"),
          percent,
          amount: deposit,
        },
        {
          stage: t("Balance", "尾款"),
          description: t("Upon completion of all deliverables", "全部交付項目完成後支付"),
          percent: Math.round((100 - percent) * 10) / 10,
          amount: balance,
        },
      ],
    };
  }
  if (method === "progress") {
    const items = progressItems();
    const rows = items.map((item, index) => {
      const percent = num(item.percent);
      const amount = Math.round(total * percent) / 100;
      return {
        stage: t(`Progress ${index + 1}`, `進度 ${index + 1}`),
        description: item.description || "",
        percent,
        amount,
      };
    });
    const totalPct = Math.round(rows.reduce((sum, r) => sum + r.percent, 0) * 10) / 10;
    const totalAmount = Math.round(rows.reduce((sum, r) => sum + r.amount, 0) * 100) / 100;
    return {
      method,
      heading: t("P/P — Progress Payment", "P/P — 進度付款"),
      totalPct,
      totalAmount,
      rows,
    };
  }
  return {
    method: "full",
    heading: t("F/P — Full Payment", "F/P — 全額付款"),
    totalPct: 100,
    totalAmount: total,
    rows: [
      {
        stage: t("Full payment", "全額付款"),
        description: t("Single payment for the full consultancy scope", "整個顧問服務範圍一次付清"),
        percent: 100,
        amount: total,
      },
    ],
  };
}

function paymentHtml(plan, currency) {
  if (!plan.rows.length) return `<p class="doc-project">${escapeHtml(plan.heading)}</p>`;
  const bodyRows = plan.rows.map((row) => (
    `<tr>
      <td class="doc-stage-col"><strong>${escapeHtml(row.stage)}</strong></td>
      <td class="doc-milestone-col">${hasRichText(row.description) ? `<div class="doc-rich-text">${richTextToHtml(row.description)}</div>` : "—"}</td>
      <td class="doc-pct-col"><strong>${escapeHtml(fmtPct(row.percent))}</strong></td>
      <td class="doc-sched-amt-col">${escapeHtml(fmtAmount(row.amount))}</td>
    </tr>`
  )).join("");
  return `<div class="doc-payment-plan">
    <p class="doc-payment-heading"><strong>${escapeHtml(plan.heading)}</strong></p>
    <table class="doc-schedule-table">
      <colgroup><col class="sched-stage"><col class="sched-desc"><col class="sched-pct"><col class="sched-amt"></colgroup>
      <thead>
        <tr>
          <th>${t("Stage", "階段")}</th>
          <th>${t("Milestone / Deliverable Completed", "付款條件／完成交付項目")}</th>
          <th>${t("Share", "比例")}</th>
          <th>${t("Amount", "金額")} (${escapeHtml(currency)})</th>
        </tr>
      </thead>
      <tbody>${bodyRows}</tbody>
      <tfoot>
        <tr class="doc-schedule-total">
          <td colspan="2"><strong>${t("Total schedule", "付款合計")}</strong></td>
          <td class="doc-pct-col"><strong>${escapeHtml(fmtPct(plan.totalPct))}</strong></td>
          <td class="doc-sched-amt-col"><strong>${escapeHtml(fmtAmount(plan.totalAmount))}</strong></td>
        </tr>
      </tfoot>
    </table>
  </div>`;
}

function costLines() {
  const c = consultState();
  const labour = num(c.labourHours) * num(c.labourRate);
  const filament = num(c.filamentCost);
  const machine = c.machineCost != null && c.machineCost !== ""
    ? num(c.machineCost)
    : num(c.machineHours) * num(c.machineRate);
  const packaging = num(c.packaging);
  const other = num(c.other);
  const total = labour + filament + machine + packaging + other;
  return {
    labour,
    filament,
    machine,
    packaging,
    other,
    total,
    rows: [
      [t("Labour", "人工"), labour],
      [t("Filament cost", "線材成本"), filament],
      [t("Machine cost", "機器成本"), machine],
      [t("Packaging cost", "包裝成本"), packaging],
      [t("Other cost", "其他成本"), other],
    ],
  };
}
function approvalInfo(fee, currency) {
  const required = currency !== "HKD" || Math.round(fee * 100) > 200000 ? 2 : 1;
  const records = [...document.querySelectorAll("#approval-box [data-approver]")]
    .filter((button) => button.getAttribute("aria-pressed") === "true")
    .map((button) => ({
      approver: button.dataset.approver,
      recordedAt: filled(button.querySelector("small")?.textContent),
    }));
  return {
    required,
    count: records.length,
    complete: records.length >= required,
    records,
  };
}
function snapshot() {
  const state = consultState();
  const fee = num(state.fee);
  const costs = costLines();
  const currency = field("currency") || document.querySelector("#currency-label")?.textContent?.trim() || "HKD";
  const type = field("type") || "Quotation";
  const approval = approvalInfo(fee, currency);
  return {
    type,
    number: field("number") || "—",
    project: field("project"),
    date: field("date"),
    due: field("due"),
    revision: field("documentRevision") || "0",
    currency,
    notes: field("notes"),
    business: field("business") || "Morphs Design Group",
    businessEmail: field("businessEmail"),
    businessPhone: field("businessPhone"),
    businessAddress: field("businessAddress"),
    client: field("client") || "—",
    company: field("company"),
    email: field("email"),
    phone: field("phone"),
    address: field("address"),
    category: state.category || "—",
    revisionLimit: state.revisionLimit || "—",
    deliverables: (state.deliverables || []).filter((item) => hasRichText(item)),
    fee,
    paymentPlan: paymentPlanData(fee, currency),
    costs,
    profit: fee - costs.total,
    approval,
    draft: type === "Quotation" && !approval.complete,
    showApproval: type === "Quotation" || approval.complete,
  };
}
function party(lines) {
  return lines.map(filled).filter(Boolean).join("\n");
}
function approvalCopy(doc) {
  const title = doc.type === "Quotation" ? t("Internal approval", "內部審批") : t("Quotation approval", "報價審批");
  const status = doc.approval.complete
    ? `${t("Approved", "已審批")} · ${doc.approval.count}/${doc.approval.required}`
    : `${t("Approval incomplete.", "審批未完成。")} ${doc.approval.count}/${doc.approval.required}`;
  const records = doc.approval.records.map((item) => `${item.approver}${item.recordedAt ? ` · ${item.recordedAt}` : ""}`).join("   ·   ");
  return { title, status, records };
}
function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[ch]);
}

export function consultancyDocumentHtml(internal = false) {
  const doc = snapshot();
  const from = party([doc.business, doc.businessAddress, doc.businessEmail, doc.businessPhone]);
  const bill = party([doc.client, doc.company, doc.address, doc.email, doc.phone]);
  // Whole-service scope: NO per-item Amount column in the Deliverables table.
  const deliverableRows = (doc.deliverables.length ? doc.deliverables : [""]).map((item, index) => {
    const content = hasRichText(item)
      ? `<div class="doc-deliverable-cell"><span class="doc-deliverable-num">${index + 1}.</span><div class="doc-rich-text">${richTextToHtml(item)}</div></div>`
      : "—";
    return `<tr><td>${content}</td><td class="doc-item-col">${index + 1}</td></tr>`;
  }).join("");
  return `<div class="doc-brand"><img src="morphs-logo-black.png" alt="Morphs Design Group"><div class="doc-badge doc-header-meta"><strong>${escapeHtml(doc.type)} ${escapeHtml(doc.number)}</strong><p>${t("Document revision", "文件修訂編號")}: ${escapeHtml(doc.revision)}</p><p>${t("Issued", "發出日期")}: ${escapeHtml(doc.date)}</p><p>${t("Valid until", "有效期至")}: ${escapeHtml(doc.due)}</p><p>${t("Currency", "貨幣")}: ${escapeHtml(doc.currency)}</p>${internal ? `<small>${t("Confidential", "機密")}</small>` : ""}</div></div>
  <h2 class="doc-title">${internal ? t("Internal profit reference", "內部利潤參考") : escapeHtml(t(doc.type, doc.type === "Invoice" ? "發票" : "報價單"))}</h2>
  ${!internal && doc.draft ? `<div class="doc-draft">${t("DRAFT — APPROVAL INCOMPLETE", "DRAFT — APPROVAL INCOMPLETE · 草稿 — 審批未完成")}</div>` : ""}
  <div class="doc-parties"><div><h3>${t("From", "由")}</h3><p>${escapeHtml(from)}</p></div><div><h3>${t("Bill to", "致")}</h3><p>${escapeHtml(bill)}</p></div></div>
  ${doc.project ? `<h3 class="doc-section">${t("Project", "項目")}</h3><p class="doc-project">${escapeHtml(doc.project)}</p>` : ""}
  <h3 class="doc-section">${t("Consultancy Services", "顧問服務")}</h3>
  <p class="doc-project">${t("Service category", "服務類別")}: ${escapeHtml(doc.category)} · ${t("Revision limit", "修改次數上限")}: ${escapeHtml(doc.revisionLimit)} · ${t("Total fee covers all items below.", "下列費用涵蓋全部服務項目。")}</p>
  ${internal ? `<div class="doc-kpis"><div><span>${t("Estimated cost", "估算成本")}</span><strong>${doc.costs.total.toFixed(2)}</strong></div><div><span>${t("Estimated profit", "估算利潤")} · ${escapeHtml(doc.currency)}</span><strong>${doc.profit.toFixed(2)}</strong></div></div>` : ""}
  <table class="doc-deliverables-table"><colgroup><col class="doc-deliv-main-col"><col class="doc-deliv-item-col"></colgroup><thead><tr><th>${t("Deliverable", "交付項目")}</th><th class="doc-item-col">${t("Item", "項次")}</th></tr></thead><tbody>${deliverableRows}</tbody></table>
  ${internal ? `<div class="doc-internal-total"><span>${t("Consultancy fee (whole service)", "顧問費用（整體服務）")} ${escapeHtml(doc.currency)}</span><strong>${doc.fee.toFixed(2)}</strong></div><section class="doc-report"><h3 class="doc-section">${t("Internal cost estimation", "內部成本估算")}</h3><div class="internal-costs">${doc.costs.rows.map(([label, value]) => `<div><span>${escapeHtml(label)}</span><strong>${value.toFixed(2)}</strong></div>`).join("")}<div class="highlight"><span>${t("Estimated cost", "估算成本")}</span><strong>${doc.costs.total.toFixed(2)}</strong></div><div class="highlight"><span>${t("Estimated profit", "估算利潤")}</span><strong>${doc.profit.toFixed(2)}</strong></div></div></section>` : `<div class="doc-summary"><div class="doc-notes"><h3>${t("Payment terms", "付款條款")}</h3><p>${escapeHtml(doc.notes || "—")}</p></div><div class="doc-totals"><h3>${t("Total", "總額")} · ${escapeHtml(doc.currency)}</h3><div><span>${t("Consultancy fee (whole service)", "顧問費用（整體服務）")}</span><strong>${doc.fee.toFixed(2)}</strong></div><div class="doc-grand">${doc.currency} ${doc.fee.toFixed(2)}</div></div></div>`}
  <h3 class="doc-section">${t("Payment schedule", "付款安排及進度")}</h3>${paymentHtml(doc.paymentPlan, doc.currency)}
  ${!internal && doc.showApproval ? `<section class="doc-approval"><h3>${escapeHtml(approvalCopy(doc).title)}</h3><p>${escapeHtml(approvalCopy(doc).status)}</p>${approvalCopy(doc).records ? `<p>${escapeHtml(approvalCopy(doc).records)}</p>` : ""}<small>${t("Manual internal approval record. These are not authenticated digital signatures.", "內部人手審批紀錄，並非經認證的電子簽署。")}</small></section>` : ""}
  <div class="doc-footer">Morphs Design Group</div>`;
}

async function loadBytes(path) {
  const response = await fetch(new URL(path, location.href));
  if (!response.ok) throw new Error(`${path} unavailable (HTTP ${response.status})`);
  return new Uint8Array(await response.arrayBuffer());
}
async function loadHan() {
  const parts = await Promise.all(Array.from({ length: 20 }, (_, index) => loadBytes(`fonts/han-parts/han-${String(index).padStart(2, "0")}.bin`)));
  const bytes = new Uint8Array(parts.reduce((sum, part) => sum + part.length, 0));
  let offset = 0;
  for (const part of parts) {
    bytes.set(part, offset);
    offset += part.length;
  }
  return bytes;
}
function wrap(text, fontFor, size, width, isBold = false) {
  const lines = [];
  for (const paragraph of String(text || "").split("\n")) {
    let line = "";
    const font = fontFor(paragraph, isBold);
    for (const word of paragraph.split(/(\s+)/)) {
      const next = line + word;
      if (line && fontFor(next, isBold).widthOfTextAtSize(next, size) > width) {
        lines.push(line.trimEnd());
        line = word.trimStart();
      } else line = next;
    }
    if (font.widthOfTextAtSize(line, size) > width && line.length > 1) {
      let chunk = "";
      for (const ch of line) {
        const next = chunk + ch;
        if (chunk && fontFor(next, isBold).widthOfTextAtSize(next, size) > width) {
          lines.push(chunk);
          chunk = ch;
        } else {
          chunk = next;
        }
      }
      lines.push(chunk);
    } else {
      lines.push(line);
    }
  }
  return lines.length ? lines : [""];
}

/**
 * Wraps styled rich-text runs into PDF visual lines while preserving Bold,
 * Italic, Underline, line breaks, and leading space indentation ("-" + Tab).
 */
function wrapStyledLines(rawRichText, fontFor, size, maxWidth, prefixText = "") {
  const parsedLines = richTextToLines(rawRichText);
  const visualLines = [];
  const spacePerUnit = 3.2; // pt per leading space (4 spaces = ~12.8pt crisp sub-bullet indent)

  parsedLines.forEach((pLine, lineIdx) => {
    const baseIndent = Math.min(80, pLine.indentSpaces * spacePerUnit);
    const pieces = [];
    if (lineIdx === 0 && prefixText) {
      pieces.push({ text: prefixText, bold: true, italic: false, underline: false });
    }
    for (const run of pLine.runs) {
      const chunks = run.text.match(/(\s+|\S+)/g) || [];
      for (const chunk of chunks) {
        pieces.push({ ...run, text: chunk });
      }
    }
    if (!pieces.length) {
      visualLines.push({ indent: baseIndent, runs: [] });
      return;
    }
    let current = [];
    let currentWidth = 0;
    const avail = Math.max(40, maxWidth - baseIndent);
    for (const piece of pieces) {
      const font = fontFor(piece.text, piece.bold);
      const pw = font.widthOfTextAtSize(piece.text, size);
      if (current.length && currentWidth + pw > avail) {
        while (current.length && /^\s+$/.test(current[current.length - 1].text)) current.pop();
        visualLines.push({ indent: baseIndent, runs: current });
        current = [];
        currentWidth = 0;
        if (/^\s+$/.test(piece.text)) continue;
      }
      if (pw > avail && piece.text.length > 1) {
        for (const ch of piece.text) {
          const cf = fontFor(ch, piece.bold);
          const cw = cf.widthOfTextAtSize(ch, size);
          if (current.length && currentWidth + cw > avail) {
            visualLines.push({ indent: baseIndent, runs: current });
            current = [];
            currentWidth = 0;
          }
          current.push({ ...piece, text: ch });
          currentWidth += cw;
        }
      } else {
        current.push(piece);
        currentWidth += pw;
      }
    }
    visualLines.push({ indent: baseIndent, runs: current });
  });

  return visualLines.length ? visualLines : [{ indent: 0, runs: [] }];
}

function drawStyledLine(page, vLine, x, y, size, color, fontFor, isHanFont, ops) {
  let cursorX = x + (vLine.indent || 0);
  for (const run of vLine.runs) {
    if (!run.text) continue;
    const font = fontFor(run.text, run.bold);
    const width = font.widthOfTextAtSize(run.text, size);
    const han = isHanFont(font);
    if (run.italic) {
      page.pushOperators(
        ops.pushGraphicsState(),
        ops.concatTransformationMatrix(1, 0, ITALIC_SLANT, 1, cursorX, y),
      );
      page.drawText(run.text, { x: 0, y: 0, size, font, color });
      if (run.bold && han) {
        page.drawText(run.text, { x: 0.35, y: 0, size, font, color });
      }
      page.pushOperators(ops.popGraphicsState());
    } else {
      page.drawText(run.text, { x: cursorX, y, size, font, color });
      if (run.bold && han) {
        page.drawText(run.text, { x: cursorX + 0.35, y, size, font, color });
      }
    }
    if (run.underline && width > 0) {
      const uy = y - size * 0.14;
      page.drawLine({
        start: { x: cursorX, y: uy },
        end: { x: cursorX + width, y: uy },
        thickness: Math.max(0.5, size * 0.065),
        color,
      });
    }
    cursorX += width;
  }
}

async function buildPdf(internal) {
  const [{ PDFDocument, rgb, pushGraphicsState, popGraphicsState, concatTransformationMatrix }, fontkit] = await Promise.all([
    import("./chunks/es-AN4MGD5T.js"),
    import("./chunks/fontkit.es-AYS5QEIA.js"),
  ]);
  const ops = { pushGraphicsState, popGraphicsState, concatTransformationMatrix };
  const doc = snapshot();
  const pdf = await PDFDocument.create();
  pdf.registerFontkit(fontkit.default || fontkit);
  const latin = await pdf.embedFont(await loadBytes("fonts/Inter-Regular.ttf"), { subset: false });
  const bold = await pdf.embedFont(await loadBytes("fonts/Inter-Bold.ttf"), { subset: false });
  const needsHan = lang() === "zh" || /[^\u0000-\u024f\u2000-\u206f]/.test(JSON.stringify(doc));
  const han = needsHan ? await pdf.embedFont(await loadHan(), { subset: false }) : latin;
  const logo = await pdf.embedPng(await loadBytes("morphs-logo-black.png"));
  const orange = rgb(236 / 255, 88 / 255, 0);
  const blue = rgb(23 / 255, 29 / 255, 26 / 255);
  const body = rgb(0.22, 0.25, 0.26);
  const muted = rgb(0.4, 0.43, 0.46);
  const paper = rgb(241 / 255, 241 / 255, 241 / 255);
  const panel = rgb(232 / 255, 232 / 255, 232 / 255);
  const fontFor = (text, isBold) => (/[^\u0000-\u024f]/.test(text) ? han : isBold ? bold : latin);
  const isHanFont = (font) => font === han && han !== latin;
  const pages = [];
  let page;
  let y;
  const width = PAGE[0] - MARGIN * 2;
  const addPage = () => {
    page = pdf.addPage(PAGE);
    pages.push(page);
    page.drawImage(logo, { x: MARGIN, y: PAGE[1] - 103, width: 178, height: 178 * logo.height / logo.width });
    const badge = { x: 330, y: PAGE[1] - 118, width: PAGE[0] - MARGIN - 330, height: 78 };
    page.drawRectangle({ ...badge, color: blue });
    page.drawRectangle({ x: badge.x, y: badge.y - 4, width: badge.width, height: 4, color: orange });
    const meta = [
      `${doc.type} ${doc.number}`,
      `${t("Document revision", "文件修訂編號")}: ${doc.revision}`,
      `${t("Issued", "發出日期")}: ${doc.date}`,
      `${t("Currency", "貨幣")}: ${doc.currency}`,
      internal ? t("Confidential", "機密") : "",
    ].filter(Boolean);
    meta.forEach((line, index) => {
      page.drawText(line, { x: badge.x + 12, y: badge.y + badge.height - 18 - index * 12, size: index === 0 ? 9 : 8, font: fontFor(line, index === 0), color: rgb(1, 1, 1) });
    });
    page.drawLine({ start: { x: MARGIN, y: PAGE[1] - 132 }, end: { x: PAGE[0] - MARGIN, y: PAGE[1] - 132 }, thickness: 1, color: blue });
    y = PAGE[1] - 158;
  };
  const ensure = (need) => {
    if (y - need < 64) addPage();
  };
  const write = (text, options = {}) => {
    const size = options.size || 10;
    const lines = String(text || "").split("\n").flatMap((paragraph) => wrap(paragraph, fontFor, size, options.width || width, options.bold));
    for (const line of lines) {
      ensure(size * 1.35);
      if (line) page.drawText(line, { x: options.x || MARGIN, y, size, font: fontFor(line, options.bold), color: options.color || body });
      y -= size * 1.35;
    }
  };
  const band = (label) => {
    ensure(36);
    page.drawRectangle({ x: MARGIN, y: y - 20, width, height: 26, color: paper });
    page.drawText(label, { x: MARGIN + 10, y: y - 11, size: 11, font: fontFor(label, true), color: blue });
    y -= 34;
  };
  addPage();
  write(internal ? t("Internal profit reference", "內部利潤參考") : t(doc.type, doc.type === "Invoice" ? "發票" : "報價單"), { size: 22, bold: true, color: blue });
  if (!internal && doc.draft) write(t("DRAFT — APPROVAL INCOMPLETE", "DRAFT — APPROVAL INCOMPLETE · 草稿 — 審批未完成"), { bold: true, color: orange });
  y -= 8;
  const fromLines = wrap(party([doc.business, doc.businessAddress, doc.businessEmail, doc.businessPhone]), fontFor, 9, 218).slice(0, 6);
  const billLines = wrap(party([doc.client, doc.company, doc.address, doc.email, doc.phone]), fontFor, 9, 218).slice(0, 6);
  const partyHeight = Math.max(fromLines.length, billLines.length) * 13 + 36;
  page.drawRectangle({ x: MARGIN, y: y - partyHeight + 8, width: 239, height: partyHeight, color: paper });
  page.drawRectangle({ x: 310, y: y - partyHeight + 8, width: 239, height: partyHeight, color: paper });
  page.drawText(t("From", "由"), { x: MARGIN + 10, y: y - 8, size: 10, font: fontFor(t("From", "由"), true), color: blue });
  page.drawText(t("Bill to", "致"), { x: 320, y: y - 8, size: 10, font: fontFor(t("Bill to", "致"), true), color: blue });
  fromLines.forEach((line, index) => {
    page.drawText(line, { x: MARGIN + 10, y: y - 28 - index * 13, size: 9, font: fontFor(line, false), color: body });
  });
  billLines.forEach((line, index) => {
    page.drawText(line, { x: 320, y: y - 28 - index * 13, size: 9, font: fontFor(line, false), color: body });
  });
  y -= partyHeight + 16;
  if (doc.project) {
    band(t("Project", "項目"));
    write(doc.project);
  }
  band(t("Consultancy Services", "顧問服務"));
  write(`${t("Service category", "服務類別")}: ${doc.category}`);
  write(`${t("Revision limit", "修改次數上限")}: ${doc.revisionLimit}`);
  write(t("Total consultancy fee covers all service items listed below.", "顧問費用總額涵蓋以下全部服務項目。"), { size: 8.5, color: muted });
  y -= 4;

  if (internal) {
    ensure(96);
    const half = (width - 14) / 2;
    page.drawRectangle({ x: MARGIN, y: y - 72, width: half, height: 84, color: panel });
    page.drawRectangle({ x: MARGIN + half + 14, y: y - 72, width: half, height: 84, color: blue });
    page.drawText(t("Estimated cost", "估算成本"), { x: MARGIN + 12, y: y - 8, size: 9, font: fontFor(t("Estimated cost", "估算成本"), false), color: blue });
    page.drawText(doc.costs.total.toFixed(2), { x: MARGIN + 12, y: y - 44, size: 22, font: bold, color: orange });
    page.drawText(`${t("Estimated profit", "估算利潤")} · ${doc.currency}`, { x: MARGIN + half + 26, y: y - 8, size: 9, font: fontFor(t("Estimated profit", "估算利潤"), false), color: rgb(1, 1, 1) });
    page.drawText(doc.profit.toFixed(2), { x: MARGIN + half + 26, y: y - 44, size: 22, font: bold, color: orange });
    y -= 96;
  }

  // Deliverables Table: 2 columns ONLY (Deliverable | Item). NO per-item Amount column.
  const delivItemColX = PAGE[0] - MARGIN - 42;
  const drawDeliverablesHeader = () => {
    ensure(36);
    page.drawRectangle({ x: MARGIN, y: y - 22, width, height: 30, color: blue });
    page.drawText(t("Deliverable", "交付項目"), { x: MARGIN + 8, y: y - 12, size: 9, font: fontFor(t("Deliverable", "交付項目"), false), color: rgb(1, 1, 1) });
    page.drawText(t("Item", "項次"), { x: delivItemColX, y: y - 12, size: 9, font: fontFor(t("Item", "項次"), false), color: rgb(1, 1, 1) });
    y -= 40;
  };
  drawDeliverablesHeader();
  const lineH = 13;
  const rowList = doc.deliverables.length ? doc.deliverables : [""];
  rowList.forEach((item, index) => {
    const vLines = hasRichText(item)
      ? wrapStyledLines(item, fontFor, 9, width - 64, `${index + 1}. `)
      : [{ indent: 0, runs: [{ text: "—", bold: false, italic: false, underline: false }] }];
    const rowHeight = Math.max(22, vLines.length * lineH + 10);
    if (y - rowHeight < 64) {
      addPage();
      drawDeliverablesHeader();
    }
    if (index % 2 === 0) {
      page.drawRectangle({ x: MARGIN, y: y - rowHeight + 13, width, height: rowHeight, color: paper });
    }
    vLines.forEach((vLine, lIdx) => {
      drawStyledLine(page, vLine, MARGIN + 8, y - lIdx * lineH, 9, body, fontFor, isHanFont, ops);
    });
    const itemLabel = String(index + 1);
    page.drawText(itemLabel, { x: delivItemColX + 6, y, size: 9, font: latin, color: muted });
    y -= rowHeight;
  });
  y -= 10;

  if (internal) {
    ensure(28);
    page.drawRectangle({ x: MARGIN, y: y - 18, width, height: 26, color: blue });
    const feeLabel = `${t("Total consultancy fee (whole service)", "顧問費用總額（整體服務）")} (${doc.currency})`;
    page.drawText(feeLabel, { x: MARGIN + 10, y: y - 9, size: 10, font: fontFor(feeLabel, true), color: rgb(1, 1, 1) });
    const feeVal = doc.fee.toFixed(2);
    const feeW = bold.widthOfTextAtSize(feeVal, 11);
    page.drawText(feeVal, { x: PAGE[0] - MARGIN - 10 - feeW, y: y - 9, size: 11, font: bold, color: orange });
    y -= 34;

    band(t("Internal cost estimation", "內部成本估算"));
    for (const [label, value] of doc.costs.rows) write(`${label}: ${value.toFixed(2)}`);
    write(`${t("Estimated cost", "估算成本")}: ${doc.costs.total.toFixed(2)}`, { bold: true, color: blue });
    write(`${t("Estimated profit", "估算利潤")}: ${doc.profit.toFixed(2)}`, { bold: true, color: orange });
  } else {
    // Whole-service total bar cleanly placed below the Deliverables table.
    ensure(34);
    page.drawRectangle({ x: MARGIN, y: y - 22, width, height: 30, color: blue });
    const totalLabel = `${t("Total consultancy fee (whole service)", "顧問費用總額（整體服務）")} · ${doc.currency}`;
    page.drawText(totalLabel, { x: MARGIN + 10, y: y - 12, size: 10, font: fontFor(totalLabel, true), color: rgb(1, 1, 1) });
    const totalVal = `${doc.currency} ${doc.fee.toFixed(2)}`;
    const totalW = bold.widthOfTextAtSize(totalVal, 12);
    page.drawText(totalVal, { x: PAGE[0] - MARGIN - 10 - totalW, y: y - 12, size: 12, font: bold, color: orange });
    y -= 42;

    band(t("Payment terms", "付款條款"));
    write(doc.notes || "—", { color: muted, size: 9 });
    y -= 6;
  }

  // Dedicated Payment Schedule section (displays progress payment % separately from deliverables table!)
  band(t("Payment schedule", "付款安排及進度"));
  write(doc.paymentPlan.heading, { size: 9.5, bold: true, color: blue });
  y -= 4;

  const colStage = MARGIN; // w=82
  const colDesc = MARGIN + 84; // w=282
  const colPct = PAGE[0] - MARGIN - 134; // w=54
  const colAmt = PAGE[0] - MARGIN - 76; // w=76
  const drawScheduleHeader = () => {
    ensure(30);
    page.drawRectangle({ x: MARGIN, y: y - 18, width, height: 24, color: blue });
    page.drawText(t("Stage", "階段"), { x: colStage + 6, y: y - 10, size: 8.5, font: fontFor(t("Stage", "階段"), false), color: rgb(1, 1, 1) });
    page.drawText(t("Milestone / Deliverable", "付款條件／交付項目"), { x: colDesc + 4, y: y - 10, size: 8.5, font: fontFor(t("Milestone / Deliverable", "付款條件／交付項目"), false), color: rgb(1, 1, 1) });
    page.drawText(t("Share", "比例"), { x: colPct + 6, y: y - 10, size: 8.5, font: fontFor(t("Share", "比例"), false), color: rgb(1, 1, 1) });
    page.drawText(t("Amount", "金額"), { x: colAmt + 6, y: y - 10, size: 8.5, font: fontFor(t("Amount", "金額"), false), color: rgb(1, 1, 1) });
    y -= 34;
  };
  drawScheduleHeader();

  doc.paymentPlan.rows.forEach((row, idx) => {
    const descLines = hasRichText(row.description)
      ? wrapStyledLines(row.description, fontFor, 8.5, 272)
      : [{ indent: 0, runs: [{ text: "—", bold: false, italic: false, underline: false }] }];
    const rowHeight = Math.max(22, descLines.length * 12 + 10);
    if (y - rowHeight < 64) {
      addPage();
      drawScheduleHeader();
    }
    if (idx % 2 === 0) {
      page.drawRectangle({ x: MARGIN, y: y - rowHeight + 13, width, height: rowHeight, color: paper });
    }
    page.drawText(row.stage, { x: colStage + 6, y, size: 8.5, font: fontFor(row.stage, true), color: blue });
    descLines.forEach((vLine, lIdx) => {
      drawStyledLine(page, vLine, colDesc + 4, y - lIdx * 12, 8.5, body, fontFor, isHanFont, ops);
    });
    const pctStr = fmtPct(row.percent);
    page.drawText(pctStr, { x: colPct + 6, y, size: 8.5, font: bold, color: orange });
    const amtStr = fmtAmount(row.amount);
    const amtW = latin.widthOfTextAtSize(amtStr, 8.5);
    page.drawText(amtStr, { x: PAGE[0] - MARGIN - 6 - amtW, y, size: 8.5, font: latin, color: body });
    y -= rowHeight;
  });

  // Schedule Total row
  ensure(24);
  page.drawRectangle({ x: MARGIN, y: y - 14, width, height: 22, color: panel });
  const schedLabel = t("Total schedule", "付款合計");
  page.drawText(schedLabel, { x: colStage + 6, y: y - 7, size: 8.5, font: fontFor(schedLabel, true), color: blue });
  page.drawText(fmtPct(doc.paymentPlan.totalPct), { x: colPct + 6, y: y - 7, size: 8.5, font: bold, color: blue });
  const schedAmtStr = `${doc.currency} ${fmtAmount(doc.paymentPlan.totalAmount)}`;
  const schedAmtW = bold.widthOfTextAtSize(schedAmtStr, 8.5);
  page.drawText(schedAmtStr, { x: PAGE[0] - MARGIN - 6 - schedAmtW, y: y - 7, size: 8.5, font: bold, color: orange });
  y -= 28;

  if (!internal && doc.showApproval) {
    const approval = approvalCopy(doc);
    band(approval.title);
    write(approval.status, { bold: true, color: blue });
    if (approval.records) write(approval.records);
  }
  pages.forEach((item, index) => {
    item.drawRectangle({ x: 0, y: 0, width: PAGE[0], height: 42, color: blue });
    item.drawRectangle({ x: MARGIN, y: 42, width: 36, height: 3, color: orange });
    item.drawText("Morphs Design Group", { x: MARGIN, y: 19, size: 9, font: bold, color: rgb(1, 1, 1) });
    item.drawText(`${index + 1} / ${pages.length}`, { x: PAGE[0] - MARGIN - 28, y: 19, size: 8, font: latin, color: rgb(0.92, 0.92, 0.92) });
  });
  pdf.setTitle(`${!internal && doc.draft ? "DRAFT · " : ""}${internal ? "INTERNAL · " : ""}${doc.type} ${doc.number}`);
  pdf.setAuthor("Morphs Design Group");
  return pdf.save();
}

function download(bytes, name) {
  const blob = new Blob([bytes], { type: "application/pdf" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.rel = "noopener";
  link.style.display = "none";
  document.body.append(link);
  link.click();
  // Defer cleanup so Chrome/Edge/Safari/Firefox finish launching the download stream.
  setTimeout(() => {
    link.remove();
    URL.revokeObjectURL(url);
  }, 10000);
}

function readyForDocument() {
  const required = [
    ["business", t("Enter your business name and client name before generating a document.", "製作文件前，請填寫公司名稱及客戶名稱。")],
    ["client", t("Enter your business name and client name before generating a document.", "製作文件前，請填寫公司名稱及客戶名稱。")],
    ["number", t("Complete the document number, issue date and due / valid-until date.", "請填寫文件編號、發出日期及到期／有效日期。")],
    ["date", t("Complete the document number, issue date and due / valid-until date.", "請填寫文件編號、發出日期及到期／有效日期。")],
    ["due", t("Complete the document number, issue date and due / valid-until date.", "請填寫文件編號、發出日期及到期／有效日期。")],
  ];
  for (const [key, msg] of required) {
    if (!field(key)) {
      setOutputStatus(msg, "error");
      document.querySelector('[data-tab="client"]')?.click();
      requestAnimationFrame(() => {
        const el = document.querySelector(`[data-key="${key}"]`);
        el?.focus();
        el?.scrollIntoView({ block: "center" });
      });
      return false;
    }
  }
  return true;
}

function allowDraftExport(internal) {
  const doc = snapshot();
  if (internal || !doc.draft) return true;
  const proceed = confirm(t(
    "Approval incomplete. Export a DRAFT quotation marked “DRAFT — APPROVAL INCOMPLETE”?\n\nChoose Cancel to record approvals first.",
    "審批未完成。是否匯出標示「DRAFT — APPROVAL INCOMPLETE」的草稿報價單？\n\n選擇取消以先記錄審批。",
  ));
  if (proceed) return true;
  setOutputStatus(t("Approval incomplete.", "審批未完成。"), "error");
  document.querySelector('[data-tab="preview"]')?.click();
  document.querySelector("#approval-box")?.scrollIntoView({ block: "center" });
  return false;
}

function showPreview(internal) {
  if (!readyForDocument()) return;
  const dialog = document.querySelector("#dialog");
  const root = document.querySelector("#document");
  if (!dialog || !root) return;
  modalIsInternal = !!internal;
  root.innerHTML = consultancyDocumentHtml(modalIsInternal);
  applyDocumentGraphic(root);
  const label = document.querySelector('#dialog [data-i18n="previewLabel"]');
  if (label) label.textContent = modalIsInternal ? t("Confidential", "機密") : t("Client document", "客戶文件");
  setOutputStatus("", "");
  dialog.showModal();
  dialog.scrollTop = 0;
  root.scrollTop = 0;
}

async function savePdf(internal) {
  if (!readyForDocument() || !allowDraftExport(internal)) return;
  const buttons = ["#pdf", "#internal-pdf", "#modal-pdf"].map((sel) => document.querySelector(sel)).filter(Boolean);
  buttons.forEach((btn) => { btn.disabled = true; });
  setOutputStatus(t("Preparing PDF…", "正在準備 PDF…"), "busy");
  try {
    const bytes = await buildPdf(internal);
    const doc = snapshot();
    const filename = pdfFilename(doc, internal);
    download(bytes, filename);
    const msg = doc.draft && !internal
      ? `${t("Draft exported:", "已匯出草稿：")} ${filename}`
      : `${t("PDF saved:", "已儲存 PDF：")} ${filename}`;
    setOutputStatus(msg, "ok");
  } catch (error) {
    console.error("Consultancy PDF generation failed:", error);
    setOutputStatus(`${t("PDF failed.", "PDF 失敗。")} ${error?.message || ""}`.trim(), "error");
  } finally {
    buttons.forEach((btn) => { btn.disabled = false; });
  }
}

export function installConsultancyPdf() {
  const intercept = (selector, handler) => {
    document.addEventListener("click", (event) => {
      if (document.documentElement.dataset.projectNature !== "consultancy") return;
      if (!event.target.closest(selector)) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      handler();
    }, true);
  };
  intercept("#preview", () => showPreview(false));
  intercept("#internal-preview", () => showPreview(true));
  intercept("#pdf", () => savePdf(false));
  intercept("#internal-pdf", () => savePdf(true));
  intercept("#modal-pdf", () => savePdf(modalIsInternal));
  intercept("#appendix-pdf", () => {
    setOutputStatus(t("Appendix A is only for Print Upon Demand plates.", "附錄 A 只適用於按需求列印工作板。"), "warn");
  });
}

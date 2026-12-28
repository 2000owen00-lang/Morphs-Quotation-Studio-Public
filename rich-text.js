/**
 * Lightweight, XSS-safe rich-text utilities for Morphs Quotation Studio.
 * Supports Bold (<strong>), Italic (<em>), Underline (<u>), multi-line Enter,
 * and standard "-" + Tab indented sub-bullets in editors, previews, and PDFs.
 */

const ALLOWED_TAGS = new Set(["STRONG", "EM", "U"]);
const INDENT = "    "; // 4 spaces for sub-bullet indentation

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, (ch) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  })[ch]);
}

function nodeToCanonical(node, style = { bold: false, italic: false, underline: false }, state = { out: "" }) {
  if (node.nodeType === Node.TEXT_NODE) {
    const raw = (node.nodeValue || "").replace(/\u00a0/g, " ");
    if (!raw) return;
    let out = escapeHtml(raw);
    if (style.underline) out = `<u>${out}</u>`;
    if (style.italic) out = `<em>${out}</em>`;
    if (style.bold) out = `<strong>${out}</strong>`;
    state.out += out;
    return;
  }
  if (node.nodeType !== Node.ELEMENT_NODE) return;
  const tag = node.tagName.toUpperCase();
  if (tag === "BR") {
    if (!node.hasAttribute?.("data-caret-sentinel")) {
      state.out += "\n";
    }
    return;
  }
  if (tag === "SCRIPT" || tag === "STYLE") return;

  const nextStyle = { ...style };
  if (tag === "B" || tag === "STRONG") nextStyle.bold = true;
  if (tag === "I" || tag === "EM") nextStyle.italic = true;
  if (tag === "U") nextStyle.underline = true;

  const inlineStyle = node.getAttribute?.("style") || "";
  if (/font-weight\s*:\s*(bold|[6-9]00)/i.test(inlineStyle)) nextStyle.bold = true;
  if (/font-style\s*:\s*italic/i.test(inlineStyle)) nextStyle.italic = true;
  if (/text-decoration[^;]*underline/i.test(inlineStyle)) nextStyle.underline = true;

  const isBlock = tag === "DIV" || tag === "P" || tag === "LI";
  if (isBlock && state.out.length > 0 && !state.out.endsWith("\n")) {
    state.out += "\n";
  }
  const beforeLen = state.out.length;
  for (let i = 0; i < node.childNodes.length; i += 1) {
    const child = node.childNodes[i];
    // Skip a redundant leading <br> inside a block that has real content after it
    // (e.g. <div><br>    - item</div> produced by some contenteditable implementations).
    if (
      isBlock &&
      i === 0 &&
      child.nodeType === Node.ELEMENT_NODE &&
      child.tagName.toUpperCase() === "BR" &&
      node.childNodes.length > 1
    ) {
      continue;
    }
    nodeToCanonical(child, nextStyle, state);
  }
  // If a block was strictly empty (no text and no <br>), leave it harmless.
  if (isBlock && state.out.length === beforeLen && state.out.length > 0 && !state.out.endsWith("\n")) {
    state.out += "\n";
  }
}

/**
 * Normalizes arbitrary HTML from a contenteditable element into canonical safe
 * text containing only <strong>, <em>, <u>, and \n line breaks.
 */
export function sanitizeRichText(html) {
  if (typeof html !== "string" || !html) return "";
  const template = document.createElement("template");
  template.innerHTML = html.replace(/\r\n?/g, "\n");
  const state = { out: "" };
  for (const child of template.content.childNodes) {
    nodeToCanonical(child, undefined, state);
  }
  let out = state.out;
  // Strip tags that contain nothing but empty whitespace when adjacent to same tag.
  out = out
    .replace(/<\/strong><strong>/g, "")
    .replace(/<\/em><em>/g, "")
    .replace(/<\/u><u>/g, "");
  // Remove any empty inline formatting pairs left around line breaks.
  out = out.replace(/<(strong|em|u)><\/\1>/g, "");
  // Trim trailing empty newlines (including trailing <br> from contenteditable).
  return out.replace(/\n+$/, "");
}

/**
 * Converts a canonical rich-text string to safe HTML for display or editor loading.
 */
export function richTextToHtml(value) {
  const safe = typeof value === "string" ? value : String(value ?? "");
  if (!safe) return "";
  // Always round-trip through template parsing + escaping so canonical entities
  // (&amp;, &quot;) stay single-escaped whether or not inline tags are present.
  return sanitizeRichText(safe).replace(/\n/g, "<br>");
}

/**
 * Converts a canonical rich-text string to plain text (strips inline tags).
 */
export function richTextToPlain(value) {
  const str = String(value ?? "");
  if (!str) return "";
  if (typeof document !== "undefined") {
    const template = document.createElement("template");
    template.innerHTML = str.replace(/<br\s*\/?>/gi, "\n");
    return (template.content.textContent || "").replace(/\u00a0/g, " ");
  }
  return str.replace(/<br\s*\/?>/gi, "\n").replace(/<[^>]+>/g, "");
}

/**
 * Returns true if the canonical rich-text value contains any non-whitespace text.
 */
export function hasRichText(value) {
  return richTextToPlain(value).trim().length > 0;
}

/**
 * Parses a canonical rich-text string into lines of styled runs for PDF rendering.
 * Each line: { indentSpaces: number, runs: [{ text, bold, italic, underline }] }
 */
export function richTextToLines(value) {
  const raw = String(value ?? "").replace(/\r\n?/g, "\n");
  const lines = [];
  let current = [];
  let bold = 0;
  let italic = 0;
  let underline = 0;

  const pushText = (text) => {
    if (!text) return;
    const parts = text.split("\n");
    parts.forEach((part, idx) => {
      if (part) {
        current.push({
          text: part,
          bold: bold > 0,
          italic: italic > 0,
          underline: underline > 0,
        });
      }
      if (idx < parts.length - 1) {
        lines.push(finalizeLine(current));
        current = [];
      }
    });
  };

  // Tokenize allowed tags and text safely.
  const tokenRe = /(<\/?(?:strong|b|em|i|u|br)\s*\/?>)/gi;
  let lastIndex = 0;
  let match;
  while ((match = tokenRe.exec(raw)) !== null) {
    if (match.index > lastIndex) {
      pushText(unescapeHtml(raw.slice(lastIndex, match.index)));
    }
    const tag = match[1].toLowerCase();
    if (tag.startsWith("<br")) {
      lines.push(finalizeLine(current));
      current = [];
    } else if (tag === "<strong>" || tag === "<b>") bold += 1;
    else if (tag === "</strong>" || tag === "</b>") bold = Math.max(0, bold - 1);
    else if (tag === "<em>" || tag === "<i>") italic += 1;
    else if (tag === "</em>" || tag === "</i>") italic = Math.max(0, italic - 1);
    else if (tag === "<u>") underline += 1;
    else if (tag === "</u>") underline = Math.max(0, underline - 1);
    lastIndex = tokenRe.lastIndex;
  }
  if (lastIndex < raw.length) {
    pushText(unescapeHtml(raw.slice(lastIndex)));
  }
  lines.push(finalizeLine(current));
  return lines;
}

function finalizeLine(runs) {
  let indentSpaces = 0;
  const cleaned = [];
  let countingIndent = true;
  for (const run of runs) {
    if (countingIndent) {
      const m = run.text.match(/^( +)/);
      if (m) {
        indentSpaces += m[1].length;
        const rest = run.text.slice(m[1].length);
        if (rest) {
          countingIndent = false;
          cleaned.push({ ...run, text: rest });
        }
        continue;
      }
      countingIndent = false;
    }
    cleaned.push(run);
  }
  return { indentSpaces, runs: cleaned };
}

function unescapeHtml(str) {
  return String(str || "")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&");
}

/**
 * Helper to insert plain text at current caret inside a contenteditable element.
 */
function insertTextAtSelection(text) {
  const sel = window.getSelection();
  if (!sel || !sel.rangeCount) return;
  const range = sel.getRangeAt(0);
  range.deleteContents();
  const node = document.createTextNode(text);
  range.insertNode(node);
  range.setStartAfter(node);
  range.setEndAfter(node);
  sel.removeAllRanges();
  sel.addRange(range);
}

/**
 * Walks the editor DOM strictly before the caret and converts <br> and block
 * boundaries into "\n" (unlike Range.toString(), which drops <br> in Chromium).
 */
function textBeforeCaret(editor, range) {
  let out = "";
  let stopped = false;

  const walk = (node, isRoot = false) => {
    if (stopped) return;
    const isStartContainer = node === range.startContainer;

    if (node.nodeType === Node.TEXT_NODE) {
      if (isStartContainer) {
        out += (node.nodeValue || "").slice(0, range.startOffset);
        stopped = true;
      } else {
        out += node.nodeValue || "";
      }
      return;
    }

    if (node.nodeType === Node.ELEMENT_NODE) {
      const tag = node.tagName.toUpperCase();
      if (tag === "BR") {
        if (isStartContainer) {
          stopped = true;
          return;
        }
        if (!node.hasAttribute("data-caret-sentinel")) {
          out += "\n";
        }
        return;
      }
      const isBlock = !isRoot && (tag === "DIV" || tag === "P" || tag === "LI");
      if (isBlock && out.length > 0 && !out.endsWith("\n")) {
        out += "\n";
      }
      const children = node.childNodes;
      for (let i = 0; i < children.length; i += 1) {
        if (isStartContainer && i === range.startOffset) {
          stopped = true;
          return;
        }
        walk(children[i], false);
        if (stopped) return;
      }
      if (isStartContainer && range.startOffset >= children.length) {
        stopped = true;
      }
    }
  };

  walk(editor, true);
  return out.replace(/\u00a0/g, " ");
}

/**
 * Finds the current line boundaries relative to the editor's plain text offset.
 */
function getCaretLineInfo(editor) {
  const sel = window.getSelection();
  if (!sel || !sel.rangeCount || !editor.contains(sel.anchorNode)) return null;
  const range = sel.getRangeAt(0);
  const textBefore = textBeforeCaret(editor, range);
  const lastNl = textBefore.lastIndexOf("\n");
  const lineStart = lastNl + 1;
  const currentLineBefore = textBefore.slice(lineStart);
  return { range, lineStart, currentLineBefore, textBefore };
}

/**
 * Moves caret to a character offset inside editor (counting \n as 1 char for <br>).
 */
function setCaretAtLineOffset(editor, lineBeforeStart, newBeforeText) {
  const targetOffset = lineBeforeStart + newBeforeText.length;
  const walker = document.createTreeWalker(
    editor,
    NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT,
    {
      acceptNode(node) {
        if (node.nodeType === Node.TEXT_NODE) return NodeFilter.FILTER_ACCEPT;
        if (node.nodeType === Node.ELEMENT_NODE && node.tagName === "BR" && !node.hasAttribute("data-caret-sentinel")) {
          return NodeFilter.FILTER_ACCEPT;
        }
        return NodeFilter.FILTER_SKIP;
      },
    },
  );
  let pos = 0;
  let node;
  let lastText = null;
  while ((node = walker.nextNode())) {
    if (node.nodeType === Node.TEXT_NODE) {
      const len = node.nodeValue.length;
      if (pos + len >= targetOffset) {
        const r = document.createRange();
        r.setStart(node, Math.max(0, targetOffset - pos));
        r.collapse(true);
        const sel = window.getSelection();
        sel.removeAllRanges();
        sel.addRange(r);
        return;
      }
      pos += len;
      lastText = node;
    } else if (node.tagName === "BR") {
      if (pos === targetOffset) {
        const r = document.createRange();
        r.setStartBefore(node);
        r.collapse(true);
        const sel = window.getSelection();
        sel.removeAllRanges();
        sel.addRange(r);
        return;
      }
      pos += 1;
    }
  }
  const r = document.createRange();
  if (lastText) {
    r.setStart(lastText, lastText.nodeValue.length);
  } else {
    r.selectNodeContents(editor);
  }
  r.collapse(false);
  const sel = window.getSelection();
  sel.removeAllRanges();
  sel.addRange(r);
}

/**
 * Replaces the prefix immediately before the caret on the current line.
 */
function replaceCurrentLinePrefix(editor, lineStart, oldPrefix, newPrefix) {
  const sel = window.getSelection();
  if (!sel || !sel.rangeCount) return;
  const targetStart = lineStart;
  const targetEnd = lineStart + oldPrefix.length;

  const walker = document.createTreeWalker(
    editor,
    NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT,
    {
      acceptNode(node) {
        if (node.nodeType === Node.TEXT_NODE) return NodeFilter.FILTER_ACCEPT;
        if (node.nodeType === Node.ELEMENT_NODE && node.tagName === "BR" && !node.hasAttribute("data-caret-sentinel")) {
          return NodeFilter.FILTER_ACCEPT;
        }
        return NodeFilter.FILTER_SKIP;
      },
    },
  );
  let pos = 0;
  let startNode = null;
  let startOffset = 0;
  let endNode = null;
  let endOffset = 0;
  let node;
  while ((node = walker.nextNode())) {
    if (node.nodeType === Node.TEXT_NODE) {
      const len = node.nodeValue.length;
      if (!startNode && pos + len >= targetStart) {
        startNode = node;
        startOffset = targetStart - pos;
      }
      if (!endNode && pos + len >= targetEnd) {
        endNode = node;
        endOffset = targetEnd - pos;
        break;
      }
      pos += len;
    } else if (node.tagName === "BR") {
      pos += 1;
    }
  }
  if (!startNode || !endNode) {
    insertTextAtSelection(INDENT);
    return;
  }
  const range = document.createRange();
  range.setStart(startNode, startOffset);
  range.setEnd(endNode, endOffset);
  range.deleteContents();
  const textNode = document.createTextNode(newPrefix);
  range.insertNode(textNode);
  const caret = document.createRange();
  caret.setStartAfter(textNode);
  caret.collapse(true);
  sel.removeAllRanges();
  sel.addRange(caret);
}

/**
 * Splits any enclosing inline formatting elements (<strong>, <em>, <u>, <b>, <i>)
 * right at the caret so pressing Enter begins the next line with clean plain text.
 */
function insertLineBreak(editor) {
  const sel = window.getSelection();
  if (!sel || !sel.rangeCount) return;
  const range = sel.getRangeAt(0);
  range.deleteContents();

  // Remove stale trailing sentinels so lines never double-space.
  editor.querySelectorAll("br[data-caret-sentinel]").forEach((el) => el.remove());

  const inlineRoot = (() => {
    let cur = range.startContainer.nodeType === Node.ELEMENT_NODE
      ? range.startContainer
      : range.startContainer.parentElement;
    let top = null;
    while (cur && cur !== editor) {
      if (/^(STRONG|B|EM|I|U|SPAN)$/.test(cur.tagName)) top = cur;
      cur = cur.parentElement;
    }
    return top;
  })();

  const br = document.createElement("br");
  if (inlineRoot && editor.contains(inlineRoot)) {
    const tailRange = range.cloneRange();
    tailRange.setEndAfter(inlineRoot);
    const trailing = tailRange.extractContents();
    inlineRoot.after(br);
    // Drop empty inline wrapper left after split.
    if (!inlineRoot.textContent && !inlineRoot.querySelector("br")) {
      inlineRoot.remove();
    }
    const hasTrailingContent = Boolean(trailing.textContent || trailing.querySelector("br"));
    if (hasTrailingContent) {
      br.after(trailing);
    }
  } else {
    range.insertNode(br);
  }

  // Only keep a single sentinel <br> when caret lands at the absolute end of the editor.
  const hasVisibleAfter = (() => {
    let next = br.nextSibling;
    while (next) {
      if (next.nodeType === Node.TEXT_NODE && next.nodeValue.length > 0) return true;
      if (next.nodeType === Node.ELEMENT_NODE && next.tagName === "BR") return true;
      if (next.nodeType === Node.ELEMENT_NODE && next.textContent.length > 0) return true;
      next = next.nextSibling;
    }
    return false;
  })();
  if (!hasVisibleAfter) {
    const sentinel = document.createElement("br");
    sentinel.setAttribute("data-caret-sentinel", "1");
    br.after(sentinel);
  }

  const after = document.createRange();
  after.setStartAfter(br);
  after.collapse(true);
  sel.removeAllRanges();
  sel.addRange(after);
}

/**
 * Handles keyboard shortcuts inside a deliverable or progress payment rich editor:
 * - Ctrl/Cmd + B / I / U: toggle Bold / Italic / Underline
 * - Enter: insert a second row (auto-continues indented "- " bullets; Enter on empty bullet exits bullet)
 * - Tab: formats "-" / "- " into indented sub-bullet ("    - ") or indents current line by 4 spaces
 * - Shift+Tab: removes one indent level (4 spaces) if present
 */
export function handleRichEditorKeydown(event, editor, onSync) {
  if (!editor) return;
  const mod = event.ctrlKey || event.metaKey;
  if (mod && !event.altKey) {
    const k = event.key.toLowerCase();
    if (k === "b" || k === "i" || k === "u") {
      event.preventDefault();
      applyRichCommand(k === "b" ? "bold" : k === "i" ? "italic" : "underline", editor, onSync);
      return;
    }
  }

  if (event.key === "Enter" && !event.isComposing) {
    event.preventDefault();
    const info = getCaretLineInfo(editor);
    const bulletMatch = info?.currentLineBefore.match(/^((?: {4})*)-\s*$/);
    if (bulletMatch && info.currentLineBefore.trim() === "-") {
      // Pressing Enter on an empty bullet exits bullet mode back to a blank line.
      replaceCurrentLinePrefix(editor, info.lineStart, info.currentLineBefore, "");
      insertLineBreak(editor);
      onSync?.();
      return;
    }
    const continueMatch = info?.currentLineBefore.match(/^( +)-\s+/);
    insertLineBreak(editor);
    if (continueMatch) {
      insertTextAtSelection(`${continueMatch[1]}- `);
    }
    onSync?.();
    return;
  }

  if (event.key === "Tab" && !event.isComposing) {
    const info = getCaretLineInfo(editor);
    if (!info) return;
    if (event.shiftKey) {
      const matchIndent = info.currentLineBefore.match(/^( {1,4})/);
      if (matchIndent) {
        event.preventDefault();
        replaceCurrentLinePrefix(editor, info.lineStart, matchIndent[1], "");
        onSync?.();
      }
      return;
    }
    // Typing "-" or "- " then pressing Tab creates/indents a standard sub-bullet ("    - ").
    const dashMatch = info.currentLineBefore.match(/^( *)(- ?)$/);
    if (dashMatch) {
      event.preventDefault();
      const nextIndent = `${dashMatch[1]}${INDENT}`;
      replaceCurrentLinePrefix(editor, info.lineStart, info.currentLineBefore, `${nextIndent}- `);
      onSync?.();
      return;
    }
    // If caret is on a line that already begins with spaces + "-", indent the whole bullet prefix.
    const lineBullet = info.currentLineBefore.match(/^( *-\s+)/);
    if (lineBullet) {
      event.preventDefault();
      const nextPrefix = `${INDENT}${lineBullet[1]}`;
      replaceCurrentLinePrefix(editor, info.lineStart, lineBullet[1], nextPrefix);
      setCaretAtLineOffset(editor, info.lineStart, info.currentLineBefore.replace(lineBullet[1], nextPrefix));
      onSync?.();
      return;
    }
    // Otherwise indent right at the caret with 4 spaces.
    event.preventDefault();
    insertTextAtSelection(INDENT);
    onSync?.();
  }
}

/**
 * Applies Bold / Italic / Underline or inserts an indented "- " sub-bullet
 * on the active rich-text editor while preserving selection and undo history.
 */
export function applyRichCommand(cmd, editor, onSync) {
  if (!editor) return;
  editor.focus();
  if (cmd === "subbullet") {
    const info = getCaretLineInfo(editor);
    if (info && info.currentLineBefore.trim() === "") {
      insertTextAtSelection(`${INDENT}- `);
    } else if (info && /^\s*-\s*$/.test(info.currentLineBefore)) {
      replaceCurrentLinePrefix(editor, info.lineStart, info.currentLineBefore, `${INDENT}- `);
    } else {
      insertLineBreak(editor);
      insertTextAtSelection(`${INDENT}- `);
    }
    onSync?.();
    return;
  }
  try {
    document.execCommand(cmd, false, null);
  } catch {
    /* ignore unsupported execCommand environments */
  }
  onSync?.();
}

/**
 * Renders the accessible formatting toolbar markup (Modern Web Guidance `toolbar` pattern).
 */
export function richToolbarMarkup(id, lang) {
  const zh = lang === "zh";
  const label = zh ? "文字格式" : "Text formatting";
  const styleGroup = zh ? "字體樣式" : "Style";
  const indentGroup = zh ? "清單縮排" : "List indent";
  const boldLabel = zh ? "粗體 (Ctrl+B)" : "Bold (Ctrl+B)";
  const italicLabel = zh ? "斜體 (Ctrl+I)" : "Italic (Ctrl+I)";
  const underlineLabel = zh ? "底線 (Ctrl+U)" : "Underline (Ctrl+U)";
  const indentLabel = zh ? "縮排子項目 (- + Tab)" : "Sub-bullet (- + Tab)";
  const hint = zh
    ? "按 Enter 換行 · 輸入 - 後按 Tab 縮排 · Ctrl+B / I / U"
    : "Enter for new line · Type - then Tab to indent · Ctrl+B / I / U";
  return `<div class="rich-toolbar-wrap">
    <div class="rich-toolbar" id="${id}" role="toolbar" focusgroup="toolbar wrap" aria-label="${label}">
      <div class="rich-group" role="group" aria-label="${styleGroup}">
        <button type="button" class="rich-btn" data-rich-cmd="bold" aria-pressed="false" aria-label="${boldLabel}" title="${boldLabel}"><strong>B</strong></button>
        <button type="button" class="rich-btn" data-rich-cmd="italic" aria-pressed="false" aria-label="${italicLabel}" title="${italicLabel}"><em>I</em></button>
        <button type="button" class="rich-btn" data-rich-cmd="underline" aria-pressed="false" aria-label="${underlineLabel}" title="${underlineLabel}"><u>U</u></button>
      </div>
      <span class="rich-sep" role="separator" aria-orientation="vertical"></span>
      <div class="rich-group" role="group" aria-label="${indentGroup}">
        <button type="button" class="rich-btn rich-btn-text" data-rich-cmd="subbullet" aria-label="${indentLabel}" title="${indentLabel}">↳ -</button>
      </div>
    </div>
    <p class="rich-hint">${hint}</p>
  </div>`;
}

/**
 * Syncs aria-pressed on toggle buttons in all visible .rich-toolbar elements.
 */
export function syncRichToolbarStates(activeEditor) {
  const states = { bold: false, italic: false, underline: false };
  if (activeEditor && document.activeElement === activeEditor) {
    try {
      states.bold = document.queryCommandState("bold");
      states.italic = document.queryCommandState("italic");
      states.underline = document.queryCommandState("underline");
    } catch {
      /* ignore */
    }
  }
  const scope = activeEditor?.closest("#scope, #fees, #print-progress");
  document.querySelectorAll(".rich-toolbar").forEach((bar) => {
    const isRelevant = !scope || scope.contains(bar);
    bar.querySelectorAll("[data-rich-cmd]").forEach((btn) => {
      const cmd = btn.dataset.richCmd;
      if (cmd in states) {
        btn.setAttribute("aria-pressed", String(isRelevant && states[cmd]));
      }
    });
  });
}

/**
 * Installs roving-tabindex fallback for browsers lacking native `focusgroup`.
 */
export function wireRichToolbarFallback(root = document) {
  if ("focusGroup" in HTMLElement.prototype) return;
  root.querySelectorAll(".rich-toolbar").forEach((bar) => {
    if (bar.dataset.rovingReady === "1") return;
    bar.dataset.rovingReady = "1";
    const items = [...bar.querySelectorAll("button")];
    if (!items.length) return;
    items.forEach((btn, idx) => {
      btn.tabIndex = idx === 0 ? 0 : -1;
    });
    bar.addEventListener("focusin", (event) => {
      if (items.includes(event.target)) {
        items.forEach((btn) => {
          btn.tabIndex = btn === event.target ? 0 : -1;
        });
      }
    });
    bar.addEventListener("keydown", (event) => {
      const idx = items.indexOf(document.activeElement);
      if (idx === -1) return;
      const rtl = getComputedStyle(bar).direction === "rtl";
      let next = -1;
      if (event.key === "ArrowRight") next = (idx + (rtl ? -1 : 1) + items.length) % items.length;
      else if (event.key === "ArrowLeft") next = (idx + (rtl ? 1 : -1) + items.length) % items.length;
      else if (event.key === "Home") next = 0;
      else if (event.key === "End") next = items.length - 1;
      if (next !== -1) {
        event.preventDefault();
        items[next].focus();
      }
    });
  });
}

/**
 * Reads canonical rich-text content from a contenteditable element.
 */
export function readRichEditor(editor) {
  if (!editor) return "";
  return sanitizeRichText(editor.innerHTML);
}

/**
 * Handles paste events inside rich-text editors by sanitizing HTML to only
 * <strong>, <em>, <u>, and \n (or plain text).
 */
export function handleRichEditorPaste(event, editor, onSync) {
  event.preventDefault();
  const html = event.clipboardData?.getData("text/html") || "";
  const text = event.clipboardData?.getData("text/plain") || "";
  const cleaned = html ? sanitizeRichText(html) : escapeHtml(text.replace(/\r\n?/g, "\n"));
  const markup = cleaned.replace(/\n/g, "<br>");
  try {
    document.execCommand("insertHTML", false, markup);
  } catch {
    insertTextAtSelection(text);
  }
  onSync?.();
}

export { ALLOWED_TAGS, INDENT };

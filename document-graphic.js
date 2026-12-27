export function confirmedNature() {
  return document.documentElement.dataset.projectNature === "consultancy" ? "consultancy" : "print";
}

export function blockRgb(nature = confirmedNature()) {
  return nature === "consultancy" ? [23 / 255, 29 / 255, 26 / 255] : [48 / 255, 61 / 255, 131 / 255];
}

export function applyDocumentGraphic(root = document.querySelector("#document")) {
  if (!root) return;
  const nature = confirmedNature();
  root.dataset.docNature = nature;
  root.style.removeProperty("--doc-glow");
  const [r, g, b] = blockRgb(nature).map((n) => Math.round(n * 255));
  root.style.setProperty("--blue", `rgb(${r} ${g} ${b})`);
}

export function installDocumentGraphic() {
  window.MorphsDocNature = confirmedNature;
  window.MorphsDocRgb = () => blockRgb();
  const paint = () => {
    applyDocumentGraphic();
    const dialog = document.querySelector("#dialog");
    if (dialog?.open) dialog.scrollTop = 0;
  };
  document.querySelector("#preview")?.addEventListener("click", () => requestAnimationFrame(paint));
  document.querySelector("#internal-preview")?.addEventListener("click", () => requestAnimationFrame(paint));
  const dialog = document.querySelector("#dialog");
  if (dialog) {
    new MutationObserver(() => {
      if (dialog.open) paint();
    }).observe(dialog, { attributes: true, attributeFilter: ["open"] });
  }
  const documentRoot = document.querySelector("#document");
  if (documentRoot) {
    new MutationObserver(() => {
      if (document.querySelector("#dialog")?.open) paint();
    }).observe(documentRoot, { childList: true });
  }
}

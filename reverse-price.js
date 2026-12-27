// Back-solve the existing selling formula. Do not replace it.
// Before expedite, discount and round-up, selling price = total cost / (1 − percent).
// The quotation total is that price after the formula's expedite, discount and
// whole-unit round-up. The percent must stay inside the field's 0–99.99 range.

const MARGIN_MIN = 0;
const MARGIN_MAX = 99.99;

const REASONS = {
  empty: "agreedPriceEmpty",
  invalid: "agreedPriceInvalid",
  "not-whole": "agreedPriceWhole",
  "below-cost": "agreedPriceBelowCost",
  "out-of-range": "agreedPriceRange",
  unreachable: "agreedPriceUnreachable",
};

export function agreedPriceMessageKey(reason) {
  return REASONS[reason] || REASONS.invalid;
}

export function formatMargin(margin) {
  if (!Number.isFinite(margin)) return "";
  return String(Number(margin.toFixed(10)));
}

export function grossMarginForAgreedPrice(state, agreedPrice, calculate) {
  const parsed = parseAgreedPrice(agreedPrice);
  if (!parsed.ok) return parsed;

  const at = margin => calculate({ ...state, grossMargin: clampMargin(margin) });
  let lowQuote;
  let highQuote;
  try {
    lowQuote = at(MARGIN_MIN);
    highQuote = at(MARGIN_MAX);
  } catch {
    return fail("invalid");
  }
  const cost = lowQuote?.cost;
  if (!Number.isFinite(cost) || !Number.isFinite(lowQuote.total) || !Number.isFinite(highQuote.total)) {
    return fail("invalid");
  }
  // A price at or below cost cannot produce a profit percentage in range.
  if (parsed.price <= cost) return fail("below-cost");
  const whole = Math.round(parsed.price);
  // The selling formula rounds the quotation up to a whole currency unit.
  if (Math.abs(parsed.price - whole) > 1e-6) return fail("not-whole");
  const price = whole;
  if (price < lowQuote.total || price > highQuote.total) return fail("out-of-range");

  let margin = MARGIN_MAX;
  if (highQuote.total > price) {
    let lo = MARGIN_MIN;
    let hi = MARGIN_MAX;
    for (let step = 0; step < 60; step += 1) {
      const mid = (lo + hi) / 2;
      if (at(mid).total <= price) lo = mid;
      else hi = mid;
    }
    margin = lo;
  }
  if (at(margin).total !== price) return fail("unreachable");

  margin = coarsen(margin, price, at);
  const quote = at(margin);
  if (quote.total !== price || margin < MARGIN_MIN || margin > MARGIN_MAX) return fail("unreachable");
  return { ok: true, grossMargin: margin, quote };
}

// Keeps the current percent when the agreed price cannot be solved.
export function marginAfterAgreedPrice(state, agreedPrice, calculate) {
  const solved = grossMarginForAgreedPrice(state, agreedPrice, calculate);
  if (!solved.ok) return { ...solved, grossMargin: state.grossMargin, applied: false };
  return { ...solved, applied: true };
}

function parseAgreedPrice(agreedPrice) {
  if (typeof agreedPrice === "string" && agreedPrice.trim() === "") return fail("empty");
  const price = typeof agreedPrice === "string" ? Number(agreedPrice.trim()) : Number(agreedPrice);
  if (!Number.isFinite(price) || price <= 0) return fail("invalid");
  return { ok: true, price };
}

function coarsen(margin, price, at) {
  for (let places = 2; places <= 10; places += 1) {
    const factor = 10 ** places;
    const candidates = [Math.round(margin * factor) / factor, Math.floor(margin * factor + 1e-8) / factor];
    for (const candidate of candidates) {
      const clamped = clampMargin(candidate);
      if (at(clamped).total === price) return Number(clamped.toFixed(places));
    }
  }
  const fixed = clampMargin(Number(margin.toFixed(10)));
  if (at(fixed).total === price) return fixed;
  return margin;
}

function clampMargin(margin) {
  return Math.min(MARGIN_MAX, Math.max(MARGIN_MIN, margin));
}

function fail(reason) {
  return { ok: false, reason };
}

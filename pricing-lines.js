export function roundMoney(value) {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

/**
 * Split a customer subtotal so each plate's price excludes labour.
 * Labour keeps the same markup as the rest of the quote: its line is
 * subtotal × labour cost ÷ total cost. Plate lines share what remains,
 * in the same production-and-reserve proportions as before. The last
 * plate absorbs rounding so plate lines plus labour still equal the subtotal.
 */
export function splitPlateSales({ subtotal, labourCost, totalCost, plates }) {
  const rows = Array.isArray(plates) ? plates : [];
  const count = rows.length;
  const labourSale = totalCost > 0 ? roundMoney(subtotal * labourCost / totalCost) : 0;
  const platePool = roundMoney(subtotal - labourSale);
  const base = rows.reduce((sum, plate) => sum + Number(plate.production || 0) + Number(plate.reserve || 0), 0);
  let used = 0;
  const sales = rows.map((plate, index) => {
    const share = base
      ? (Number(plate.production || 0) + Number(plate.reserve || 0)) / base
      : 1 / Math.max(count, 1);
    const sale = index === count - 1 ? roundMoney(platePool - used) : roundMoney(platePool * share);
    used += sale;
    return sale;
  });
  return { labourSale, platePool, sales };
}

export function customerChargeLines(rows, labourSale, labourLabel = "Labour") {
  const lines = rows.map((row) => ({
    kind: "plate",
    name: row.name,
    qty: row.repeats,
    amount: row.sale,
  }));
  if (labourSale) lines.push({ kind: "labour", name: labourLabel, qty: 1, amount: labourSale });
  return lines;
}

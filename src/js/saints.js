/**
 * Names by month ("1" to "12"), then by day.
 * @type {Record<string, Record<string, string>> | null}
 */
let saintsData = null;

export async function loadSaints() {
  if (saintsData) return saintsData;
  try {
    const res = await fetch('/data/saints.json');
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    saintsData = await res.json();
    return saintsData;
  } catch {
    saintsData = {};
    return saintsData;
  }
}

/**
 * @param {number} month
 * @param {number} day
 */
export function getSaintName(month, day) {
  if (!saintsData) return null;
  return saintsData[String(month + 1)]?.[String(day)] || null;
}

export function clearSaintsCache() {
  saintsData = null;
}

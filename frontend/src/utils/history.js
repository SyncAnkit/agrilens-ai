const STORAGE_KEY = "agrilens_scan_history_v1";

export function getScanHistory() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
  } catch {
    return [];
  }
}

export function saveScanToHistory(entry) {
  try {
    const existing = getScanHistory();
    const updated = [
      { ...entry, id: Date.now(), timestamp: new Date().toISOString() },
      ...existing,
    ].slice(0, 20);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  } catch {
    // Ignore storage quota errors
  }
}

export function clearScanHistory() {
  localStorage.removeItem(STORAGE_KEY);
}

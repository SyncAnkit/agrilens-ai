const API_BASE = import.meta.env.VITE_API_URL || "http://127.0.0.1:8000/api/v1";

/**
 * Streams plant disease diagnosis + weather-aware treatment plan (NDJSON).
 */
export async function streamPredictDisease({
  file,
  latitude,
  longitude,
  farmSize,
  language = "en",
  signal,
  onInit,
  onChunk,
}) {
  const formData = new FormData();
  formData.append("file", file);
  formData.append("latitude", String(latitude));
  formData.append("longitude", String(longitude));
  formData.append("farm_size", String(farmSize));
  formData.append("language", language);

  const res = await fetch(`${API_BASE}/predict`, {
    method: "POST",
    body: formData,
    signal,
  });

  if (!res.ok) {
    let detail = `Server error (${res.status})`;
    try {
      const errBody = await res.json();
      if (errBody.detail) detail = errBody.detail;
    } catch {
      // ignore
    }
    throw new Error(detail);
  }

  if (!res.body) throw new Error("Streaming response unavailable.");

  const reader = res.body.getReader();
  const decoder = new TextDecoder("utf-8");
  let buffer = "";

  const processLine = (line) => {
    const trimmed = line.trim();
    if (!trimmed) return;
    try {
      const payload = JSON.parse(trimmed);
      if (payload.type === "init" && payload.data) {
        onInit?.(payload.data);
      } else if (payload.type === "chunk" && typeof payload.text === "string") {
        onChunk?.(payload.text);
      }
    } catch (err) {
      console.error("NDJSON parse error:", trimmed, err);
    }
  };

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split("\n");
    buffer = lines.pop() || "";
    lines.forEach(processLine);
  }
  if (buffer.trim()) processLine(buffer);
}

import React, { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import Header from "../components/Header";
import BottomNav from "../components/BottomNav";

export default function ResultPage({ presetData, onNewScan }) {
  const location = useLocation();
  const navigate = useNavigate();
  const data = presetData || location.state;

  const [showHeatmap, setShowHeatmap] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);

  if (!data) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4 bg-surface">
        <p className="text-outline">No diagnosis data found.</p>
        <button
          onClick={() => navigate("/")}
          className="px-5 py-2.5 bg-primary text-white rounded-xl text-sm font-semibold"
        >
          Start New Scan
        </button>
      </div>
    );
  }

  const rawText = data.treatmentRaw || "";
  const lines = rawText
    .split(/(?:\r?\n)+/)
    .map((l) => l.trim().replace(/\*\*/g, ""))
    .filter(Boolean);

  const confidencePct = Math.round((data.confidence_score || 0) * 100);
  const isHealthy = (data.disease || "").toLowerCase().includes("healthy");

  const handleSpeak = () => {
    if (!("speechSynthesis" in window)) return alert("Voice playback not supported in this browser.");
    if (isSpeaking) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
      return;
    }
    const utterance = new SpeechSynthesisUtterance(
      `${data.crop} ${data.disease}. ${rawText}`
    );
    utterance.lang = data.language === "hi" ? "hi-IN" : "en-US";
    utterance.onend = () => setIsSpeaking(false);
    setIsSpeaking(true);
    window.speechSynthesis.speak(utterance);
  };

  return (
    <div className="bg-surface text-on-surface min-h-screen">
      <Header showBack title="Diagnosis Report" onBack={onNewScan} />

      <main className="max-w-md md:max-w-5xl mx-auto pt-20 pb-28 px-4 space-y-6 md:space-y-0 md:grid md:grid-cols-2 md:gap-8 md:items-start">
        {/* Left Column: Image + Heatmap Toggle + Top-3 */}
        <div className="flex flex-col gap-5 md:sticky md:top-20">
          {data.warning_message && (
            <div className="bg-error-container text-on-error-container p-4 rounded-xl text-sm flex items-start gap-2.5">
              <span className="material-symbols-outlined text-lg mt-0.5">warning</span>
              <span>{data.warning_message}</span>
            </div>
          )}

          <section className="bg-surface-container-lowest rounded-2xl border border-outline-variant/50 overflow-hidden shadow-sm">
            <div className="relative h-64 bg-black/5">
              <img
                src={showHeatmap && data.heatmap_base64 ? data.heatmap_base64 : data.preview}
                alt="Leaf diagnosis"
                className="w-full h-full object-cover"
              />
              {data.heatmap_base64 && (
                <button
                  onClick={() => setShowHeatmap((v) => !v)}
                  className="absolute bottom-3 right-3 bg-black/75 hover:bg-black text-white text-xs font-semibold px-3 py-1.5 rounded-full flex items-center gap-1.5 cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[16px]">gradient</span>
                  {showHeatmap ? "Show Original" : "AI Heatmap"}
                </button>
              )}
            </div>

            <div className="p-5 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="text-[11px] uppercase tracking-wider text-outline font-bold">
                    {data.crop}
                  </span>
                  <h2 className="font-headline text-2xl font-bold text-on-surface capitalize">
                    {data.disease}
                  </h2>
                </div>
                <span
                  className={`px-3 py-1 rounded-full text-xs font-bold ${
                    isHealthy
                      ? "bg-secondary-container text-on-secondary-container"
                      : "bg-tertiary-fixed text-on-tertiary-fixed"
                  }`}
                >
                  {confidencePct}% conf
                </span>
              </div>

              <div className="flex flex-wrap gap-2 text-[11px] text-outline">
                {data.latency_ms !== undefined && (
                  <span className="bg-surface-container px-2.5 py-1 rounded-full">
                    Inference: {data.latency_ms} ms
                  </span>
                )}
                {data.model_mode && (
                  <span className="bg-surface-container px-2.5 py-1 rounded-full">
                    Engine: {data.model_mode}
                  </span>
                )}
              </div>

              {/* Top-3 Predictions */}
              {data.top_3 && data.top_3.length > 0 && (
                <div className="pt-2 border-t border-outline-variant/30 space-y-1.5">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-outline">
                    Top-3 Predictions
                  </p>
                  {data.top_3.map((item, idx) => (
                    <div key={idx} className="flex items-center justify-between text-xs">
                      <span className="capitalize text-on-surface-variant">
                        {idx + 1}. {item.crop} — {item.disease}
                      </span>
                      <span className="font-semibold text-primary">
                        {Math.round(item.confidence * 100)}%
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>
        </div>

        {/* Right Column: Weather + Treatment Plan */}
        <div className="flex flex-col gap-5">
          {/* Weather Context Card */}
          <section className="bg-surface-container-lowest rounded-2xl border border-outline-variant/50 p-5 shadow-sm space-y-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-primary font-bold text-sm">
                <span className="material-symbols-outlined text-[20px]">partly_cloudy_day</span>
                48-Hour Weather Context
              </div>
              {data.weather_details?.fungal_risk && (
                <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-surface-container text-primary">
                  Fungal Risk: {data.weather_details.fungal_risk}
                </span>
              )}
            </div>
            <p className="text-sm text-on-surface-variant leading-relaxed">
              {data.weather_context}
            </p>
          </section>

          {/* Treatment Plan Card */}
          <section className="bg-surface-container-lowest rounded-2xl border border-outline-variant/50 p-5 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-headline text-xl font-bold text-primary">
                Organic Action Plan
              </h3>
              <button
                onClick={handleSpeak}
                className="flex items-center gap-1 text-xs font-semibold px-3 py-1.5 rounded-full bg-surface-container hover:bg-surface-container-high text-primary cursor-pointer"
              >
                <span className="material-symbols-outlined text-[16px]">
                  {isSpeaking ? "stop_circle" : "volume_up"}
                </span>
                {isSpeaking ? "Stop" : "Listen"}
              </button>
            </div>

            {lines.length === 0 ? (
              <p className="text-sm text-outline animate-pulse">
                Generating weather-aware treatment plan...
              </p>
            ) : (
              <div className="space-y-3 text-sm text-on-surface leading-relaxed">
                {lines.map((line, i) => (
                  <p key={i} className={i === 0 ? "font-semibold text-tertiary" : ""}>
                    {line}
                  </p>
                ))}
              </div>
            )}

            {data.rag_sources && data.rag_sources.length > 0 && (
              <div className="pt-3 border-t border-outline-variant/30 text-[11px] text-outline flex items-center gap-1.5">
                <span className="material-symbols-outlined text-[15px] text-primary">verified</span>
                Grounded in: {data.rag_sources.join(", ")}
              </div>
            )}
          </section>
        </div>
      </main>

      <BottomNav />
    </div>
  );
}

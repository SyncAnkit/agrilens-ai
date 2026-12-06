import React, { useState, useRef } from "react";
import { useNavigate } from "react-router-dom";
import Header from "../components/Header";
import BottomNav from "../components/BottomNav";
import { useLanguage } from "../context/LanguageContext";
import { compressImage } from "../utils/imageCompress";

export default function HomePage() {
  const navigate = useNavigate();
  const { lang } = useLanguage();
  const fileInputRef = useRef(null);
  const cameraInputRef = useRef(null);

  const [imagePreview, setImagePreview] = useState(null);
  const [imageFile, setImageFile] = useState(null);
  const [farmSize, setFarmSize] = useState("2.5");
  const [lat, setLat] = useState("28.6139");
  const [lon, setLon] = useState("77.2090");
  const [locLoading, setLocLoading] = useState(false);

  const handleFileSelected = async (file) => {
    if (!file) return;
    const compressed = await compressImage(file);
    setImageFile(compressed);
    const reader = new FileReader();
    reader.onload = (ev) => setImagePreview(ev.target.result);
    reader.readAsDataURL(compressed);
  };

  const detectLocation = () => {
    if (!navigator.geolocation) return alert("Geolocation is not supported by your browser.");
    setLocLoading(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLat(pos.coords.latitude.toFixed(4));
        setLon(pos.coords.longitude.toFixed(4));
        setLocLoading(false);
      },
      () => {
        setLocLoading(false);
        alert("Unable to fetch GPS location. You can enter coordinates manually.");
      }
    );
  };

  const submitAnalysis = () => {
    if (!imageFile) {
      alert(lang === "hi" ? "कृपया पहले पत्ती की फोटो अपलोड करें।" : "Please upload or capture a leaf photo first.");
      return;
    }
    navigate("/analyzing", {
      state: {
        file: imageFile,
        preview: imagePreview,
        farmSize,
        lat,
        lon,
        language: lang,
      },
    });
  };

  return (
    <div className="font-body text-on-surface bg-surface min-h-screen">
      <Header title="AgriLens AI" />

      <main className="pt-20 pb-28 px-4 max-w-md md:max-w-5xl mx-auto flex flex-col md:grid md:grid-cols-2 md:gap-10 md:items-start">
        {/* Left Column */}
        <div className="flex flex-col gap-5 md:sticky md:top-20">
          <div className="rounded-2xl bg-gradient-to-br from-primary to-primary-container text-white p-6 shadow-md">
            <span className="text-[11px] uppercase tracking-[0.16em] text-primary-fixed font-semibold">
              {lang === "hi" ? "एआई फसल रोग निदान" : "Explainable Plant Diagnostics"}
            </span>
            <h2 className="font-headline text-3xl md:text-4xl font-semibold mt-2 leading-tight">
              {lang === "hi"
                ? "पत्ती की फोटो से सेकंडों में रोग पहचानें"
                : "Diagnose leaf diseases with visual AI clarity"}
            </h2>
            <p className="text-sm text-primary-fixed/90 mt-3 leading-relaxed">
              {lang === "hi"
                ? "हीटमैप विश्लेषण, 48 घंटे के मौसम पूर्वानुमान और सत्यापित जैविक उपचार योजना के साथ।"
                : "Combines lesion saliency heatmaps, 48-hour weather risk, and verified organic treatment plans."}
            </p>
          </div>

          <div className="grid grid-cols-3 gap-3 text-center">
            {[
              { icon: "biotech", label: lang === "hi" ? "38 रोग वर्ग" : "38 Classes" },
              { icon: "gradient", label: lang === "hi" ? "हीटमैप AI" : "Heatmap AI" },
              { icon: "partly_cloudy_day", label: lang === "hi" ? "मौसम सलाह" : "Weather RAG" },
            ].map((item) => (
              <div
                key={item.icon}
                className="bg-surface-container-lowest border border-outline-variant/40 rounded-xl p-3 flex flex-col items-center gap-1"
              >
                <span className="material-symbols-outlined text-primary text-xl">{item.icon}</span>
                <span className="text-xs font-semibold text-on-surface-variant">{item.label}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Right Column: Upload + Farm Context */}
        <div className="mt-6 md:mt-0 bg-surface-container-lowest border border-outline-variant/50 rounded-2xl p-5 shadow-sm space-y-5">
          {/* Upload / Preview */}
          <div
            onClick={() => fileInputRef.current?.click()}
            className="border-2 border-dashed border-primary/35 hover:border-primary rounded-xl p-5 text-center cursor-pointer transition-colors bg-surface-container-low/60"
          >
            {imagePreview ? (
              <div className="relative">
                <img
                  src={imagePreview}
                  alt="Selected leaf"
                  className="w-full h-56 object-cover rounded-lg"
                />
                <span className="absolute bottom-2 right-2 bg-black/70 text-white text-xs px-2.5 py-1 rounded-full">
                  {lang === "hi" ? "बदलने के लिए क्लिक करें" : "Tap to change"}
                </span>
              </div>
            ) : (
              <div className="py-6 flex flex-col items-center gap-2">
                <span className="material-symbols-outlined text-4xl text-primary">add_a_photo</span>
                <p className="font-semibold text-sm text-on-surface">
                  {lang === "hi" ? "पत्ती की फोटो अपलोड करें" : "Upload a clear leaf photo"}
                </p>
                <p className="text-xs text-outline">JPG, PNG, or WEBP (auto-compressed)</p>
              </div>
            )}
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => handleFileSelected(e.target.files?.[0])}
            />
            <input
              ref={cameraInputRef}
              type="file"
              accept="image/*"
              capture="environment"
              className="hidden"
              onChange={(e) => handleFileSelected(e.target.files?.[0])}
            />
          </div>

          <button
            type="button"
            onClick={() => cameraInputRef.current?.click()}
            className="w-full py-2.5 rounded-xl border border-primary/30 text-primary font-semibold text-sm flex items-center justify-center gap-2 hover:bg-surface-container transition-colors cursor-pointer"
          >
            <span className="material-symbols-outlined text-[18px]">photo_camera</span>
            {lang === "hi" ? "कैमरे से फोटो खींचें" : "Capture Live Photo"}
          </button>

          {/* Farm Details */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold uppercase tracking-wider text-outline">
                {lang === "hi" ? "खेत और स्थान विवरण" : "Farm & Weather Location"}
              </label>
              <button
                type="button"
                onClick={detectLocation}
                className="text-xs font-semibold text-primary hover:underline flex items-center gap-1 cursor-pointer"
              >
                <span className="material-symbols-outlined text-[15px]">my_location</span>
                {locLoading ? "Locating..." : lang === "hi" ? "मेरा स्थान" : "Use GPS"}
              </button>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-[11px] text-outline mb-1">
                  {lang === "hi" ? "क्षेत्र (एकड़)" : "Acres"}
                </label>
                <input
                  type="number"
                  step="0.5"
                  min="0.1"
                  value={farmSize}
                  onChange={(e) => setFarmSize(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-outline-variant bg-surface text-sm"
                />
              </div>
              <div>
                <label className="block text-[11px] text-outline mb-1">Lat</label>
                <input
                  type="number"
                  step="0.0001"
                  value={lat}
                  onChange={(e) => setLat(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-outline-variant bg-surface text-sm"
                />
              </div>
              <div>
                <label className="block text-[11px] text-outline mb-1">Lon</label>
                <input
                  type="number"
                  step="0.0001"
                  value={lon}
                  onChange={(e) => setLon(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-outline-variant bg-surface text-sm"
                />
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={submitAnalysis}
            className="w-full py-3.5 rounded-xl bg-primary hover:bg-primary-container text-white font-semibold text-sm shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer"
          >
            <span className="material-symbols-outlined text-[20px]">document_scanner</span>
            {lang === "hi" ? "पत्ती का विश्लेषण करें" : "Analyze Leaf"}
          </button>
        </div>
      </main>

      <BottomNav />
    </div>
  );
}

import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import Header from "../components/Header";
import BottomNav from "../components/BottomNav";
import { clearScanHistory, getScanHistory } from "../utils/history";

export default function HistoryPage() {
  const navigate = useNavigate();
  const [items, setItems] = useState(() => getScanHistory());

  const handleClear = () => {
    clearScanHistory();
    setItems([]);
  };

  return (
    <div className="bg-surface text-on-surface min-h-screen">
      <Header showBack title="Scan History" />

      <main className="max-w-md md:max-w-3xl mx-auto pt-20 pb-28 px-4 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-headline text-2xl font-bold text-primary">Recent Scans</h2>
          {items.length > 0 && (
            <button
              onClick={handleClear}
              className="text-xs font-semibold text-error hover:underline cursor-pointer"
            >
              Clear All
            </button>
          )}
        </div>

        {items.length === 0 ? (
          <div className="bg-surface-container-lowest border border-outline-variant/40 rounded-2xl p-8 text-center space-y-3">
            <span className="material-symbols-outlined text-4xl text-outline">history</span>
            <p className="text-sm text-outline">No scans saved yet. Scan a leaf to build your log.</p>
            <button
              onClick={() => navigate("/")}
              className="px-4 py-2 bg-primary text-white rounded-xl text-xs font-semibold cursor-pointer"
            >
              Scan Now
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            {items.map((item) => (
              <div
                key={item.id}
                onClick={() => navigate("/result", { state: item })}
                className="bg-surface-container-lowest border border-outline-variant/40 rounded-2xl p-4 flex items-center gap-4 hover:shadow-sm transition-shadow cursor-pointer"
              >
                {item.preview && (
                  <img
                    src={item.preview}
                    alt={item.disease}
                    className="w-16 h-16 rounded-xl object-cover shrink-0"
                  />
                )}
                <div className="flex-1 min-w-0">
                  <p className="text-xs text-outline uppercase font-bold">{item.crop}</p>
                  <p className="font-headline font-bold text-base capitalize truncate">
                    {item.disease}
                  </p>
                  <p className="text-[11px] text-outline mt-0.5">
                    {new Date(item.timestamp).toLocaleString()} · {Math.round((item.confidence_score || 0) * 100)}%
                  </p>
                </div>
                <span className="material-symbols-outlined text-outline">chevron_right</span>
              </div>
            ))}
          </div>
        )}
      </main>

      <BottomNav />
    </div>
  );
}

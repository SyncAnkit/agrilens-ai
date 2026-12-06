import React, { useEffect, useState, useRef } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import Header from "../components/Header";
import ResultPage from "./ResultPage";
import { streamPredictDisease } from "../api";
import { saveScanToHistory } from "../utils/history";

export default function AnalyzingPage() {
  const location = useLocation();
  const navigate = useNavigate();

  const [step, setStep] = useState(1);
  const [view, setView] = useState("analyzing");
  const [initData, setInitData] = useState(null);
  const [streamedText, setStreamedText] = useState("");
  const [errorMsg, setErrorMsg] = useState(null);
  const [isStreaming, setIsStreaming] = useState(true);

  const accumulatedTextRef = useRef("");
  const initDataRef = useRef(null);

  useEffect(() => {
    if (!location.state?.file) {
      navigate("/");
      return;
    }

    const abortController = new AbortController();
    const timer1 = setTimeout(() => setStep(2), 1200);
    const timer2 = setTimeout(() => setStep(3), 2500);

    const run = async () => {
      try {
        await streamPredictDisease({
          file: location.state.file,
          latitude: location.state.lat,
          longitude: location.state.lon,
          farmSize: location.state.farmSize,
          language: location.state.language || "en",
          signal: abortController.signal,
          onInit: (data) => {
            initDataRef.current = data;
            setInitData(data);
            setView("result");
          },
          onChunk: (chunk) => {
            accumulatedTextRef.current += chunk;
            setStreamedText(accumulatedTextRef.current);
          },
        });

        setIsStreaming(false);

        if (initDataRef.current) {
          saveScanToHistory({
            ...initDataRef.current,
            preview: location.state.preview,
            treatmentRaw: accumulatedTextRef.current,
            farmSize: location.state.farmSize,
            language: location.state.language || "en",
          });
        }
      } catch (err) {
        if (err.name === "AbortError") return;
        setErrorMsg(err.message || "Failed to connect to AgriLens AI backend.");
        setIsStreaming(false);
      } finally {
        clearTimeout(timer1);
        clearTimeout(timer2);
      }
    };

    run();
    return () => {
      clearTimeout(timer1);
      clearTimeout(timer2);
      abortController.abort();
    };
  }, [location.state, navigate]);

  if (view === "result" && initData) {
    return (
      <ResultPage
        presetData={{
          ...initData,
          preview: location.state.preview,
          treatmentRaw: streamedText,
          isStreaming,
          language: location.state.language || "en",
        }}
        onNewScan={() => navigate("/")}
      />
    );
  }

  return (
    <div className="min-h-screen bg-surface text-on-surface flex flex-col">
      <Header showBack title="AgriLens AI" />

      <main className="flex-1 flex flex-col items-center justify-center px-6 pt-16 max-w-md mx-auto w-full text-center">
        {errorMsg ? (
          <div className="bg-error-container text-on-error-container p-6 rounded-2xl w-full space-y-4">
            <span className="material-symbols-outlined text-4xl">error</span>
            <h2 className="font-headline text-xl font-bold">Analysis Failed</h2>
            <p className="text-sm">{errorMsg}</p>
            <button
              onClick={() => navigate("/")}
              className="px-5 py-2.5 bg-primary text-white rounded-xl text-sm font-semibold cursor-pointer"
            >
              Try Again
            </button>
          </div>
        ) : (
          <div className="space-y-6 w-full">
            {location.state?.preview && (
              <div className="relative w-56 h-56 mx-auto rounded-2xl overflow-hidden border-2 border-primary/40 shadow-md">
                <img
                  src={location.state.preview}
                  alt="Scanning leaf"
                  className="w-full h-full object-cover"
                />
                <div className="absolute left-0 right-0 h-1 bg-secondary-fixed shadow-[0_0_12px_#92f7c3] animate-[scan_2s_linear_infinite_alternate]" />
              </div>
            )}

            <div className="space-y-2">
              <h2 className="font-headline text-2xl font-semibold text-primary">
                Analyzing Leaf...
              </h2>
              <p className="text-sm text-outline">
                {step === 1 && "Running disease classification & lesion heatmap..."}
                {step === 2 && "Fetching 48-hour local weather & fungal risk..."}
                {step === 3 && "Retrieving verified organic RAG treatment plan..."}
              </p>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

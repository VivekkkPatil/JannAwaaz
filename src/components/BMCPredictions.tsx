import React, { useState, useEffect } from "react";
import { Sparkles, ShieldAlert, Clock, Wrench, MapPin, Activity, FileCheck, RefreshCw, AlertTriangle, Globe, Twitter, Newspaper, Database, ExternalLink, Copy, Check, Search } from "lucide-react";
import { BMCPrediction } from "../types";

interface BMCPredictionsProps {
  issuesCount: number;
}

export default function BMCPredictions({ issuesCount }: BMCPredictionsProps) {
  const [predictionMode, setPredictionMode] = useState<"dataset" | "news">("dataset");
  const [predictions, setPredictions] = useState<BMCPrediction[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedPredictionId, setSelectedPredictionId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [filterRisk, setFilterRisk] = useState<string>("All");
  const [dispatchedIds, setDispatchedIds] = useState<string[]>([]);
  const [toast, setToast] = useState<{ message: string; show: boolean }>({ message: "", show: false });
  const [copiedUrl, setCopiedUrl] = useState<string | null>(null);

  const handleCopyUrl = (url: string) => {
    navigator.clipboard.writeText(url);
    setCopiedUrl(url);
    setTimeout(() => setCopiedUrl(null), 2000);
  };

  const handleDispatch = (pred: BMCPrediction) => {
    if (dispatchedIds.includes(pred.id)) return;
    setDispatchedIds((prev) => [...prev, pred.id]);
    setToast({
      message: `Prevention Blueprint successfully logged & dispatched to Ward Engineers governing: ${pred.area}. Allocated provisional budget of ${pred.estimatedPreventiveBudget}.`,
      show: true,
    });
    setTimeout(() => {
      setToast((prev) => ({ ...prev, show: false }));
    }, 5000);
  };

  const fetchPredictions = async () => {
    setLoading(true);
    setError(null);
    try {
      const endpoint = predictionMode === "dataset" ? "/api/bmc/predictions" : "/api/bmc/news-predictions";
      const res = await fetch(endpoint);
      if (!res.ok) {
        throw new Error("Failed to fetch predictive risk models");
      }
      const data = await res.json();
      setPredictions(data);
      if (data.length > 0) {
        setSelectedPredictionId(data[0].id);
      } else {
        setSelectedPredictionId(null);
      }
    } catch (err: any) {
      console.error(err);
      setError(err.message || "An error occurred while running prediction models.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPredictions();
  }, [predictionMode]);

  const selectedPrediction = predictions.find(p => p.id === selectedPredictionId) || predictions[0];

  const getRiskColor = (level: string) => {
    switch (level) {
      case "Critical":
        return {
          bg: "bg-rose-50 border-rose-200 text-rose-800",
          badge: "bg-rose-500 text-white",
          dot: "bg-rose-500",
          pulse: "bg-rose-400"
        };
      case "High":
        return {
          bg: "bg-amber-50 border-amber-200 text-amber-800",
          badge: "bg-amber-500 text-white",
          dot: "bg-amber-500",
          pulse: "bg-amber-400"
        };
      case "Medium":
        return {
          bg: "bg-blue-50 border-blue-200 text-blue-800",
          badge: "bg-blue-500 text-white",
          dot: "bg-blue-500",
          pulse: "bg-blue-400"
        };
      default:
        return {
          bg: "bg-slate-50 border-slate-200 text-slate-800",
          badge: "bg-slate-500 text-white",
          dot: "bg-slate-500",
          pulse: "bg-slate-400"
        };
    }
  };

  const filteredPredictions = predictions.filter(p => {
    if (filterRisk === "All") return true;
    return p.riskLevel === filterRisk;
  });

  return (
    <div className="space-y-6" id="bmc-predictive-prevention">
      {/* 1. Header Card with stats */}
      <div className="bg-gradient-to-r from-indigo-950 via-indigo-900 to-slate-900 border border-slate-800 rounded-[32px] p-6 text-white shadow-lg relative overflow-hidden">
        {/* Subtle background decoration */}
        <div className="absolute top-0 right-0 w-80 h-80 bg-indigo-500/10 rounded-full blur-3xl -mr-20 -mt-20" />
        <div className="absolute bottom-0 left-0 w-60 h-60 bg-emerald-500/5 rounded-full blur-2xl -ml-10 -mb-10" />

        <div className="relative z-10 flex flex-col md:flex-row justify-between md:items-center gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-indigo-500/20 border border-indigo-400/30 rounded-full text-[10px] font-black uppercase tracking-widest text-indigo-300">
              <Sparkles className="w-3 h-3 text-indigo-400 animate-pulse" />
              <span>AI Multi-Agent Foresight Engine</span>
            </div>
            <h2 className="text-xl md:text-2xl font-black font-sans tracking-tight">BMC Predictive Prevention Center</h2>
            <p className="text-xs text-slate-300 leading-relaxed">
              Synthesize municipal foresight through dual pipelines: correlation mapping between citizens' reports and historical hot-zones, or real-time web grounding over social media feeds and local newspaper warnings.
            </p>
          </div>

          <div className="flex gap-3 shrink-0">
            <button
              onClick={fetchPredictions}
              disabled={loading}
              className="flex items-center gap-2 px-5 py-3 bg-indigo-600 hover:bg-indigo-500 active:bg-indigo-700 disabled:opacity-50 text-white rounded-2xl text-xs font-black tracking-wider uppercase transition shadow-md shadow-indigo-900/40 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>{loading ? "Re-modeling..." : "Run AI Forecast Model"}</span>
            </button>
          </div>
        </div>

        {/* Dual Source Pipeline Toggle Tabs */}
        <div className="relative z-10 grid grid-cols-1 md:grid-cols-2 gap-3 mt-6 pt-6 border-t border-slate-800/80">
          <button
            onClick={() => {
              if (loading) return;
              setPredictionMode("dataset");
            }}
            className={`flex items-start gap-3 p-3.5 rounded-2xl border text-left transition cursor-pointer ${
              predictionMode === "dataset"
                ? "bg-indigo-900/50 border-indigo-500/40 text-white ring-1 ring-indigo-500/30"
                : "bg-slate-900/20 border-slate-800/60 text-slate-400 hover:text-slate-200 hover:bg-slate-900/40"
            }`}
          >
            <div className={`p-2 rounded-xl shrink-0 ${predictionMode === "dataset" ? "bg-indigo-600 text-white animate-pulse" : "bg-slate-800 text-slate-400"}`}>
              <Database className="w-4 h-4" />
            </div>
            <div>
              <span className="text-[10px] font-black uppercase tracking-wider block">Pipeline A: Spatial Overlap Match</span>
              <span className="text-xs font-bold block mt-0.5">Citizen Complaints x Chronic Records</span>
              <span className="text-[10px] opacity-75 mt-0.5 block">Correlates active complaints with {issuesCount} historical hot-spots.</span>
            </div>
          </button>

          <button
            onClick={() => {
              if (loading) return;
              setPredictionMode("news");
            }}
            className={`flex items-start gap-3 p-3.5 rounded-2xl border text-left transition cursor-pointer ${
              predictionMode === "news"
                ? "bg-indigo-900/50 border-indigo-500/40 text-white ring-1 ring-indigo-500/30"
                : "bg-slate-900/20 border-slate-800/60 text-slate-400 hover:text-slate-200 hover:bg-slate-900/40"
            }`}
          >
            <div className={`p-2 rounded-xl shrink-0 ${predictionMode === "news" ? "bg-indigo-600 text-white animate-pulse" : "bg-slate-800 text-slate-400"}`}>
              <Newspaper className="w-4 h-4" />
            </div>
            <div>
              <span className="text-[10px] font-black uppercase tracking-wider block">Pipeline B: Live Media Grounding</span>
              <span className="text-xs font-bold block mt-0.5">Social Alerts x Live Newspapers</span>
              <span className="text-[10px] opacity-75 mt-0.5 block">Scans local headlines, warnings, and tweets for emerging hazards.</span>
            </div>
          </button>
        </div>
      </div>

      {error && (
        <div className="p-4 bg-rose-50 border border-rose-150 rounded-2xl text-xs text-rose-800 flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <p className="font-semibold">{error}</p>
        </div>
      )}

      {/* 2. Interactive Predictions Board */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        
        {/* Left 5 Cols: Prediction List with quick filter */}
        <div className="lg:col-span-5 space-y-4 flex flex-col h-[650px]">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-black uppercase text-slate-500 tracking-wider">
              {predictionMode === "dataset" ? "Compounding Spot Forecasts" : "Live News-based Warnings"}
            </h3>
            
            <div className="flex items-center gap-1 bg-slate-100 border border-slate-200 p-0.5 rounded-xl">
              {["All", "Critical", "High", "Medium"].map((risk) => (
                <button
                  key={risk}
                  onClick={() => setFilterRisk(risk)}
                  className={`px-2.5 py-1 text-[10px] font-bold rounded-lg transition-all cursor-pointer ${
                    filterRisk === risk
                      ? "bg-white text-slate-800 shadow-xs border border-slate-250 font-extrabold"
                      : "text-slate-500 hover:text-slate-800"
                  }`}
                >
                  {risk}
                </button>
              ))}
            </div>
          </div>

          <div className="flex-1 overflow-y-auto space-y-3 pr-1 custom-scrollbar">
            {loading ? (
              <div className="h-full flex flex-col items-center justify-center text-center p-8 bg-white border border-slate-200 rounded-[28px]">
                <RefreshCw className="w-8 h-8 text-indigo-500 animate-spin mb-3" />
                <p className="text-xs font-bold text-slate-600">
                  {predictionMode === "dataset"
                    ? "Cross-referencing spatial incident vectors..."
                    : "Searching real-time newspaper headlines & social posts..."}
                </p>
                <p className="text-[10px] text-slate-400 mt-1 max-w-[200px]">
                  {predictionMode === "dataset"
                    ? "Querying chronic data structures and spatial proximity matrices."
                    : "Querying Times of India, Mid-Day, local police feeds, and social alert logs."}
                </p>
              </div>
            ) : filteredPredictions.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center p-8 bg-white border border-slate-200 rounded-[28px]">
                <ShieldAlert className="w-8 h-8 text-slate-300 mb-2" />
                <p className="text-xs font-bold">No predictions matching {filterRisk} found</p>
                <p className="text-[10px] mt-0.5">Toggle filters or change predictions pipeline above.</p>
              </div>
            ) : (
              filteredPredictions.map((pred) => {
                const isSelected = selectedPredictionId === pred.id;
                const rColor = getRiskColor(pred.riskLevel);
                return (
                  <div
                    key={pred.id}
                    onClick={() => setSelectedPredictionId(pred.id)}
                    className={`p-4 rounded-[22px] border text-left cursor-pointer transition-all duration-300 bg-white hover:shadow-md flex flex-col gap-3 ${
                      isSelected
                        ? "border-indigo-600 ring-2 ring-indigo-50"
                        : "border-slate-200 hover:border-slate-350"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-1.5">
                        <span className={`w-2 h-2 rounded-full ${rColor.dot}`} />
                        <span className="text-[10px] font-black tracking-wider uppercase text-slate-400 font-mono">
                          {pred.isNewsBased ? "MEDIA_NODE" : (pred.id.toUpperCase().split("_")[1] || "NODE")}
                        </span>
                      </div>
                      
                      <div className="flex items-center gap-1">
                        <span className={`px-2 py-0.5 rounded text-[8px] font-extrabold uppercase tracking-wide ${rColor.badge}`}>
                          {pred.riskLevel}
                        </span>
                        <span className="bg-slate-100 border border-slate-200 text-slate-700 text-[9px] font-bold px-1.5 py-0.5 rounded font-mono">
                          {pred.probability}% Prob
                        </span>
                      </div>
                    </div>

                    <div className="space-y-1">
                      <h4 className="text-xs font-bold text-slate-800 leading-snug line-clamp-2">
                        {pred.predictedIssueType}
                      </h4>
                      <div className="flex items-center gap-1 text-[10px] text-slate-400">
                        <MapPin className="w-3 h-3 text-slate-400" />
                        <span className="font-medium truncate">{pred.area}</span>
                      </div>
                    </div>

                    <div className="pt-2.5 border-t border-dashed border-slate-150 flex items-center justify-between text-[9px] text-slate-400 font-mono">
                      <span>Provisional Budget: <strong className="text-slate-600 font-bold">{pred.estimatedPreventiveBudget}</strong></span>
                      <span className="flex items-center gap-1">
                        <Clock className="w-2.5 h-2.5" />
                        <span>{pred.timeframe}</span>
                      </span>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Right 7 Cols: Advanced Risk Profile Panel */}
        <div className="lg:col-span-7">
          {selectedPrediction ? (
            <div className="bg-white border border-slate-200 rounded-[32px] p-6 shadow-sm h-full flex flex-col justify-between space-y-6">
              
              {/* Header Details */}
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-150">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className={`px-2.5 py-0.5 rounded text-[9px] font-extrabold uppercase tracking-wider ${getRiskColor(selectedPrediction.riskLevel).badge}`}>
                        {selectedPrediction.riskLevel} Risk
                      </span>
                      <span className="bg-indigo-50 text-indigo-700 text-[10px] font-extrabold px-2.5 py-0.5 rounded-full border border-indigo-150 font-mono">
                        {selectedPrediction.probability}% FORECAST PROBABILITY
                      </span>
                    </div>
                    <h3 className="text-base font-black text-slate-800 tracking-tight leading-snug mt-1.5">
                      {selectedPrediction.predictedIssueType}
                    </h3>
                  </div>

                  <div className="text-right shrink-0">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Mitigation Fund</span>
                    <span className="text-lg font-black text-slate-800 block mt-0.5">{selectedPrediction.estimatedPreventiveBudget}</span>
                  </div>
                </div>

                {/* Spatial Mapping Overlay & Area */}
                <div className="flex items-center justify-between bg-slate-50 border border-slate-200 rounded-2xl p-3.5 text-xs">
                  <div className="flex items-center gap-2">
                    <div className="p-2 bg-indigo-50 border border-indigo-100 rounded-xl text-indigo-600">
                      <MapPin className="w-4 h-4" />
                    </div>
                    <div>
                      <span className="text-[10px] font-bold text-slate-400 block uppercase tracking-wider">Forecast Region</span>
                      <span className="font-extrabold text-slate-700">{selectedPrediction.area}</span>
                    </div>
                  </div>
                  
                  <div className="text-right font-mono text-[10px] text-slate-400">
                    <span>Lat: {selectedPrediction.latitude.toFixed(4)}</span>
                    <span className="mx-2">|</span>
                    <span>Lon: {selectedPrediction.longitude.toFixed(4)}</span>
                  </div>
                </div>

                {/* Dynamic Factor Panel: Citizen+Historical VS News/Social Grounded Sources */}
                {selectedPrediction.isNewsBased ? (
                  // News-Based Grounded Sources
                  <div className="space-y-2">
                    <h4 className="text-[10px] font-black uppercase text-slate-400 tracking-wider flex items-center gap-1">
                      <Globe className="w-3.5 h-3.5 text-indigo-500" />
                      <span>Grounded Media & Social Alert Sources</span>
                    </h4>

                     <div className="space-y-2.5">
                      <div className="flex items-center justify-between flex-wrap gap-1">
                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Grounded Media & Social Alert Sources</span>
                        <span className="text-[10px] text-slate-400 italic">💡 Popups blocked? Copy link!</span>
                      </div>

                      {selectedPrediction.newsSources && selectedPrediction.newsSources.length > 0 ? (
                        selectedPrediction.newsSources.map((source, idx) => (
                          <div key={idx} className="bg-slate-50 border border-slate-200 rounded-2xl p-3.5 space-y-2 text-left hover:border-slate-300 transition-colors">
                            <div className="flex items-center justify-between gap-2">
                              <span className={`inline-flex items-center gap-1 text-[8px] font-black uppercase tracking-widest px-2 py-0.5 rounded ${
                                source.platform?.toLowerCase().includes("twitter") || source.platform?.toLowerCase().includes("x")
                                  ? "bg-slate-900 text-white"
                                  : "bg-indigo-50 text-indigo-700 border border-indigo-100"
                              }`}>
                                {source.platform?.toLowerCase().includes("twitter") ? (
                                  <Twitter className="w-2.5 h-2.5" />
                                ) : (
                                  <Newspaper className="w-2.5 h-2.5" />
                                )}
                                <span>{source.platform || "Newspaper Report"}</span>
                              </span>

                              <div className="flex items-center gap-3">
                                {source.url && (
                                  <a
                                    href={source.url}
                                    target="_blank"
                                    rel="noreferrer noopener"
                                    className="flex items-center gap-1 text-[10px] font-bold text-indigo-600 hover:text-indigo-800 transition font-mono hover:underline"
                                    title="Open direct article link"
                                  >
                                    <span>Read Article</span>
                                    <ExternalLink className="w-3 h-3" />
                                  </a>
                                )}
                                <a
                                  href={`https://www.google.com/search?q=${encodeURIComponent((source.title || "Mumbai news") + " Mumbai")}`}
                                  target="_blank"
                                  rel="noreferrer noopener"
                                  className="flex items-center gap-1 text-[10px] font-bold text-slate-500 hover:text-slate-800 transition font-mono hover:underline"
                                  title="Search this report on Google to verify/read alternative sources"
                                >
                                  <span>Verify on Google</span>
                                  <Search className="w-3 h-3" />
                                </a>
                              </div>
                            </div>

                            <div className="space-y-1">
                              {source.url ? (
                                <a
                                  href={source.url}
                                  target="_blank"
                                  rel="noreferrer noopener"
                                  className="text-xs font-extrabold text-slate-800 hover:text-indigo-600 transition hover:underline block leading-snug"
                                >
                                  {source.title}
                                </a>
                              ) : (
                                <p className="text-xs font-extrabold text-slate-800 leading-snug">
                                  {source.title}
                                </p>
                              )}
                              <p className="text-[11px] text-slate-500 leading-normal font-medium">
                                {source.summary}
                              </p>
                            </div>

                            {source.url && (
                              <div className="flex justify-end pt-1.5 border-t border-slate-200/50">
                                <button
                                  type="button"
                                  onClick={() => handleCopyUrl(source.url)}
                                  className="inline-flex items-center gap-1 text-[10px] font-bold text-slate-500 hover:text-slate-800 transition px-2 py-1 rounded bg-slate-200/50 hover:bg-slate-200 cursor-pointer"
                                  title="Copy URL to clipboard"
                                >
                                  {copiedUrl === source.url ? (
                                    <>
                                      <Check className="w-3 h-3 text-emerald-600" />
                                      <span className="text-emerald-600">Copied Link!</span>
                                    </>
                                  ) : (
                                    <>
                                      <Copy className="w-3 h-3" />
                                      <span>Copy Link</span>
                                    </>
                                  )}
                                </button>
                              </div>
                            )}
                          </div>
                        ))
                      ) : (
                        <div className="p-4 border border-dashed border-slate-200 rounded-xl text-center text-xs text-slate-400">
                          No specific news reference node returned.
                        </div>
                      )}
                    </div>
                  </div>
                ) : (
                  // Dataset-Based Factors
                  <div className="space-y-2">
                    <h4 className="text-[10px] font-black uppercase text-slate-400 tracking-wider">Compounding Input Factors</h4>
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {/* Citizen Factor */}
                      <div className="bg-indigo-50/40 border border-indigo-150/60 rounded-xl p-3 space-y-1.5">
                        <span className="inline-flex items-center gap-1 text-[8px] font-extrabold text-indigo-700 uppercase tracking-widest bg-indigo-100/60 px-1.5 py-0.5 rounded">
                          Active Citizen Report
                        </span>
                        {selectedPrediction.triggeringCitizenIssues?.map((c, idx) => (
                          <div key={idx} className="space-y-0.5">
                            <p className="text-[11px] font-bold text-slate-700 line-clamp-1">{c.title}</p>
                            <p className="text-[9px] font-mono text-slate-400">{c.category}</p>
                          </div>
                        ))}
                      </div>

                      {/* Historical Factor */}
                      <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 space-y-1.5">
                        <span className="inline-flex items-center gap-1 text-[8px] font-extrabold text-slate-700 uppercase tracking-widest bg-slate-150 px-1.5 py-0.5 rounded">
                          Chronic Problem Dataset
                        </span>
                        {selectedPrediction.triggeringHistoricalIssues?.map((h, idx) => (
                          <div key={idx} className="space-y-0.5">
                            <p className="text-[11px] font-bold text-slate-700 line-clamp-1">{h.description}</p>
                            <p className="text-[9px] font-mono text-slate-400">{h.type} | {h.address}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {/* Analytical Forecast & Consequences */}
                <div className="space-y-2">
                  <h4 className="text-[10px] font-black uppercase text-slate-400 tracking-wider flex items-center gap-1">
                    <Activity className="w-3.5 h-3.5 text-rose-500" />
                    <span>Consequences of Municipal Non-Intervention</span>
                  </h4>
                  <p className="text-xs text-slate-600 leading-relaxed bg-rose-50/30 border border-rose-100/50 rounded-2xl p-3.5">
                    {selectedPrediction.consequences}
                  </p>
                </div>

                {/* Step-by-Step Preventive Action Plan */}
                <div className="space-y-2">
                  <h4 className="text-[10px] font-black uppercase text-slate-400 tracking-wider flex items-center gap-1">
                    <Wrench className="w-3.5 h-3.5 text-indigo-500" />
                    <span>Preventive Action Blueprint (BMC Ward Engineers)</span>
                  </h4>
                  
                  <div className="space-y-2 pl-1">
                    {selectedPrediction.preventiveActionPlan?.map((plan, index) => (
                      <div key={index} className="flex gap-2.5 items-start">
                        <span className="flex-shrink-0 w-4 h-4 bg-indigo-50 border border-indigo-150 rounded-full flex items-center justify-center text-[9px] font-mono font-bold text-indigo-700 mt-0.5">
                          {index + 1}
                        </span>
                        <p className="text-xs text-slate-600 leading-relaxed">
                          {plan}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>

              </div>

              {/* Action Banner */}
              <div className="pt-4 border-t border-slate-150 flex items-center justify-between bg-slate-50 -mx-6 -mb-6 p-6 rounded-b-[32px]">
                <div className="flex items-center gap-1.5 font-mono text-[10px] text-slate-500">
                  <Clock className="w-4 h-4 text-slate-400" />
                  <span>CRITICAL TIMEFRAME: <strong>{selectedPrediction.timeframe.toUpperCase()}</strong></span>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handleDispatch(selectedPrediction)}
                    disabled={dispatchedIds.includes(selectedPrediction.id)}
                    className={`flex items-center gap-1.5 px-4.5 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider transition cursor-pointer shadow-xs ${
                      dispatchedIds.includes(selectedPrediction.id)
                        ? "bg-slate-100 border border-slate-200 text-slate-400 cursor-not-allowed"
                        : "bg-emerald-600 hover:bg-emerald-500 active:bg-emerald-700 text-white"
                    }`}
                  >
                    <FileCheck className="w-3.5 h-3.5" />
                    <span>{dispatchedIds.includes(selectedPrediction.id) ? "Squad Dispatched" : "Dispatch Preventive Squad"}</span>
                  </button>
                </div>
              </div>

            </div>
          ) : (
            <div className="h-full flex flex-col items-center justify-center text-center p-8 text-slate-400 bg-white border border-slate-200 rounded-[32px]">
              <ShieldAlert className="w-12 h-12 text-slate-200 mb-3" />
              <h4 className="text-sm font-bold text-slate-500">No Prediction Profile Loaded</h4>
              <p className="text-xs max-w-sm mt-1">Select a compound forecast anomaly from the left panel to inspect spatial consequences, budget requirements, and action blueprints.</p>
            </div>
          )}
        </div>

      </div>

      {/* Custom Toast Notification inside Iframe */}
      {toast.show && (
        <div className="fixed bottom-6 right-6 max-w-md bg-slate-900 border border-slate-800 text-white rounded-[24px] p-4.5 shadow-2xl z-50 flex items-start gap-3 animate-bounce">
          <div className="p-2 bg-emerald-500/20 border border-emerald-500/30 rounded-xl text-emerald-400 shrink-0">
            <FileCheck className="w-5 h-5 animate-pulse" />
          </div>
          <div className="space-y-1">
            <p className="text-xs font-extrabold text-slate-200 uppercase tracking-wider">Squad Dispatch Alert</p>
            <p className="text-[11px] text-slate-400 leading-normal font-medium">{toast.message}</p>
          </div>
        </div>
      )}
    </div>
  );
}

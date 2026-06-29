import React, { useState, useEffect } from "react";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell, PieChart, Pie } from "recharts";
import { Award, CheckCircle2, TrendingUp, AlertTriangle, ShieldCheck, Sparkles, RefreshCw, Landmark, Heart, Loader2 } from "lucide-react";
import { Issue, IssueCategory, IssueStatus, PredictiveInsight } from "../types";

interface ImpactDashboardProps {
  issues: Issue[];
}

export default function ImpactDashboard({ issues }: ImpactDashboardProps) {
  const [insights, setInsights] = useState<PredictiveInsight | null>(null);
  const [isLoadingInsights, setIsLoadingInsights] = useState(false);

  // Compute stats
  const totalReported = issues.length;
  const totalResolved = issues.filter((i) => i.status === IssueStatus.RESOLVED).length;
  const totalVerified = issues.filter((i) => i.status === IssueStatus.VERIFIED || i.status === IssueStatus.IN_PROGRESS).length;
  const resolutionRate = totalReported > 0 ? ((totalResolved / totalReported) * 100).toFixed(0) : "0";

  // Aggregate issue categories for BarChart
  const categoryData = Object.values(IssueCategory).map((cat) => {
    const count = issues.filter((i) => i.category === cat).length;
    return { name: cat, count };
  });

  // Status breakdown for PieChart
  const statusData = Object.values(IssueStatus).map((status) => {
    const count = issues.filter((i) => i.status === status).length;
    return { name: status, value: count };
  });

  const STATUS_COLORS = {
    [IssueStatus.REPORTED]: "#f59e0b",
    [IssueStatus.VERIFIED]: "#3b82f6",
    [IssueStatus.IN_PROGRESS]: "#6366f1",
    [IssueStatus.RESOLVED]: "#10b981",
    [IssueStatus.FLAGGED]: "#f43f5e",
  };

  const fetchAIInsights = async () => {
    setIsLoadingInsights(true);
    try {
      const response = await fetch("/api/insights");
      if (!response.ok) throw new Error("Failed to fetch predictive insights.");
      const data = await response.json();
      setInsights(data);
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoadingInsights(false);
    }
  };

  useEffect(() => {
    fetchAIInsights();
  }, [issues]);

  return (
    <div className="space-y-6" id="impact-dashboard-view">
      {/* 1. Stat Cards Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Metric 1: Reported */}
        <div className="bg-white border border-slate-200 p-5 rounded-2xl flex items-center justify-between shadow-sm">
          <div className="space-y-1">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Issues Registered</span>
            <h4 className="text-2xl font-extrabold text-slate-800 font-mono">{totalReported}</h4>
          </div>
          <div className="p-3 bg-amber-50 border border-amber-100 text-amber-600 rounded-xl">
            <AlertTriangle className="w-5 h-5" />
          </div>
        </div>

        {/* Metric 2: Resolved */}
        <div className="bg-white border border-slate-200 p-5 rounded-2xl flex items-center justify-between shadow-sm">
          <div className="space-y-1">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Resolved Issues</span>
            <h4 className="text-2xl font-extrabold text-slate-800 font-mono">{totalResolved}</h4>
          </div>
          <div className="p-3 bg-emerald-50 border border-emerald-100 text-emerald-600 rounded-xl">
            <CheckCircle2 className="w-5 h-5" />
          </div>
        </div>

        {/* Metric 3: Resolution Rate */}
        <div className="bg-white border border-slate-200 p-5 rounded-2xl flex items-center justify-between shadow-sm">
          <div className="space-y-1">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Resolution Rate</span>
            <h4 className="text-2xl font-extrabold text-slate-800 font-mono">{resolutionRate}%</h4>
          </div>
          <div className="p-3 bg-indigo-50 border border-indigo-100 text-indigo-600 rounded-xl">
            <TrendingUp className="w-5 h-5" />
          </div>
        </div>

        {/* Metric 4: Total Sign-offs */}
        <div className="bg-white border border-slate-200 p-5 rounded-2xl flex items-center justify-between shadow-sm">
          <div className="space-y-1">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Citizen Sign-offs</span>
            <h4 className="text-2xl font-extrabold text-slate-800 font-mono">
              {issues.reduce((sum, i) => sum + i.verificationCount, 0)}
            </h4>
          </div>
          <div className="p-3 bg-pink-50 border border-pink-100 text-pink-600 rounded-xl">
            <Heart className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* 2. Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Category breakdown bar chart */}
        <div className="lg:col-span-7 bg-white border border-slate-200 p-6 rounded-[24px] space-y-4 shadow-sm">
          <div>
            <h4 className="text-sm font-bold text-slate-800">Category Density Breakdown</h4>
            <p className="text-xs text-slate-500">Distribution of active problems in Mumbai Metropole</p>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={categoryData} layout="vertical" margin={{ left: 10, right: 10, top: 10, bottom: 10 }}>
                <XAxis type="number" stroke="#94a3b8" fontSize={10} fontFamily="monospace" />
                <YAxis dataKey="name" type="category" stroke="#94a3b8" fontSize={9} width={120} />
                <Tooltip
                  cursor={{ fill: "rgba(226, 232, 240, 0.4)" }}
                  contentStyle={{ backgroundColor: "#ffffff", borderColor: "#cbd5e1", borderRadius: "12px", fontSize: "11px", color: "#1e293b", boxShadow: "0 4px 6px -1px rgba(0, 0, 0, 0.05)" }}
                />
                <Bar dataKey="count" radius={[0, 6, 6, 0]}>
                  {categoryData.map((entry, index) => {
                    const colors = ["#f59e0b", "#3b82f6", "#facc15", "#059669", "#a855f7", "#f43f5e", "#64748b"];
                    return <Cell key={`cell-${index}`} fill={colors[index % colors.length]} />;
                  })}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Status Distribution Pie Chart */}
        <div className="lg:col-span-5 bg-white border border-slate-200 p-6 rounded-[24px] space-y-4 flex flex-col justify-between shadow-sm">
          <div>
            <h4 className="text-sm font-bold text-slate-800">Resolution Progress</h4>
            <p className="text-xs text-slate-500">Active vs fixed community infrastructure status</p>
          </div>

          <div className="h-44 w-full relative flex items-center justify-center">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Tooltip
                  contentStyle={{ backgroundColor: "#ffffff", borderColor: "#cbd5e1", borderRadius: "12px", fontSize: "11px", boxShadow: "0 4px 6px -1px rgba(0, 0, 0, 0.05)" }}
                />
                <Pie
                  data={statusData.filter((d) => d.value > 0)}
                  cx="50%"
                  cy="50%"
                  innerRadius={50}
                  outerRadius={70}
                  paddingAngle={4}
                  dataKey="value"
                >
                  {statusData.map((entry) => (
                    <Cell key={`cell-${entry.name}`} fill={STATUS_COLORS[entry.name as IssueStatus] || "#64748b"} />
                  ))}
                </Pie>
              </PieChart>
            </ResponsiveContainer>
          </div>

          <div className="grid grid-cols-2 gap-2 text-[10px] font-mono text-slate-500">
            {statusData.map((stat) => (
              <div key={stat.name} className="flex items-center gap-1.5 p-1 bg-slate-50 rounded-lg border border-slate-200/60">
                <div className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: STATUS_COLORS[stat.name as IssueStatus] }}></div>
                <span className="truncate">{stat.name}: {stat.value}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* 3. AI Planning Hotspots & Predictive Insights */}
      <div className="bg-gradient-to-br from-white via-white to-indigo-50/10 border border-slate-200 p-6 rounded-[24px] space-y-5 shadow-sm">
        <div className="flex justify-between items-center flex-wrap gap-2">
          <div className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-indigo-600 animate-pulse" />
            <div>
              <h4 className="text-sm font-extrabold text-slate-800 tracking-tight">AI Predictive Hotspot Analysis & Urban Directives</h4>
              <p className="text-xs text-slate-500">Continuous spatial intelligence scanning by Gemini 3.5</p>
            </div>
          </div>

          <button
            onClick={fetchAIInsights}
            disabled={isLoadingInsights}
            className="text-xs bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-2.5 px-4 rounded-xl flex items-center gap-1.5 transition disabled:opacity-40 shadow-sm cursor-pointer"
          >
            {isLoadingInsights ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <RefreshCw className="w-3.5 h-3.5" />}
            <span>Re-analyze Neighborhood</span>
          </button>
        </div>

        {insights ? (
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
            {/* General Trend summary */}
            <div className="md:col-span-4 bg-slate-50 border border-slate-200 p-5 rounded-2xl flex flex-col justify-between">
              <div className="space-y-2">
                <span className="text-[9px] font-mono font-bold text-indigo-600 uppercase tracking-widest block">Core Trend Analysis</span>
                <p className="text-xs text-slate-650 leading-relaxed font-sans font-medium">
                  {insights.generalAnalysis}
                </p>
              </div>

              <div className="mt-4 pt-4 border-t border-slate-200">
                <span className="text-[9px] font-mono font-bold text-slate-400 uppercase block">RECOMMENDED BUDGET IMPACT</span>
                <span className="text-xs font-bold text-emerald-600 mt-1 block flex items-center gap-1">
                  <Landmark className="w-3.5 h-3.5" />
                  {insights.budgetImpactEstimate}
                </span>
              </div>
            </div>

            {/* Hotspots listing */}
            <div className="md:col-span-8 space-y-3">
              <span className="text-[9px] font-mono font-bold text-slate-400 uppercase tracking-widest block">DETECTED SPATIAL HOTSPOTS</span>
              
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {insights.hotspots.map((hotspot, idx) => (
                  <div key={idx} className="bg-slate-50 border border-slate-200 p-4 rounded-xl space-y-2.5">
                    <div className="flex justify-between items-center gap-2">
                      <span className="text-xs font-extrabold text-slate-800 truncate">{hotspot.areaName}</span>
                      <span className={`px-2 py-0.5 rounded-md text-[8px] font-bold uppercase ${
                        hotspot.density === "High" ? "bg-rose-50 text-rose-600 border border-rose-200" : "bg-amber-50 text-amber-600 border border-amber-200"
                      }`}>
                        {hotspot.density} Density
                      </span>
                    </div>

                    <div className="text-[10px] text-slate-400 font-mono">
                      Targeting: {hotspot.category}
                    </div>

                    <p className="text-[11px] text-slate-600 leading-relaxed font-sans">
                      <strong>Planning Directive:</strong> {hotspot.recommendation}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <div className="text-center py-10 text-slate-500">
            <Loader2 className="w-6 h-6 animate-spin mx-auto text-indigo-600 mb-2" />
            <p className="text-xs">Generating localized urban planning recommendations...</p>
          </div>
        )}
      </div>
    </div>
  );
}

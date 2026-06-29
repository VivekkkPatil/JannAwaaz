import React, { useState } from "react";
import { motion } from "motion/react";
import { Landmark, Search, ShieldCheck, CheckCircle2, Clock, MapPin, AlertTriangle, FileText, Send, User, ChevronRight, Eye, RefreshCw, Layers, Sparkles, Map, LayoutGrid, Trash2 } from "lucide-react";
import { Issue, IssueStatus, IssueCategory, getIssueImageUrl } from "../types";
import InteractiveMap from "./InteractiveMap";
import BMCPredictions from "./BMCPredictions";

interface BMCDashboardProps {
  issues: Issue[];
  onIssueUpdated: (updatedIssue: Issue) => void;
  onIssuesCleared?: () => void;
}

export default function BMCDashboard({ issues, onIssueUpdated, onIssuesCleared }: BMCDashboardProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [bmcViewMode, setBmcViewMode] = useState<"board" | "map" | "predictions">("board");
  const [selectedIssueId, setSelectedIssueId] = useState<string | null>(
    issues.length > 0 ? issues[0].id : null
  );
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [sortBy, setSortBy] = useState<"severity" | "newest" | "verifications">("severity");
  
  // BMC Action form state
  const [officerName, setOfficerName] = useState("BMC Ward G/South Representative");
  const [statusInput, setStatusInput] = useState<IssueStatus>(IssueStatus.IN_PROGRESS);
  const [remarksInput, setRemarksInput] = useState("");
  const [isUpdating, setIsUpdating] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isWipingPhotos, setIsWipingPhotos] = useState(false);
  const [successMessage, setSuccessMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");

  const handleDeleteUploadedIssues = async () => {
    const confirmWipe = window.confirm(
      "Do you want to delete all problems from the issues portal?\n\nThis will completely empty the active issues list and BMC dashboard."
    );
    if (!confirmWipe) return;

    setIsDeleting(true);
    setSuccessMessage("");
    setErrorMessage("");
    try {
      const response = await fetch("/api/issues", {
        method: "DELETE",
      });

      if (!response.ok) {
        throw new Error("Failed to delete issues from server.");
      }

      const result = await response.json();
      if (onIssuesCleared) {
        onIssuesCleared();
      }
      setSuccessMessage("Database Cleared! All problems have been successfully deleted from the portal.");
    } catch (err: any) {
      console.error(err);
      setErrorMessage(err.message || "An unexpected error occurred while deleting.");
    } finally {
      setIsDeleting(false);
    }
  };

  const handleDeleteUploadedPhotos = async () => {
    const confirmWipe = window.confirm(
      "Do you want to delete all photos from the issues portal?\n\nThis will remove photos from all active issues, keeping the issues intact."
    );
    if (!confirmWipe) return;

    setIsWipingPhotos(true);
    setSuccessMessage("");
    setErrorMessage("");
    try {
      const response = await fetch("/api/issues/photos", {
        method: "DELETE",
      });

      if (!response.ok) {
        throw new Error("Failed to delete photos from server.");
      }

      const result = await response.json();
      if (onIssuesCleared) {
        onIssuesCleared();
      }
      setSuccessMessage("Photo Cleanup Complete! All photos have been successfully deleted from the portal.");
    } catch (err: any) {
      console.error(err);
      setErrorMessage(err.message || "An unexpected error occurred while deleting photos.");
    } finally {
      setIsWipingPhotos(false);
    }
  };

  const activeIssue = issues.find(i => i.id === selectedIssueId) || issues[0];

  // Stats calculation
  const totalIssues = issues.length;
  const pendingCount = issues.filter(i => i.status === IssueStatus.REPORTED).length;
  const inProgressCount = issues.filter(i => i.status === IssueStatus.IN_PROGRESS).length;
  const resolvedCount = issues.filter(i => i.status === IssueStatus.RESOLVED).length;
  const resolutionRate = totalIssues > 0 ? Math.round((resolvedCount / totalIssues) * 100) : 0;

  // Filter issues based on search
  const filteredIssues = issues.filter(i => 
    i.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
    i.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
    i.reportedBy.toLowerCase().includes(searchTerm.toLowerCase())
  );

  // Sort helper
  const sortIssues = (a: Issue, b: Issue) => {
    if (sortBy === "severity") {
      const severityWeight = { "High": 3, "Medium": 2, "Low": 1 };
      const weightA = severityWeight[a.severity] || 0;
      const weightB = severityWeight[b.severity] || 0;
      return weightB - weightA; // High to Low
    }
    if (sortBy === "newest") {
      return new Date(b.reportedAt).getTime() - new Date(a.reportedAt).getTime();
    }
    if (sortBy === "verifications") {
      return b.verificationCount - a.verificationCount;
    }
    return 0;
  };

  const filteredAndSortedIssues = [...filteredIssues].sort(sortIssues);

  const handleBMCUpdateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeIssue) return;
    
    setIsUpdating(true);
    setErrorMessage("");
    setSuccessMessage("");

    try {
      const response = await fetch(`/api/issues/${activeIssue.id}/bmc-update`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: statusInput,
          officialNotes: remarksInput || `Status updated to ${statusInput} by BMC.`,
          officerName
        })
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || "Failed to submit BMC municipal update.");
      }

      const updated = await response.json();
      onIssueUpdated(updated);
      setSuccessMessage(`Municipal Action Logged! Issue status is now "${statusInput}".`);
      setRemarksInput("");
    } catch (err: any) {
      console.error(err);
      setErrorMessage(err.message || "An unexpected error occurred during status update.");
    } finally {
      setIsUpdating(false);
    }
  };

  const selectIssue = (issueId: string) => {
    setSelectedIssueId(issueId);
    setIsDrawerOpen(true);
    setSuccessMessage("");
    setErrorMessage("");
    const target = issues.find(i => i.id === issueId);
    if (target) {
      setStatusInput(target.status);
    }
  };

  const getStatusBadge = (status: IssueStatus) => {
    switch (status) {
      case IssueStatus.REPORTED:
        return <span className="px-2.5 py-1 text-xs font-bold bg-amber-100 text-amber-800 rounded-full border border-amber-200">Reported</span>;
      case IssueStatus.VERIFIED:
        return <span className="px-2.5 py-1 text-xs font-bold bg-blue-100 text-blue-800 rounded-full border border-blue-200">Verified</span>;
      case IssueStatus.IN_PROGRESS:
        return <span className="px-2.5 py-1 text-xs font-bold bg-indigo-100 text-indigo-800 rounded-full border border-indigo-200 animate-pulse">In Progress</span>;
      case IssueStatus.RESOLVED:
        return <span className="px-2.5 py-1 text-xs font-bold bg-emerald-100 text-emerald-800 rounded-full border border-emerald-200">Resolved</span>;
      default:
        return <span className="px-2.5 py-1 text-xs font-bold bg-rose-100 text-rose-800 rounded-full border border-rose-200">Flagged</span>;
    }
  };

  const getStatusBadgeSmall = (status: IssueStatus) => {
    switch (status) {
      case IssueStatus.REPORTED:
        return <span className="px-2 py-0.5 text-[8px] font-extrabold bg-amber-500 text-white rounded shadow-sm">Reported</span>;
      case IssueStatus.VERIFIED:
        return <span className="px-2 py-0.5 text-[8px] font-extrabold bg-blue-500 text-white rounded shadow-sm">Verified</span>;
      case IssueStatus.IN_PROGRESS:
        return <span className="px-2 py-0.5 text-[8px] font-extrabold bg-indigo-500 text-white rounded shadow-sm animate-pulse">In Progress</span>;
      case IssueStatus.RESOLVED:
        return <span className="px-2 py-0.5 text-[8px] font-extrabold bg-emerald-500 text-white rounded shadow-sm">Resolved</span>;
      default:
        return <span className="px-2 py-0.5 text-[8px] font-extrabold bg-rose-500 text-white rounded shadow-sm">Flagged</span>;
    }
  };

  return (
    <div className="space-y-6" id="bmc-municipal-dashboard">
      
      {/* 1. MUNICIPAL METRICS GRID */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-[24px] p-5 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block">Total Citizens' Logs</span>
            <span className="text-3xl font-extrabold text-slate-800 mt-1 block">{totalIssues}</span>
          </div>
          <div className="p-3 bg-slate-50 border border-slate-100 rounded-2xl text-slate-600">
            <Layers className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-[24px] p-5 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block">Open Concerns</span>
            <span className="text-3xl font-extrabold text-amber-600 mt-1 block">{pendingCount}</span>
          </div>
          <div className="p-3 bg-amber-50 border border-amber-100 rounded-2xl text-amber-600">
            <Clock className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-[24px] p-5 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block">Active Field Work</span>
            <span className="text-3xl font-extrabold text-indigo-600 mt-1 block">{inProgressCount}</span>
          </div>
          <div className="p-3 bg-indigo-50 border border-indigo-100 rounded-2xl text-indigo-600">
            <RefreshCw className="w-6 h-6 animate-spin-slow" />
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-[24px] p-5 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block">Municipal Resolutions</span>
            <span className="text-3xl font-extrabold text-emerald-600 mt-1 block">{resolvedCount}</span>
            <span className="text-[10px] text-emerald-600 font-bold block mt-0.5">{resolutionRate}% Resolution Rate</span>
          </div>
          <div className="p-3 bg-emerald-50 border border-emerald-100 rounded-2xl text-emerald-600">
            <CheckCircle2 className="w-6 h-6" />
          </div>
        </div>
      </div>

      {/* 2. KANBAN HEADER AND SEARCH FILTERS */}
      <div className="bg-white border border-slate-200 rounded-[24px] p-5 shadow-sm space-y-4">
        <div className="flex flex-col md:flex-row justify-between md:items-center gap-4">
          <div className="space-y-1">
            <h3 className="text-md font-bold text-slate-800 font-sans tracking-tight">BMC Control Board</h3>
            <p className="text-xs text-slate-500">Track and manage citizen-reported complaints using spatial mapping or category columns.</p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* View Mode Switcher */}
            <div className="flex items-center gap-1 p-1 bg-slate-150 rounded-xl border border-slate-200">
              <button
                onClick={() => setBmcViewMode("board")}
                className={`flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  bmcViewMode === "board"
                    ? "bg-white text-indigo-750 shadow-xs border border-slate-200 font-extrabold"
                    : "text-slate-500 hover:text-slate-850 hover:bg-white/40"
                }`}
              >
                <LayoutGrid className="w-3.5 h-3.5" />
                <span>Board View</span>
              </button>
              <button
                onClick={() => setBmcViewMode("map")}
                className={`flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  bmcViewMode === "map"
                    ? "bg-white text-indigo-750 shadow-xs border border-slate-200 font-extrabold"
                    : "text-slate-500 hover:text-slate-850 hover:bg-white/40"
                }`}
              >
                <Map className="w-3.5 h-3.5" />
                <span>Geospatial Map Tracker</span>
              </button>
              <button
                onClick={() => setBmcViewMode("predictions")}
                className={`flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  bmcViewMode === "predictions"
                    ? "bg-white text-indigo-750 shadow-xs border border-slate-200 font-extrabold"
                    : "text-slate-500 hover:text-slate-850 hover:bg-white/40"
                }`}
              >
                <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
                <span>AI Prediction System</span>
              </button>
            </div>

            {/* Sort Selector */}
            <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-xl">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Sort Photos:</span>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as any)}
                className="bg-transparent border-none text-xs font-extrabold text-slate-700 focus:ring-0 cursor-pointer outline-none p-0 pr-6"
              >
                <option value="severity">🚨 Severity (High → Low)</option>
                <option value="newest">📅 Date (Newest First)</option>
                <option value="verifications">👍 Sign-offs (Most First)</option>
              </select>
            </div>

            {/* Delete All Photos Button */}
            <button
              onClick={handleDeleteUploadedPhotos}
              disabled={isWipingPhotos}
              className="flex items-center justify-center gap-1.5 px-4 py-2.5 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 text-indigo-750 hover:text-indigo-850 rounded-xl text-xs font-extrabold transition-all shrink-0 cursor-pointer disabled:opacity-50 shadow-sm"
              title="Delete all photos from the entire issues portal while keeping the problems intact"
              id="delete-all-photos-btn"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>{isWipingPhotos ? "Deleting Photos..." : "Delete All Photos"}</span>
            </button>

            {/* Delete All Problems Button */}
            <button
              onClick={handleDeleteUploadedIssues}
              disabled={isDeleting}
              className="flex items-center justify-center gap-1.5 px-4 py-2.5 bg-rose-50 hover:bg-rose-100 border border-rose-250 text-rose-700 hover:text-rose-800 rounded-xl text-xs font-extrabold transition-all shrink-0 cursor-pointer disabled:opacity-50 shadow-sm"
              title="Delete all problems from the entire portal to make the list completely empty"
              id="delete-all-issues-btn"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>{isDeleting ? "Wiping Database..." : "Delete All Problems"}</span>
            </button>

            <div className="relative w-full md:w-80 shrink-0">
              <Search className="absolute left-3.5 top-3 w-4 h-4 text-slate-400" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search issues by name, description, or citizen..."
                className="w-full bg-slate-50 border border-slate-200 focus:border-indigo-600 focus:ring-1 focus:ring-indigo-600 rounded-xl pl-10 pr-4 py-2 text-xs text-slate-800 transition outline-none"
              />
            </div>
          </div>
        </div>
      </div>

      {/* 3. DYNAMIC VIEWPORT (KANBAN vs MAP vs PREDICTIONS) */}
      {bmcViewMode === "predictions" ? (
        <BMCPredictions issuesCount={issues.length} />
      ) : bmcViewMode === "map" ? (
        <div className="bg-white border border-slate-200 rounded-[32px] p-4 shadow-sm h-[600px] relative overflow-hidden" id="bmc-spatial-tracker">
          <div className="absolute top-6 left-6 z-10 bg-slate-900/90 backdrop-blur-md text-white px-3 py-1.5 rounded-xl text-[10px] font-extrabold uppercase tracking-widest flex items-center gap-1.5 shadow-lg border border-slate-800">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span>BMC Real-time Spatial Patrol</span>
          </div>
          <InteractiveMap
            issues={issues}
            selectedIssue={issues.find(i => i.id === selectedIssueId) || null}
            onSelectIssue={(issue) => {
              selectIssue(issue.id);
            }}
            onSelectLocation={() => {}}
            selectedNewLocation={null}
            categoryFilter=""
            statusFilter=""
          />
        </div>
      ) : (
        /* 3. COLUMNWISE KANBAN BOARD */
        <div className="w-full flex gap-5 overflow-x-auto pb-6 pt-1 snap-x" id="kanban-category-board">
          {[
            {
              id: "roads",
              title: "Roads & Potholes",
              categories: [IssueCategory.POTHOLE],
              dotColor: "bg-indigo-500",
              bgLight: "bg-indigo-50/20"
            },
            {
              id: "water",
              title: "Water & Sewage",
              categories: [IssueCategory.WATER_LEAKAGE],
              dotColor: "bg-blue-500",
              bgLight: "bg-blue-50/20"
            },
            {
              id: "flooding",
              title: "Flooding & Waterlogging",
              categories: [IssueCategory.FLOODING_DRAINAGE],
              dotColor: "bg-cyan-500",
              bgLight: "bg-cyan-50/20"
            },
            {
              id: "electricity",
              title: "Streetlights & Electricity",
              categories: [IssueCategory.STREETLIGHT],
              dotColor: "bg-amber-500",
              bgLight: "bg-amber-50/20"
            },
            {
              id: "sanitation",
              title: "Waste & Sanitation",
              categories: [IssueCategory.WASTE_MANAGEMENT],
              dotColor: "bg-emerald-500",
              bgLight: "bg-emerald-50/20"
            },
            {
              id: "illegal",
              title: "Illegal Construction",
              categories: [IssueCategory.ILLEGAL_CONSTRUCTION],
              dotColor: "bg-orange-500",
              bgLight: "bg-orange-50/20"
            },
            {
              id: "noise",
              title: "Noise & Encroachments",
              categories: [IssueCategory.NOISE_ENCROACHMENTS],
              dotColor: "bg-fuchsia-500",
              bgLight: "bg-fuchsia-50/20"
            },
            {
              id: "trees",
              title: "Dangerous Trees & Foliage",
              categories: [IssueCategory.TREE_FALLING],
              dotColor: "bg-lime-500",
              bgLight: "bg-lime-50/20"
            },
            {
              id: "air",
              title: "Air Quality & Construction Dust",
              categories: [IssueCategory.AIR_QUALITY],
              dotColor: "bg-sky-500",
              bgLight: "bg-sky-50/20"
            },
            {
              id: "parks",
              title: "Parks & Public Spaces",
              categories: [IssueCategory.PUBLIC_INFRASTUCTURE],
              dotColor: "bg-teal-500",
              bgLight: "bg-teal-50/20"
            },
            {
              id: "traffic",
              title: "Traffic & Road Safety",
              categories: [IssueCategory.TRAFFIC_SAFETY],
              dotColor: "bg-rose-500",
              bgLight: "bg-rose-50/20"
            },
            {
              id: "others",
              title: "Other Local Issues",
              categories: [IssueCategory.OTHER],
              dotColor: "bg-slate-500",
              bgLight: "bg-slate-50/20"
            }
          ].map((col) => {
            const colIssues = filteredAndSortedIssues.filter(i => col.categories.includes(i.category));
            return (
              <div
                key={col.id}
                className="flex-1 min-w-[290px] md:min-w-[310px] max-w-[340px] bg-slate-50/50 border border-slate-200 rounded-[24px] p-4 flex flex-col h-[560px] snap-start shrink-0"
              >
                {/* Column Header */}
                <div className="flex items-center justify-between pb-3 mb-3 border-b border-slate-150">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className={`w-2.5 h-2.5 rounded-full ${col.dotColor} shrink-0`} />
                    <h4 className="text-xs font-black text-slate-700 uppercase tracking-wider truncate">{col.title}</h4>
                  </div>
                  <span className="bg-slate-200/70 text-slate-700 text-[10px] font-black px-2.5 py-0.5 rounded-full font-mono">
                    {colIssues.length}
                  </span>
                </div>

                {/* Scrollable Issue list inside this column */}
                <div className="flex-1 overflow-y-auto space-y-3 pr-1 custom-scrollbar">
                  {colIssues.length === 0 ? (
                    <div className="h-full flex flex-col items-center justify-center text-center p-6 text-slate-400">
                      <CheckCircle2 className="w-8 h-8 text-slate-300 mb-2" />
                      <p className="text-[11px] font-bold">No issues logged</p>
                      <p className="text-[9px] text-slate-400 mt-0.5">All clear in this category</p>
                    </div>
                  ) : (
                     colIssues.map((issue) => {
                       const isSelected = selectedIssueId === issue.id;
                       return (
                         <motion.div
                           key={issue.id}
                           initial={{ opacity: 0, y: 10 }}
                           animate={{ opacity: 1, y: 0 }}
                           transition={{ duration: 0.22 }}
                           onClick={() => selectIssue(issue.id)}
                           className={`p-3 rounded-2xl border text-left cursor-pointer transition-all duration-300 flex flex-col gap-2.5 bg-white shadow-sm hover:shadow-md ${
                             isSelected
                               ? "border-indigo-600 ring-2 ring-indigo-100"
                               : "border-slate-150 hover:border-slate-350"
                           }`}
                         >
                           {/* Thumbnail of upload */}
                           <div className="relative rounded-xl overflow-hidden aspect-video bg-slate-50 flex items-center justify-center border border-slate-150 shrink-0">
                             <MapPin className="w-5 h-5 text-indigo-400 absolute opacity-70" /> <img
                               src={getIssueImageUrl(issue.imageUrl, issue.category)}
                               onError={(e) => { e.currentTarget.style.display = 'none'; }}
                               alt="Incident upload"
                               className={`w-full h-full object-cover ${getIssueImageUrl(issue.imageUrl, issue.category) ? "relative z-10" : "hidden"}`}
                               referrerPolicy="no-referrer"
                             />
                             <div className="absolute top-2 right-2 bg-slate-900/75 backdrop-blur-xs text-white px-2 py-0.5 rounded text-[8px] font-extrabold uppercase tracking-widest font-mono">
                               {issue.severity}
                             </div>
                             <div className="absolute bottom-2 left-2">
                               {getStatusBadgeSmall(issue.status)}
                             </div>
                           </div>

                           {/* Title and details */}
                           <div className="space-y-1">
                             <h5 className="text-[11px] font-black text-slate-800 line-clamp-1 leading-snug">{issue.title}</h5>
                             <p className="text-[10px] text-slate-500 line-clamp-2 leading-relaxed">{issue.description}</p>
                           </div>

                           {/* Footer info: Author, date */}
                           <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-[9px] font-mono text-slate-400">
                             <span className="truncate max-w-[130px] font-semibold">{issue.reportedBy}</span>
                             <span>
                               {new Date(issue.reportedAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                             </span>
                           </div>
                         </motion.div>
                       );
                     })
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* 4. SLIDE-OVER DRAWER FOR DEEP MUNICIPAL INSPECTION & ACTION */}
      {isDrawerOpen && activeIssue && (
        <div className="fixed inset-0 z-50 overflow-hidden" aria-labelledby="slide-over-title" role="dialog" aria-modal="true">
          <div className="absolute inset-0 overflow-hidden">
            {/* Backdrop Overlay */}
            <div
              className="absolute inset-0 bg-slate-900/60 backdrop-blur-xs transition-opacity duration-300 cursor-pointer"
              onClick={() => setIsDrawerOpen(false)}
            />

            <div className="pointer-events-none fixed inset-y-0 right-0 flex max-w-full pl-10">
              <div className="pointer-events-auto w-screen max-w-lg md:max-w-xl bg-white shadow-2xl flex flex-col h-full border-l border-slate-200 animate-slide-over">
                {/* Drawer Header */}
                <div className="px-6 py-5 border-b border-slate-150 flex items-center justify-between bg-slate-50 shrink-0">
                  <div className="flex items-center gap-2">
                    <span className="p-1.5 bg-indigo-50 text-indigo-600 rounded-lg">
                      <Landmark className="w-4 h-4" />
                    </span>
                    <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                      Municipal Action Desk
                    </h3>
                  </div>
                  <button
                    onClick={() => setIsDrawerOpen(false)}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-200/50 transition cursor-pointer font-bold text-xs flex items-center gap-1"
                  >
                    <span>Close Desk</span>
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>

                {/* Drawer Scrollable Content */}
                <div className="flex-1 overflow-y-auto p-6 space-y-6">
                  {/* Title & Category info */}
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-extrabold text-indigo-600 uppercase tracking-wider font-mono">
                        {activeIssue.category}
                      </span>
                      <span className="text-[9px] bg-indigo-50 border border-indigo-100 text-indigo-700 px-2 py-0.5 rounded-lg font-bold font-mono">
                        ID: {activeIssue.id}
                      </span>
                    </div>
                    <h2 className="text-lg font-black text-slate-800 tracking-tight mt-2 leading-snug">
                      {activeIssue.title}
                    </h2>
                    <div className="mt-2.5 flex items-center gap-2">
                      <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Current Status:</span>
                      {getStatusBadge(activeIssue.status)}
                    </div>
                  </div>

                  {/* Geotag & Photo evidence */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">Citizen Evidence Photo</span>
                      <div className="rounded-xl overflow-hidden border border-slate-200 aspect-video bg-slate-900 shadow-sm flex items-center justify-center relative group">
                        <div className="absolute inset-0 flex flex-col items-center justify-center text-slate-400 p-4">
                          <AlertTriangle className="w-10 h-10 text-amber-500 mb-1.5" />
                          <span className="text-[10px] font-mono font-bold tracking-wider uppercase text-slate-400">No Photo Evidence Attached</span>
                        </div> <img
                          onError={(e) => { e.currentTarget.style.display = 'none'; }}
                          src={getIssueImageUrl(activeIssue.imageUrl, activeIssue.category)}
                          alt="Evidence"
                          className={`w-full h-full object-cover transition duration-300 group-hover:scale-105 ${getIssueImageUrl(activeIssue.imageUrl, activeIssue.category) ? "relative z-10" : "hidden"}`}
                          referrerPolicy="no-referrer"
                        />
                        <div className="absolute top-2 right-2 bg-slate-900/70 backdrop-blur-sm text-white px-2 py-0.5 rounded text-[8px] font-bold uppercase tracking-wider flex items-center gap-1">
                          <ShieldCheck className="w-3 h-3 text-emerald-400" />
                          <span>Mumbai Geotagged</span>
                        </div>

                        {/* Delete photo button overlay */}
                        {activeIssue.imageUrl && (
                          <button
                            onClick={async () => {
                              const confirmDelete = window.confirm("Are you sure you want to delete the photo of this issue?\n\nThis will remove the photo and restore the default category illustration.");
                              if (!confirmDelete) return;
                              try {
                                const response = await fetch(`/api/issues/${activeIssue.id}/photo`, {
                                  method: "DELETE"
                                });
                                if (!response.ok) {
                                  throw new Error("Failed to delete photo.");
                                }
                                const data = await response.json();
                                onIssueUpdated(data.issue);
                                alert("Photo deleted successfully!");
                              } catch (err: any) {
                                alert("Error deleting photo: " + err.message);
                              }
                            }}
                            className="absolute bottom-2 left-2 z-10 p-1.5 bg-rose-50/95 hover:bg-rose-100 text-rose-700 rounded-lg border border-rose-200 shadow-sm flex items-center gap-1 text-[9px] font-extrabold cursor-pointer transition"
                            title="Delete custom uploaded photo"
                          >
                            <Trash2 className="w-3 h-3" />
                            <span>Delete Photo</span>
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Geolocation metadata card */}
                    <div className="space-y-2 flex flex-col justify-between">
                      <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">Location Desk</span>
                      <div className="bg-slate-50 border border-slate-200 p-3.5 rounded-xl text-xs space-y-2 shadow-sm flex-1 flex flex-col justify-center">
                        <div className="flex items-center gap-1.5 font-bold text-slate-700">
                          <MapPin className="w-3.5 h-3.5 text-indigo-600" />
                          <span>Street & Neighborhood</span>
                        </div>
                        <p className="text-slate-850 font-bold text-xs">
                          {activeIssue.latitude === 19.022 && activeIssue.longitude === 72.842 
                            ? "Shivaji Park, Dadar West, Mumbai" 
                            : `${activeIssue.title.includes("Pothole") ? "Main Road" : "Street/Area"}, Mumbai`}
                        </p>
                        <div className="border-t border-slate-200/60 pt-2 font-mono text-[9px] text-slate-500">
                          <div className="flex justify-between">
                            <span>Lat: <span className="text-slate-700 font-bold">{activeIssue.latitude.toFixed(6)}</span></span>
                            <span>Lng: <span className="text-slate-700 font-bold">{activeIssue.longitude.toFixed(6)}</span></span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Citizen details card */}
                  <div className="bg-slate-50 border border-slate-200 p-3.5 rounded-xl text-xs flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-700 font-bold">
                      <User className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Citizen Reporter</div>
                      <p className="text-slate-800 font-bold text-xs">{activeIssue.reportedBy}</p>
                      <p className="text-[10px] text-indigo-600 font-mono mt-0.5">Community Sign-off: Auto Verified</p>
                    </div>
                  </div>

                  {/* Citizen description */}
                  <div className="bg-indigo-50/30 border border-indigo-100 rounded-xl p-4 text-xs space-y-1">
                    <span className="font-extrabold text-indigo-900 block">Citizen Description Notes:</span>
                    <p className="text-slate-700 leading-relaxed font-medium">{activeIssue.description}</p>
                    <div className="text-[9px] text-slate-400 font-mono pt-1">
                      Logged: {new Date(activeIssue.reportedAt).toLocaleString()}
                    </div>
                  </div>

                  {/* AI Resolution steps suggestion */}
                  {activeIssue.aiSuggestedPlan && (
                    <div className="p-4 bg-purple-50/50 border border-purple-100 rounded-xl space-y-1.5">
                      <div className="flex items-center gap-1.5 text-purple-700 font-bold text-xs">
                        <Sparkles className="w-4 h-4 text-purple-500 animate-pulse" />
                        <span>Gemini AI Recommended Resolution Steps</span>
                      </div>
                      <p className="text-xs text-slate-700 leading-relaxed font-medium">
                        {activeIssue.aiSuggestedPlan}
                      </p>
                    </div>
                  )}

                  {/* Official Resolution form */}
                  <div className="border-t border-slate-150 pt-5 space-y-4">
                    <div className="flex items-center gap-1.5">
                      <Landmark className="w-4 h-4 text-indigo-600" />
                      <span className="text-xs font-bold text-slate-800 uppercase tracking-wider">BMC Officer Desk Update</span>
                    </div>

                    {errorMessage && (
                      <div className="p-3 bg-rose-50 border border-rose-100 text-rose-600 text-xs rounded-xl font-medium">
                        {errorMessage}
                      </div>
                    )}

                    {successMessage && (
                      <div className="p-3 bg-emerald-50 border border-emerald-100 text-emerald-700 text-xs rounded-xl font-semibold">
                        {successMessage}
                      </div>
                    )}

                    <form onSubmit={handleBMCUpdateSubmit} className="space-y-4">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        {/* Status */}
                        <div className="space-y-1.5">
                          <label className="text-xs font-bold text-slate-500 block">Transition Status</label>
                          <select
                            value={statusInput}
                            onChange={(e) => setStatusInput(e.target.value as IssueStatus)}
                            className="w-full bg-slate-50 border border-slate-200 focus:border-indigo-600 focus:ring-1 focus:ring-indigo-600 rounded-xl px-3 py-2 text-xs font-bold text-slate-800 transition outline-none cursor-pointer"
                          >
                            <option value={IssueStatus.REPORTED}>Reported (Backlog)</option>
                            <option value={IssueStatus.VERIFIED}>Verified (Approved)</option>
                            <option value={IssueStatus.IN_PROGRESS}>In Progress (Work Order Dispatched)</option>
                            <option value={IssueStatus.RESOLVED}>Resolved (Completed)</option>
                            <option value={IssueStatus.FLAGGED}>Flagged (Fake / Spam)</option>
                          </select>
                        </div>

                        {/* Officer identity */}
                        <div className="space-y-1.5">
                          <label className="text-xs font-bold text-slate-500 block">Officer Identity</label>
                          <input
                            type="text"
                            value={officerName}
                            onChange={(e) => setOfficerName(e.target.value)}
                            className="w-full bg-slate-50 border border-slate-200 focus:border-indigo-600 focus:ring-1 focus:ring-indigo-600 rounded-xl px-3 py-2 text-xs font-medium text-slate-800 transition outline-none"
                            required
                          />
                        </div>
                      </div>

                      {/* Remarks */}
                      <div className="space-y-1.5">
                        <label className="text-xs font-bold text-slate-500 block">BMC Resolution Notes / Remarks</label>
                        <textarea
                          value={remarksInput}
                          onChange={(e) => setRemarksInput(e.target.value)}
                          placeholder="Write official ward update details, dispatched crew name..."
                          rows={2}
                          className="w-full bg-slate-50 border border-slate-200 focus:border-indigo-600 focus:ring-1 focus:ring-indigo-600 rounded-xl px-3 py-2 text-xs text-slate-800 transition outline-none resize-none"
                        />
                      </div>

                      <button
                        type="submit"
                        disabled={isUpdating}
                        className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-2.5 px-4 rounded-xl text-xs uppercase tracking-wider shadow-md hover:shadow-lg transition flex items-center justify-center gap-2 cursor-pointer disabled:opacity-45"
                      >
                        {isUpdating ? (
                          <>
                            <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                            <span>Saving Update...</span>
                          </>
                        ) : (
                          <>
                            <span>Submit Municipal Update</span>
                            <Send className="w-3.5 h-3.5" />
                          </>
                        )}
                      </button>
                    </form>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
      
    </div>
  );
}

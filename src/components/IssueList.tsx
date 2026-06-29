import React, { useState, useEffect } from "react";
import { motion } from "motion/react";
import { Search, Filter, ThumbsUp, AlertTriangle, Check, CheckCircle2, Clock, MapPin, Award, User, Sparkles, MessageSquare, Shield, Send, Loader2, Info, Trash2 } from "lucide-react";
import { Issue, IssueCategory, IssueStatus, getIssueImageUrl } from "../types";

interface IssueListProps {
  issues: Issue[];
  selectedIssue: Issue | null;
  onSelectIssue: (issue: Issue) => void;
  onIssueUpdated: (issue: Issue) => void;
  currentUserEmail: string;
  categoryFilter: string;
  setCategoryFilter: (cat: string) => void;
  statusFilter: string;
  setStatusFilter: (stat: string) => void;
}

export default function IssueList({
  issues,
  selectedIssue,
  onSelectIssue,
  onIssueUpdated,
  currentUserEmail,
  categoryFilter,
  setCategoryFilter,
  statusFilter,
  setStatusFilter,
}: IssueListProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [verificationComment, setVerificationComment] = useState("");
  const [resolutionNotes, setResolutionNotes] = useState("");
  const [isVerifying, setIsVerifying] = useState(false);
  const [isResolving, setIsResolving] = useState(false);
  const [isFlagging, setIsFlagging] = useState(false);
  const [activeTab, setActiveTab] = useState<"detail" | "activity">("detail");
  const [actionError, setActionError] = useState("");
  const [isDeletingPhoto, setIsDeletingPhoto] = useState(false);

  const handleDeletePhoto = async () => {
    if (!selectedIssue) return;
    const confirmDelete = window.confirm("Are you sure you want to delete the photo of this issue?\n\nThis will remove the photo and restore the default category illustration.");
    if (!confirmDelete) return;

    setIsDeletingPhoto(true);
    setActionError("");
    try {
      const response = await fetch(`/api/issues/${selectedIssue.id}/photo`, {
        method: "DELETE",
      });

      if (!response.ok) {
        const err = await response.json();
        setActionError(err.error || "Could not delete photo.");
        return;
      }

      const result = await response.json();
      onIssueUpdated(result.issue);
    } catch (err) {
      console.error(err);
      setActionError("A network error occurred while deleting the photo.");
    } finally {
      setIsDeletingPhoto(false);
    }
  };

  // Reset errors and fields when a new issue is selected
  useEffect(() => {
    setActionError("");
    setVerificationComment("");
    setResolutionNotes("");
  }, [selectedIssue]);

  // Filter issues based on criteria
  const filteredIssues = issues.filter((issue) => {
    const matchesSearch =
      issue.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      issue.description.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = !categoryFilter || issue.category === categoryFilter;
    const matchesStatus = !statusFilter || issue.status === statusFilter;
    return matchesSearch && matchesCategory && matchesStatus;
  });

  const handleVerify = async () => {
    if (!selectedIssue) return;
    setIsVerifying(true);
    setActionError("");
    try {
      const response = await fetch(`/api/issues/${selectedIssue.id}/verify`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: currentUserEmail,
          userName: currentUserEmail.split("@")[0],
          comment: verificationComment || "Verified this issue is present."
        }),
      });

      if (!response.ok) {
        const err = await response.json();
        setActionError(err.error || "Could not verify issue.");
        return;
      }

      const updated = await response.json();
      onIssueUpdated(updated);
      setVerificationComment("");
    } catch (err) {
      console.error(err);
      setActionError("A network error occurred while verifying.");
    } finally {
      setIsVerifying(false);
    }
  };

  const handleFlag = async () => {
    if (!selectedIssue) return;
    setIsFlagging(true);
    setActionError("");
    try {
      const response = await fetch(`/api/issues/${selectedIssue.id}/flag`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: currentUserEmail,
          userName: currentUserEmail.split("@")[0],
          comment: "Marked as duplicate/inappropriate."
        }),
      });

      if (!response.ok) {
        const err = await response.json();
        setActionError(err.error || "Could not flag issue.");
        return;
      }

      const updated = await response.json();
      onIssueUpdated(updated);
    } catch (err) {
      console.error(err);
      setActionError("A network error occurred while flagging.");
    } finally {
      setIsFlagging(false);
    }
  };

  const handleResolveSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedIssue || !resolutionNotes.trim()) return;
    setIsResolving(true);
    setActionError("");
    try {
      const response = await fetch(`/api/issues/${selectedIssue.id}/resolve`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          resolvedBy: currentUserEmail,
          notes: resolutionNotes,
        }),
      });

      if (!response.ok) {
        const err = await response.json();
        throw new Error(err.error || "Resolution failed.");
      }

      const updated = await response.json();
      onIssueUpdated(updated);
      setResolutionNotes("");
    } catch (err: any) {
      console.error(err);
      setActionError(err.message || "Could not submit resolution details.");
    } finally {
      setIsResolving(false);
    }
  };

  const getStatusStyle = (status: IssueStatus) => {
    switch (status) {
      case IssueStatus.REPORTED:
        return "bg-amber-50 text-amber-600 border-amber-200";
      case IssueStatus.VERIFIED:
        return "bg-sky-50 text-sky-600 border-sky-200";
      case IssueStatus.IN_PROGRESS:
        return "bg-indigo-50 text-indigo-600 border-indigo-200";
      case IssueStatus.RESOLVED:
        return "bg-emerald-50 text-emerald-600 border-emerald-200";
      case IssueStatus.FLAGGED:
        return "bg-rose-50 text-rose-600 border-rose-200";
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 h-full" id="issue-explorer-pane">
      {/* LEFT COLUMN: Search and Scrollable Issue List */}
      <div className="lg:col-span-5 flex flex-col space-y-4 h-full">
        {/* Filters and search box */}
        <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3 shadow-sm">
          <div className="relative">
            <Search className="absolute left-3.5 top-3 w-4 h-4 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search potholes, streetlights, leakages..."
              className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-10 pr-4 py-2.5 text-xs text-slate-850 placeholder-slate-400 focus:border-indigo-600 outline-none transition"
              id="search-issues-bar"
            />
          </div>

          <div className="flex gap-2">
            {/* Category Filter dropdown */}
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="flex-1 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-[11px] text-slate-700 focus:border-indigo-600 outline-none transition"
              id="category-filter-select"
            >
              <option value="">All Categories</option>
              {Object.values(IssueCategory).map((cat) => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </select>

            {/* Status Filter dropdown */}
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="flex-1 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-[11px] text-slate-700 focus:border-indigo-600 outline-none transition"
              id="status-filter-select"
            >
              <option value="">All Statuses</option>
              {Object.values(IssueStatus).map((stat) => (
                <option key={stat} value={stat}>{stat}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Scrollable Issue cards */}
        <div className="flex-1 overflow-y-auto space-y-3 pr-1 max-h-[500px] lg:max-h-[640px]" id="issues-scroll-container">
          {filteredIssues.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center text-slate-400">
              <AlertTriangle className="w-8 h-8 text-slate-300 mx-auto mb-2" />
              <p className="text-xs font-semibold">No issues matched the active filters.</p>
            </div>
          ) : (
            filteredIssues.map((issue) => {
              const isSelected = selectedIssue?.id === issue.id;
              return (
                <motion.div
                  key={issue.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.25 }}
                  onClick={() => onSelectIssue(issue)}
                  className={`p-4 rounded-2xl border text-left cursor-pointer transition-all duration-300 flex gap-4 ${
                    isSelected
                      ? "bg-indigo-50/50 border-indigo-200 shadow-sm"
                      : "bg-white hover:bg-slate-50/50 border-slate-200 hover:border-slate-300"
                  }`}
                  id={`issue-card-${issue.id}`}
                >
                  {/* Category Thumbnail Indicator */}
                  <div className="w-16 h-16 rounded-xl overflow-hidden bg-slate-50 border border-slate-200 shrink-0 relative flex items-center justify-center">
                    <div className="absolute inset-0 flex items-center justify-center bg-gradient-to-br from-indigo-50 to-indigo-100 text-indigo-500">
                      <MapPin className="w-5 h-5" />
                    </div>
                    {getIssueImageUrl(issue.imageUrl, issue.category) && (
                      <img
                        src={getIssueImageUrl(issue.imageUrl, issue.category)}
                        alt={issue.title}
                        className="w-full h-full object-cover absolute inset-0 z-10"
                        referrerPolicy="no-referrer"
                        onError={(e) => {
                          e.currentTarget.style.display = 'none';
                        }}
                      />
                    )}
                    {issue.severity === "High" && (
                      <span className="absolute top-1 right-1 px-1.5 py-0.5 bg-rose-600 text-[8px] font-bold text-white rounded-md tracking-wider z-20">
                        CRITICAL
                      </span>
                    )}
                  </div>

                  {/* Text Details */}
                  <div className="flex-1 min-w-0 space-y-1.5">
                    <div className="flex justify-between items-start gap-2">
                      <span className="text-[10px] font-mono font-bold text-slate-400">{issue.category}</span>
                      <span className={`px-2 py-0.5 rounded-full text-[9px] font-bold border ${getStatusStyle(issue.status)}`}>
                        {issue.status}
                      </span>
                    </div>

                    <h4 className="text-sm font-bold font-sans text-slate-800 truncate group-hover:text-indigo-600">
                      {issue.title}
                    </h4>

                    <p className="text-xs text-slate-500 line-clamp-1">
                      {issue.description}
                    </p>

                    <div className="flex items-center gap-4 text-[10px] font-mono text-slate-400">
                      <span className="flex items-center gap-1">
                        <ThumbsUp className="w-3 h-3 text-slate-400" />
                        {issue.verificationCount} Sign-offs
                      </span>
                      <span>•</span>
                      <span>{new Date(issue.reportedAt).toLocaleDateString()}</span>
                    </div>
                  </div>
                </motion.div>
              );
            })
          )}
        </div>
      </div>

      {/* RIGHT COLUMN: Issue Detail Inspect & Action Board */}
      <div className="lg:col-span-7 h-full">
        {selectedIssue ? (
          <div className="bg-white border border-slate-200 rounded-[24px] overflow-hidden shadow-sm flex flex-col h-full" id="issue-inspect-panel">
            {/* Header / Hero Banner of selected issue */}
            <div className="relative h-44 bg-slate-900 w-full overflow-hidden flex items-center justify-center">
              {/* Fallback layout that is always rendered in the background */}
              <div className="absolute inset-0 flex flex-col items-center justify-center bg-gradient-to-b from-slate-800 to-slate-950 p-4 text-slate-400">
                <AlertTriangle className="w-10 h-10 text-amber-400 mb-1.5" />
                <span className="text-[10px] font-mono font-bold tracking-wider uppercase text-slate-400">No Photo Evidence Attached</span>
                <div className="absolute inset-0 bg-gradient-to-t from-slate-900/80 via-slate-900/30 to-transparent"></div>
              </div>

              {getIssueImageUrl(selectedIssue.imageUrl, selectedIssue.category) && (
                <>
                  <img
                    src={getIssueImageUrl(selectedIssue.imageUrl, selectedIssue.category)}
                    alt={selectedIssue.title}
                    className="w-full h-full object-cover opacity-90 absolute inset-0 z-10"
                    referrerPolicy="no-referrer"
                    onError={(e) => {
                      e.currentTarget.style.display = 'none';
                    }}
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-900/80 via-slate-900/30 to-transparent z-15"></div>
                </>
              )}
              
              {/* Delete Photo Button overlay */}
              {selectedIssue.imageUrl && (
                <button
                  onClick={handleDeletePhoto}
                  disabled={isDeletingPhoto}
                  className="absolute top-4 right-4 z-10 p-2 bg-rose-50/95 hover:bg-rose-100 text-rose-700 rounded-xl border border-rose-200 shadow-sm flex items-center gap-1.5 text-[10px] font-extrabold cursor-pointer transition disabled:opacity-50"
                  title="Delete/remove custom uploaded photo"
                >
                  <Trash2 className="w-3 h-3" />
                  <span>{isDeletingPhoto ? "Removing..." : "Delete Photo"}</span>
                </button>
              )}
              
              <div className="absolute bottom-4 left-5 right-5 space-y-1.5">
                <div className="flex justify-between items-center">
                  <span className="px-2.5 py-0.5 bg-slate-900/90 border border-slate-850 text-[10px] font-mono text-slate-200 rounded-lg">
                    {selectedIssue.category}
                  </span>
                  <span className={`px-3 py-1 border rounded-full text-xs font-extrabold ${getStatusStyle(selectedIssue.status)}`}>
                    {selectedIssue.status}
                  </span>
                </div>
                <h3 className="text-base font-extrabold text-white leading-tight">
                  {selectedIssue.title}
                </h3>
              </div>
            </div>

            {/* Inspector Tabs */}
            <div className="flex border-b border-slate-200 px-5 bg-slate-50">
              <button
                onClick={() => setActiveTab("detail")}
                className={`py-3 px-4 text-xs font-bold transition-all border-b-2 cursor-pointer ${
                  activeTab === "detail"
                    ? "border-indigo-600 text-indigo-600"
                    : "border-transparent text-slate-500 hover:text-slate-800"
                }`}
              >
                Overview & AI Plan
              </button>
              <button
                onClick={() => setActiveTab("activity")}
                className={`py-3 px-4 text-xs font-bold transition-all border-b-2 cursor-pointer ${
                  activeTab === "activity"
                    ? "border-indigo-600 text-indigo-600"
                    : "border-transparent text-slate-500 hover:text-slate-800"
                }`}
              >
                Timeline & Activity ({selectedIssue.verifications.length})
              </button>
            </div>

            {/* Scrollable Details Body */}
            <div className="p-6 overflow-y-auto space-y-6 max-h-[380px] lg:max-h-[500px]" id="selected-issue-inspect-scroll">
              {activeTab === "detail" ? (
                <>
                  {/* Issue Description block */}
                  <div className="space-y-2">
                    <h5 className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Citizen Problem Report</h5>
                    <p className="text-xs text-slate-600 leading-relaxed font-sans bg-slate-50 p-3.5 rounded-2xl border border-slate-200/80">
                      {selectedIssue.description}
                    </p>
                  </div>

                  {/* Metadata coordinates and original owner */}
                  <div className="grid grid-cols-2 gap-4 text-xs font-sans bg-slate-50 p-4 rounded-2xl border border-slate-200">
                    <div>
                      <span className="text-slate-400 block text-[10px] font-bold uppercase">Reported By</span>
                      <span className="text-slate-700 font-medium break-all flex items-center gap-1.5 mt-1">
                        <User className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        {selectedIssue.reportedBy}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[10px] font-bold uppercase">Coordinates</span>
                      <span className="text-slate-700 font-mono flex items-center gap-1.5 mt-1">
                        <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        {selectedIssue.latitude.toFixed(4)}, {selectedIssue.longitude.toFixed(4)}
                      </span>
                    </div>
                  </div>

                  {/* AI Suggested Plan from Gemini SDK */}
                  {selectedIssue.aiSuggestedPlan && (
                    <div className="p-5 bg-gradient-to-r from-purple-50 to-indigo-50 rounded-2xl border border-indigo-100 relative overflow-hidden text-slate-700">
                      <div className="absolute top-0 right-0 w-32 h-32 bg-purple-500/5 rounded-full blur-3xl pointer-events-none"></div>
                      <div className="flex items-center gap-2 mb-2 text-indigo-600 font-bold text-xs">
                        <Sparkles className="w-4 h-4 text-indigo-500 animate-pulse" />
                        <span>GEMINI AI PROPOSED RESOLUTION STEPS</span>
                        {selectedIssue.aiCategorizationConfidence && (
                          <span className="ml-auto text-[9px] font-mono bg-purple-100/80 px-2 py-0.5 rounded-lg border border-purple-200 text-purple-700 font-bold">
                            Confidence: {(selectedIssue.aiCategorizationConfidence * 100).toFixed(0)}%
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-650 leading-relaxed font-sans font-medium">
                        {selectedIssue.aiSuggestedPlan}
                      </p>
                    </div>
                  )}

                  {/* Resolution Notes (If Resolved) */}
                  {selectedIssue.status === IssueStatus.RESOLVED && selectedIssue.resolution && (
                    <div className="p-5 bg-emerald-50 rounded-2xl border border-emerald-100 space-y-2">
                      <div className="flex items-center gap-2 text-emerald-600 font-bold text-xs">
                        <CheckCircle2 className="w-4.5 h-4.5 text-emerald-500" />
                        <span>ISSUE OFFICIALLY RESOLVED</span>
                      </div>
                      <p className="text-xs text-slate-700 leading-relaxed">
                        <strong>Resolution Notes:</strong> {selectedIssue.resolution.notes}
                      </p>
                      <div className="text-[10px] text-emerald-600 font-mono flex justify-between pt-1">
                        <span>Resolved by: {selectedIssue.resolution.resolvedBy}</span>
                        <span>{new Date(selectedIssue.resolution.timestamp).toLocaleString()}</span>
                      </div>
                    </div>
                  )}

                  {/* Interaction Action Blocks: Upvote / Flag / Resolve inputs */}
                  {selectedIssue.status !== IssueStatus.RESOLVED && (
                    <div className="border-t border-slate-200 pt-6 space-y-5">
                      <h5 className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Take Community Action</h5>
                      
                      {actionError && (
                        <div className="p-3 bg-rose-50 border border-rose-100 text-rose-600 text-xs rounded-xl font-medium animate-pulse flex items-center gap-2">
                          <AlertTriangle className="w-4 h-4 text-rose-550 shrink-0" />
                          <span>{actionError}</span>
                        </div>
                      )}
                      
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {/* Upvote Verification section */}
                        <div className="bg-slate-50 border border-slate-200 p-4 rounded-2xl space-y-3">
                          <div className="flex justify-between items-center">
                            <span className="text-xs font-bold text-slate-700">Sign-off / Verify</span>
                            <span className="text-[9px] text-indigo-600 font-mono font-bold uppercase tracking-wide bg-indigo-50 px-2 py-0.5 rounded-lg border border-indigo-100">+15 pts</span>
                          </div>
                          <p className="text-[10px] text-slate-500 leading-relaxed">
                            Have you personally witnessed this issue? Confirming helps expedite city or group resolution!
                          </p>
                          <div className="flex gap-1.5">
                            <input
                              type="text"
                              value={verificationComment}
                              onChange={(e) => setVerificationComment(e.target.value)}
                              placeholder="Optional comment..."
                              className="flex-1 bg-white border border-slate-200 rounded-xl px-3 py-1.5 text-xs text-slate-800 placeholder-slate-400 outline-none focus:border-indigo-500"
                            />
                            <button
                              onClick={handleVerify}
                              disabled={isVerifying}
                              className="bg-indigo-600 text-white p-2 rounded-xl hover:bg-indigo-700 transition disabled:opacity-40 shrink-0 cursor-pointer"
                            >
                              {isVerifying ? <Loader2 className="w-4 h-4 animate-spin" /> : <ThumbsUp className="w-4 h-4" />}
                            </button>
                          </div>
                        </div>

                        {/* Submit Resolution section */}
                        <div className="bg-slate-50 border border-slate-200 p-4 rounded-2xl space-y-3">
                          <div className="flex justify-between items-center">
                            <span className="text-xs font-bold text-slate-700">Submit Resolution</span>
                            <span className="text-[9px] text-emerald-600 font-mono font-bold uppercase tracking-wide bg-emerald-50 px-2 py-0.5 rounded-lg border border-emerald-100">+150 pts</span>
                          </div>
                          <p className="text-[10px] text-slate-500 leading-relaxed">
                            Did you or a volunteer group fix this problem? Submit resolution updates for validation!
                          </p>
                          <div className="flex gap-1.5">
                            <input
                              type="text"
                              value={resolutionNotes}
                              onChange={(e) => setResolutionNotes(e.target.value)}
                              placeholder="How did you resolve this?"
                              className="flex-1 bg-white border border-slate-200 rounded-xl px-3 py-1.5 text-xs text-slate-800 placeholder-slate-400 outline-none focus:border-indigo-500"
                            />
                            <button
                              onClick={handleResolveSubmit}
                              disabled={isResolving || !resolutionNotes.trim()}
                              className="bg-emerald-650 text-white px-3.5 rounded-xl hover:bg-emerald-700 font-bold text-xs transition disabled:opacity-40 shrink-0 cursor-pointer"
                            >
                              {isResolving ? <Loader2 className="w-4 h-4 animate-spin" /> : "Resolve"}
                            </button>
                          </div>
                        </div>
                      </div>

                      {/* Flagging trigger */}
                      <div className="flex justify-end pt-2">
                        <button
                          onClick={handleFlag}
                          disabled={isFlagging}
                          className="text-[10px] text-rose-600 border border-rose-200 hover:bg-rose-50 px-3 py-1.5 rounded-lg flex items-center gap-1 transition font-medium cursor-pointer"
                        >
                          <AlertTriangle className="w-3.5 h-3.5" />
                          <span>Flag duplicate or fake report</span>
                        </button>
                      </div>
                    </div>
                  )}
                </>
              ) : (
                /* Activity Logs tab containing timeline */
                <div className="space-y-4">
                  <div className="relative pl-6 border-l-2 border-slate-200 space-y-6">
                    {/* Event: Resolved */}
                    {selectedIssue.status === IssueStatus.RESOLVED && selectedIssue.resolution && (
                      <div className="relative">
                        <div className="absolute -left-[31px] top-0.5 p-1 bg-emerald-500 border-4 border-white rounded-full text-white">
                          <Check className="w-3 h-3" />
                        </div>
                        <div className="space-y-1">
                          <span className="text-xs font-bold text-emerald-600">Issue Solved & Archived</span>
                          <p className="text-xs text-slate-600">
                            {selectedIssue.resolution.notes}
                          </p>
                          <span className="text-[10px] font-mono text-slate-400">
                            {new Date(selectedIssue.resolution.timestamp).toLocaleString()} • Resolved by {selectedIssue.resolution.resolvedBy}
                          </span>
                        </div>
                      </div>
                    )}

                    {/* Event: Work In Progress / Verified */}
                    {selectedIssue.verificationCount >= 4 && (
                      <div className="relative">
                        <div className="absolute -left-[27px] top-0.5 w-3 h-3 bg-sky-500 border-2 border-white rounded-full"></div>
                        <div className="space-y-1">
                          <span className="text-xs font-bold text-sky-600">Promoted to Verified Status</span>
                          <p className="text-xs text-slate-500">
                            The community has validated this infrastructure issue. Logged on dispatch boards.
                          </p>
                          <span className="text-[10px] font-mono text-slate-400">
                            Community Consensus Threshold reached.
                          </span>
                        </div>
                      </div>
                    )}

                    {/* User verification updates */}
                    {selectedIssue.verifications.map((v, idx) => (
                      <div key={idx} className="relative">
                        <div className={`absolute -left-[27px] top-0.5 w-3 h-3 border-2 border-white rounded-full ${
                          v.type === "flag" ? "bg-rose-500" : "bg-amber-400"
                        }`}></div>
                        <div className="space-y-1">
                          <span className="text-xs font-bold text-slate-700">
                            {v.type === "flag" ? "Flagged" : "Community Sign-off"} by {v.userName}
                          </span>
                          <p className="text-xs text-slate-500">"{v.comment}"</p>
                          <span className="text-[10px] font-mono text-slate-400">
                            {new Date(v.timestamp).toLocaleString()}
                          </span>
                        </div>
                      </div>
                    ))}

                    {/* Event: Initial creation */}
                    <div className="relative">
                      <div className="absolute -left-[27px] top-0.5 w-3 h-3 bg-amber-500 border-2 border-white rounded-full"></div>
                      <div className="space-y-1">
                        <span className="text-xs font-bold text-slate-700">Issue Logged on Map</span>
                        <p className="text-xs text-slate-500">
                          Initial report submitted by citizen and queued for smart classification.
                        </p>
                        <span className="text-[10px] font-mono text-slate-400">
                          {new Date(selectedIssue.reportedAt).toLocaleString()}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="h-full bg-slate-50 border border-slate-200 rounded-[24px] p-8 flex flex-col justify-center items-center text-center text-slate-500 space-y-3 min-h-[350px]">
            <Info className="w-10 h-10 text-slate-300 animate-pulse-slow" />
            <div className="space-y-1">
              <h4 className="text-sm font-bold text-slate-700">No Issue Inspected</h4>
              <p className="text-xs text-slate-400 max-w-sm">
                Select an issue card from the left column or click a pin on the neighborhood map to inspect resolution progress and vote!
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

import React, { useState, useEffect, useRef } from "react";
import { motion } from "motion/react";
import { CheckCircle2, ShieldAlert, Sparkles, RefreshCw, ThumbsUp, MapPin, Calendar, User, TrendingUp, AlertTriangle, Shield, Landmark, MessageSquare, Send, Globe, Twitter, Newspaper, ExternalLink, Navigation, Copy, Check } from "lucide-react";
import { Issue, IssueCategory, IssueStatus, PredictiveInsight, getIssueImageUrl, BMCPrediction } from "../types";

export const MUMBAI_AREAS = [
  "General Mumbai",
  "Colaba & Fort (South)",
  "Dadar & Shivaji Park",
  "Bandra (West)",
  "Andheri & Juhu (West)",
  "Powai (East)",
  "Borivali (North)",
  "Chembur & Ghatkopar"
];

interface ChatMessage {
  id: string;
  sender: string;
  message: string;
  timestamp: string;
  area: string;
}

interface CommunityHubProps {
  issues: Issue[];
  onIssueUpdated: (updatedIssue: Issue) => void;
  currentUserEmail: string;
}

export default function CommunityHub({
  issues,
  onIssueUpdated,
  currentUserEmail
}: CommunityHubProps) {
  const [activeSubTab, setActiveSubTab] = useState<"verify" | "foresight" | "chat">("verify");
  const [verificationComments, setVerificationComments] = useState<{ [issueId: string]: string }>({});
  const [verifyingIssueId, setVerifyingIssueId] = useState<string | null>(null);
  const [errorMessages, setErrorMessages] = useState<{ [issueId: string]: string }>({});
  const [successMessages, setSuccessMessages] = useState<{ [issueId: string]: string }>({});

  // Real-time News-grounded Predictions State
  const [newsPredictions, setNewsPredictions] = useState<BMCPrediction[]>([]);
  const [isLoadingPredictions, setIsLoadingPredictions] = useState(false);
  const [copiedUrl, setCopiedUrl] = useState<string | null>(null);

  const handleCopyUrl = (url: string) => {
    navigator.clipboard.writeText(url);
    setCopiedUrl(url);
    setTimeout(() => setCopiedUrl(null), 2000);
  };

  // Chat State
  const [selectedArea, setSelectedArea] = useState<string>("General Mumbai");
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [chatInput, setChatInput] = useState("");
  const [isSendingChat, setIsSendingChat] = useState(false);
  const [isLoadingChats, setIsLoadingChats] = useState(false);
  const chatBottomRef = useRef<HTMLDivElement>(null);

  // Compute community stats
  const pendingVerification = issues.filter(i => i.status === IssueStatus.REPORTED);
  const verifiedCount = issues.filter(i => i.status !== IssueStatus.REPORTED && i.status !== IssueStatus.FLAGGED).length;
  const totalVerifications = issues.reduce((sum, i) => sum + (i.verifications?.length || 0), 0);

  const fetchNewsPredictions = async () => {
    setIsLoadingPredictions(true);
    try {
      const response = await fetch("/api/bmc/news-predictions");
      if (!response.ok) throw new Error("Failed to fetch real-time news predictions.");
      const data = await response.json();
      setNewsPredictions(data);
    } catch (err) {
      console.error("News Predictions Fetch Error:", err);
    } finally {
      setIsLoadingPredictions(false);
    }
  };

  const fetchChats = async (areaName: string) => {
    try {
      const response = await fetch(`/api/chat?area=${encodeURIComponent(areaName)}`);
      if (response.ok) {
        const data = await response.json();
        setChatMessages(data);
      }
    } catch (err) {
      console.error("Error fetching chats:", err);
    }
  };

  const handleSendChat = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim()) return;
    setIsSendingChat(true);
    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sender: currentUserEmail, message: chatInput, area: selectedArea })
      });
      if (response.ok) {
        const newMsg = await response.json();
        setChatMessages(prev => [...prev, newMsg]);
        setChatInput("");
        // scroll to bottom after send
        setTimeout(() => {
          chatBottomRef.current?.scrollIntoView({ behavior: "smooth" });
        }, 100);
      }
    } catch (err) {
      console.error("Error sending chat:", err);
    } finally {
      setIsSendingChat(false);
    }
  };

  const handleRequestBmcUpdate = async () => {
    setIsSendingChat(true);
    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ 
          sender: currentUserEmail, 
          message: `🤖 @BMC-Bot please provide a work progress and municipal report for ${selectedArea}`, 
          area: selectedArea 
        })
      });
      if (response.ok) {
        const newMsg = await response.json();
        setChatMessages(prev => [...prev, newMsg]);
        setChatInput("");
        // scroll to bottom after send
        setTimeout(() => {
          chatBottomRef.current?.scrollIntoView({ behavior: "smooth" });
        }, 100);
        
        // Polling the chats so that the bot's dynamic response appears instantly in the feed!
        setTimeout(() => {
          fetchChats(selectedArea);
        }, 1200);
      }
    } catch (err) {
      console.error("Error asking BMC Bot:", err);
    } finally {
      setIsSendingChat(false);
    }
  };

  useEffect(() => {
    if (activeSubTab === "foresight" && newsPredictions.length === 0) {
      fetchNewsPredictions();
    }
  }, [activeSubTab]);

  useEffect(() => {
    if (activeSubTab === "chat") {
      fetchChats(selectedArea);
      const interval = setInterval(() => fetchChats(selectedArea), 4000);
      return () => clearInterval(interval);
    }
  }, [activeSubTab, selectedArea]);

  useEffect(() => {
    if (activeSubTab === "chat") {
      chatBottomRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [activeSubTab, chatMessages.length]);

  const handleVerifySubmit = async (issueId: string) => {
    setVerifyingIssueId(issueId);
    setErrorMessages(prev => ({ ...prev, [issueId]: "" }));
    setSuccessMessages(prev => ({ ...prev, [issueId]: "" }));

    const commentText = verificationComments[issueId] || "Verified this reported issue is present and needs municipal attention.";

    try {
      const response = await fetch(`/api/issues/${issueId}/verify`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: currentUserEmail,
          userName: currentUserEmail.split("@")[0],
          comment: commentText
        })
      });

      if (!response.ok) {
        const err = await response.json();
        setErrorMessages(prev => ({ ...prev, [issueId]: err.error || "Could not verify this issue." }));
        return;
      }

      const updated = await response.json();
      onIssueUpdated(updated);
      setSuccessMessages(prev => ({ ...prev, [issueId]: "Verification recorded! You earned +15 XP Hero Points." }));
      setVerificationComments(prev => ({ ...prev, [issueId]: "" }));
    } catch (err) {
      console.error(err);
      setErrorMessages(prev => ({ ...prev, [issueId]: "Network error. Please try again." }));
    } finally {
      setVerifyingIssueId(null);
    }
  };

  // Extract recent verification logs
  const allVerifications = issues
    .flatMap(issue => (issue.verifications || []).map(v => ({ ...v, issueTitle: issue.title, issueId: issue.id })))
    .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
    .slice(0, 8);

  return (
    <div className="space-y-6" id="community-hub-stage">
      
      {/* MUMBAI COLLECTIVE VOICE HERO BANNER */}
      <div className="relative overflow-hidden rounded-[32px] bg-gradient-to-br from-indigo-900 via-indigo-950 to-slate-900 text-white p-6 md:p-8 border border-indigo-950 shadow-xl">
        <div className="absolute top-0 right-0 -mt-6 -mr-6 w-72 h-72 rounded-full bg-indigo-500/10 blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-0 -mb-10 -ml-10 w-96 h-96 rounded-full bg-emerald-500/5 blur-3xl pointer-events-none" />
        
        <div className="relative z-10 max-w-3xl space-y-3">
          <div className="inline-flex items-center gap-1.5 bg-indigo-500/20 border border-indigo-400/30 px-3 py-1 rounded-full text-[10px] md:text-xs font-extrabold uppercase tracking-widest text-indigo-200">
            <Landmark className="w-3.5 h-3.5 text-indigo-400" />
            <span>Mumbai Citizen Collective Voice</span>
          </div>
          <h2 className="text-2xl md:text-3xl font-black tracking-tight leading-none">
            MUMBAI CO-MIGRATIVE FORUM
          </h2>
          <p className="text-xs md:text-sm text-slate-300 leading-relaxed max-w-2xl">
            "Mazhi Mumbai, Mazhi Jababdari" (My Mumbai, My Responsibility). Partnering directly with municipal officers to verify infrastructural issues, chat with other citizens, and proactively track real-time news alerts.
          </p>
        </div>

        {/* Dynamic Stats Overlays */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-6 pt-6 border-t border-indigo-800/50">
          <div>
            <span className="text-[10px] text-indigo-300 block font-bold uppercase tracking-wider">Verification Queue</span>
            <span className="text-2xl font-black text-indigo-100 mt-1 block font-mono">{pendingVerification.length} Issues</span>
          </div>
          <div>
            <span className="text-[10px] text-indigo-300 block font-bold uppercase tracking-wider">Co-Verified Action Logs</span>
            <span className="text-2xl font-black text-emerald-400 mt-1 block font-mono">{verifiedCount} Closed</span>
          </div>
          <div>
            <span className="text-[10px] text-indigo-300 block font-bold uppercase tracking-wider">Hero Sign-offs</span>
            <span className="text-2xl font-black text-amber-400 mt-1 block font-mono">{totalVerifications} Times</span>
          </div>
          <div>
            <span className="text-[10px] text-indigo-300 block font-bold uppercase tracking-wider">Your Contribution</span>
            <span className="text-2xl font-black text-indigo-300 mt-1 block font-mono">Active Hero</span>
          </div>
        </div>
      </div>

      {/* CORE NAVIGATION BAR */}
      <div className="flex flex-wrap items-center gap-1.5 p-1 bg-slate-150 rounded-2xl border border-slate-200 max-w-md">
        <button
          onClick={() => setActiveSubTab("verify")}
          className={`flex-1 flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl text-xs font-bold transition-all cursor-pointer ${
            activeSubTab === "verify"
              ? "bg-white text-indigo-700 shadow-md font-extrabold border border-slate-200/50"
              : "text-slate-600 hover:text-slate-950 hover:bg-white/40"
          }`}
        >
          <CheckCircle2 className="w-3.5 h-3.5" />
          <span>Verify Board</span>
        </button>

        <button
          onClick={() => setActiveSubTab("foresight")}
          className={`flex-1 flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl text-xs font-bold transition-all cursor-pointer ${
            activeSubTab === "foresight"
              ? "bg-white text-indigo-700 shadow-md font-extrabold border border-slate-200/50"
              : "text-slate-600 hover:text-slate-950 hover:bg-white/40"
          }`}
        >
          <Sparkles className="w-3.5 h-3.5 text-indigo-500 animate-pulse" />
          <span>Foresight Hub</span>
        </button>

        <button
          onClick={() => setActiveSubTab("chat")}
          className={`flex-1 flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl text-xs font-bold transition-all cursor-pointer ${
            activeSubTab === "chat"
              ? "bg-white text-indigo-700 shadow-md font-extrabold border border-slate-200/50"
              : "text-slate-600 hover:text-slate-950 hover:bg-white/40"
          }`}
        >
          <MessageSquare className="w-3.5 h-3.5 text-indigo-550" />
          <span>Citizen Chat</span>
        </button>
      </div>

      {/* SUB TAB VIEWS */}
      <div className="transition-all duration-300">
        
        {/* SUB TAB 1: CITIZEN VERIFICATION BOARD */}
        {activeSubTab === "verify" && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            
            {/* Left Col: Verification Cards List */}
            <div className="lg:col-span-8 space-y-4">
              <div className="flex justify-between items-center px-2">
                <div>
                  <h3 className="text-sm font-bold text-slate-800">Unconfirmed Citizen Logs</h3>
                  <p className="text-xs text-slate-500">Confirm these problems are real to alert municipal ward work crews</p>
                </div>
                <span className="text-[10px] bg-indigo-55/60 border border-indigo-100 text-indigo-700 px-2.5 py-0.5 rounded-full font-extrabold font-mono uppercase">
                  {pendingVerification.length} Seeking Verification
                </span>
              </div>

              {pendingVerification.length === 0 ? (
                <div className="bg-white border border-slate-200 rounded-[24px] p-10 text-center space-y-3">
                  <div className="w-12 h-12 bg-indigo-50 border border-indigo-100 rounded-2xl flex items-center justify-center text-indigo-600 mx-auto">
                    <CheckCircle2 className="w-6 h-6" />
                  </div>
                  <h4 className="font-bold text-slate-800">All Cleared and Verified!</h4>
                  <p className="text-xs text-slate-500 max-w-sm mx-auto leading-relaxed">
                    Every community complaint in this ward is currently verified. Check back soon for fresh community logs!
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {pendingVerification.map((issue) => {
                    // Check if current user already verified this issue
                    const hasVerified = issue.verifications?.some(v => v.userId === currentUserEmail) || issue.reportedBy === currentUserEmail;

                    return (
                      <motion.div
                        key={issue.id}
                        initial={{ opacity: 0, y: 12 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.28, ease: "easeOut" }}
                        className="bg-white border border-slate-200 hover:border-slate-300 rounded-3xl p-5 shadow-sm space-y-4 flex flex-col justify-between transition duration-200"
                      >
                        <div className="space-y-3">
                          {/* Photo and category badges */}
                          <div className="relative aspect-video rounded-2xl overflow-hidden bg-slate-900 border border-slate-100 flex items-center justify-center">
                            <div className="absolute inset-0 flex flex-col items-center justify-center text-slate-550 p-4">
                              <AlertTriangle className="w-8 h-8 text-amber-500 mb-1" />
                              <span className="text-[9px] font-mono font-bold tracking-wider uppercase text-slate-400">No Photo Evidence</span>
                            </div> <img
                              onError={(e) => { e.currentTarget.style.display = 'none'; }}
                              src={getIssueImageUrl(issue.imageUrl, issue.category)}
                              alt="Grievance upload"
                              className={`w-full h-full object-cover ${getIssueImageUrl(issue.imageUrl, issue.category) ? "relative z-10" : "hidden"}`}
                              referrerPolicy="no-referrer"
                            />
                            <div className="absolute top-2.5 right-2.5 bg-slate-900/80 text-white px-2.5 py-0.5 rounded-lg text-[9px] font-bold font-mono uppercase tracking-wider">
                              {issue.severity} Severity
                            </div>
                            <div className="absolute bottom-2.5 left-2.5 bg-indigo-650/90 backdrop-blur-xs text-white px-2 py-0.5 rounded text-[8px] font-extrabold tracking-widest font-mono uppercase">
                              {issue.category}
                            </div>
                          </div>

                          {/* Title and details */}
                          <div className="space-y-1">
                            <h4 className="font-black text-slate-800 text-xs md:text-sm tracking-tight leading-tight line-clamp-1">{issue.title}</h4>
                            <p className="text-[11px] text-slate-500 leading-relaxed line-clamp-2">{issue.description}</p>
                          </div>

                          {/* Locality metadata */}
                          <div className="flex items-center gap-1 text-[10px] text-slate-500 font-medium">
                            <MapPin className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
                            <span className="truncate">Near Shivaji Park, Dadar West, Mumbai</span>
                          </div>

                          {/* Verify counter / threshold indicator */}
                          <div className="pt-2 border-t border-slate-100 space-y-1.5">
                            <div className="flex justify-between items-center text-[10px] font-semibold text-slate-500">
                              <span>Community Confirmations</span>
                              <span className="font-bold text-indigo-650 font-mono">{issue.verificationCount} / 4 Votes</span>
                            </div>
                            <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden">
                              <div
                                className="bg-indigo-600 h-1.5 rounded-full transition-all duration-500"
                                style={{ width: `${Math.min(100, (issue.verificationCount / 4) * 100)}%` }}
                              />
                            </div>
                          </div>
                        </div>

                        {/* Verification feedback notices */}
                        <div className="space-y-2 pt-2">
                          {errorMessages[issue.id] && (
                            <div className="p-2 bg-rose-50 border border-rose-100 text-[10px] rounded-lg text-rose-600 font-semibold leading-relaxed">
                              {errorMessages[issue.id]}
                            </div>
                          )}

                          {successMessages[issue.id] && (
                            <div className="p-2 bg-emerald-50 border border-emerald-100 text-[10px] rounded-lg text-emerald-700 font-bold leading-relaxed">
                              {successMessages[issue.id]}
                            </div>
                          )}

                          {/* Confirm action box */}
                          {hasVerified ? (
                            <div className="bg-indigo-50/65 border border-indigo-100 p-2.5 rounded-xl text-center">
                              <span className="text-[10px] text-indigo-700 font-black flex items-center justify-center gap-1">
                                <CheckCircle2 className="w-3.5 h-3.5 text-indigo-600" />
                                <span>You verified this concern</span>
                              </span>
                            </div>
                          ) : (
                            <div className="space-y-2">
                              <input
                                type="text"
                                value={verificationComments[issue.id] || ""}
                                onChange={(e) => setVerificationComments(prev => ({ ...prev, [issue.id]: e.target.value }))}
                                placeholder="Add verification note (optional)..."
                                className="w-full bg-slate-50 border border-slate-200 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 rounded-xl px-3 py-1.5 text-[10px] text-slate-700 outline-none transition"
                              />

                              <button
                                onClick={() => handleVerifySubmit(issue.id)}
                                disabled={verifyingIssueId === issue.id}
                                className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold py-2 px-3 rounded-xl text-[10px] uppercase tracking-wider flex items-center justify-center gap-1.5 shadow-sm hover:shadow transition cursor-pointer disabled:opacity-40"
                              >
                                {verifyingIssueId === issue.id ? (
                                  <>
                                    <RefreshCw className="w-3 h-3 animate-spin" />
                                    <span>Verifying Log...</span>
                                  </>
                                ) : (
                                  <>
                                    <ThumbsUp className="w-3.5 h-3.5" />
                                    <span>Confirm & Upvote (+15 XP)</span>
                                  </>
                                )}
                              </button>
                            </div>
                          )}
                        </div>
                      </motion.div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Right Col: How it works & Rewards */}
            <div className="lg:col-span-4 space-y-4">
              <div className="bg-white border border-slate-200 rounded-[24px] p-5 shadow-sm space-y-3">
                <h3 className="text-xs font-black text-slate-800 uppercase tracking-widest flex items-center gap-1">
                  <Shield className="w-4 h-4 text-indigo-600" />
                  <span>How Verification Works</span>
                </h3>
                
                <div className="space-y-3.5 text-xs">
                  <div className="flex gap-2">
                    <span className="w-5 h-5 rounded-full bg-indigo-50 text-indigo-700 flex items-center justify-center font-bold text-[10px] font-mono shrink-0">1</span>
                    <p className="text-slate-600 leading-relaxed">
                      <strong>Check Locality:</strong> Verify reported issues in your Mumbai neighborhood.
                    </p>
                  </div>

                  <div className="flex gap-2">
                    <span className="w-5 h-5 rounded-full bg-indigo-50 text-indigo-700 flex items-center justify-center font-bold text-[10px] font-mono shrink-0">2</span>
                    <p className="text-slate-600 leading-relaxed">
                      <strong>Earn XP Points:</strong> Upvoting an issue gives you <strong>+15 XP</strong> and raises the issue score!
                    </p>
                  </div>

                  <div className="flex gap-2">
                    <span className="w-5 h-5 rounded-full bg-indigo-50 text-indigo-700 flex items-center justify-center font-bold text-[10px] font-mono shrink-0">3</span>
                    <p className="text-slate-600 leading-relaxed">
                      <strong>Auto-Approve:</strong> When an issue hits <strong>4 community verifications</strong>, its status auto-elevates to <strong>Verified</strong> on the BMC command queue.
                    </p>
                  </div>
                </div>
              </div>

              {/* MAJHA WARD HERO CARD */}
              <div className="bg-amber-50/60 border border-amber-200 rounded-[24px] p-5 shadow-sm space-y-3.5">
                <div className="flex items-center gap-1.5 text-amber-800">
                  <AlertTriangle className="w-4 h-4 text-amber-600" />
                  <span className="text-xs font-extrabold uppercase tracking-wide">Civic Pride Rewards</span>
                </div>
                <p className="text-[11px] text-amber-900 leading-relaxed">
                  Earn premium Badges like <strong>Safety Sentinel</strong> or <strong>Civic Guardian</strong>. The BMC Ward Officer regularly awards official commendations to the most active verifiers on the leaderboard.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* SUB TAB 2: CIVIC FORESIGHT - LIVE NEWS & MEDIA-BASED WARNINGS */}
        {activeSubTab === "foresight" && (
          <div className="bg-white border border-slate-200 rounded-[32px] p-6 space-y-6 shadow-sm">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 pb-4 border-b border-slate-100">
              <div>
                <h3 className="text-md font-bold text-slate-800 flex items-center gap-1.5">
                  <Sparkles className="w-5 h-5 text-indigo-600 animate-pulse" />
                  <span>Real-time News & Media Foresight Alerts</span>
                </h3>
                <p className="text-xs text-slate-500">
                  Emerging municipal risks and citizen preventive advisories synthesized purely from live newspaper headlines and social alert posts.
                </p>
              </div>

              <button
                onClick={fetchNewsPredictions}
                disabled={isLoadingPredictions}
                className="text-xs bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-2.5 px-4 rounded-xl flex items-center gap-1.5 transition disabled:opacity-40 shadow-sm cursor-pointer"
              >
                {isLoadingPredictions ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <RefreshCw className="w-3.5 h-3.5" />}
                <span>Refresh News Alerts</span>
              </button>
            </div>

            {isLoadingPredictions ? (
              <div className="text-center py-12 space-y-2">
                <RefreshCw className="w-8 h-8 animate-spin mx-auto text-indigo-600" />
                <p className="text-xs text-slate-500 font-medium">Scanning timesofindia, mid-day, local feeds and social media boards...</p>
              </div>
            ) : newsPredictions.length > 0 ? (
              <div className="space-y-6">
                {newsPredictions.map((pred) => (
                  <div key={pred.id} className="bg-slate-50/50 border border-slate-200/80 rounded-[24px] p-5 md:p-6 space-y-4 shadow-xs">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="space-y-1">
                        <span className="bg-rose-50 text-rose-700 text-[9px] font-extrabold px-2.5 py-0.5 rounded-md border border-rose-100 font-mono uppercase tracking-wider">
                          {pred.riskLevel} Risk Alert ({pred.probability}% Probability)
                        </span>
                        <h4 className="text-sm md:text-md font-black text-slate-800 leading-snug mt-1.5">
                          {pred.predictedIssueType}
                        </h4>
                      </div>
                      <div className="text-left md:text-right shrink-0">
                        <span className="text-[9px] text-slate-400 font-bold block uppercase tracking-wider">Mitigation Fund Focus</span>
                        <span className="text-sm font-black text-slate-800">{pred.estimatedPreventiveBudget}</span>
                      </div>
                    </div>

                    {/* Location & Timeframe */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                      <div className="flex items-center gap-2 bg-white border border-slate-200/60 rounded-xl p-2.5">
                        <MapPin className="w-4 h-4 text-indigo-500 shrink-0" />
                        <span className="font-bold text-slate-700 truncate">{pred.area}</span>
                      </div>
                      <div className="flex items-center gap-2 bg-white border border-slate-200/60 rounded-xl p-2.5">
                        <Calendar className="w-4 h-4 text-indigo-500 shrink-0" />
                        <span className="font-medium text-slate-600 truncate">Timeframe: {pred.timeframe}</span>
                      </div>
                    </div>

                    {/* Consequences */}
                    <div className="space-y-1.5">
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Potential Cascading Impacts</span>
                      <p className="text-xs text-slate-600 leading-relaxed bg-white border border-slate-150 p-3.5 rounded-2xl">
                        {pred.consequences}
                      </p>
                    </div>

                    {/* News Sources with platform/news name */}
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between flex-wrap gap-1">
                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Grounded News & Alert Sources</span>
                        <span className="text-[10px] text-slate-400 italic">💡 Popups blocked? Copy link instead!</span>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        {pred.newsSources && pred.newsSources.map((src, sIdx) => (
                          <div key={sIdx} className="bg-indigo-50/20 border border-indigo-100/50 rounded-2xl p-4 flex flex-col justify-between gap-2.5">
                            <div className="space-y-1.5">
                              <div className="flex items-center justify-between gap-2">
                                <span className="inline-flex items-center gap-1 bg-indigo-100 border border-indigo-200/40 text-indigo-700 text-[8px] font-extrabold px-2 py-0.5 rounded-lg uppercase tracking-wider">
                                  {src.platform?.toLowerCase().includes("twitter") || src.platform?.toLowerCase().includes("x") ? (
                                    <Twitter className="w-2.5 h-2.5" />
                                  ) : (
                                    <Newspaper className="w-2.5 h-2.5" />
                                  )}
                                  <span>{src.platform}</span>
                                </span>
                                <span className="text-[9px] text-slate-400 font-mono">{src.date}</span>
                              </div>
                              {src.url ? (
                                <a
                                  href={src.url}
                                  target="_blank"
                                  rel="noreferrer noopener"
                                  className="text-xs font-bold text-slate-800 hover:text-indigo-600 transition hover:underline block leading-snug"
                                >
                                  {src.title}
                                </a>
                              ) : (
                                <p className="text-xs font-bold text-slate-800 leading-snug">
                                  {src.title}
                                </p>
                              )}
                              <p className="text-[11px] text-slate-500 leading-relaxed">
                                {src.summary}
                              </p>
                            </div>
                            
                            {src.url && (
                              <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-indigo-100/30">
                                <a
                                  href={src.url}
                                  target="_blank"
                                  rel="noreferrer noopener"
                                  className="inline-flex items-center gap-1 text-[10px] font-extrabold text-indigo-600 hover:text-indigo-800 transition hover:underline"
                                >
                                  <span>Read Article</span>
                                  <ExternalLink className="w-3 h-3" />
                                </a>
                                
                                <button
                                  type="button"
                                  onClick={() => handleCopyUrl(src.url)}
                                  className="inline-flex items-center gap-1 text-[10px] font-bold text-slate-500 hover:text-slate-800 transition px-2 py-1 rounded bg-slate-100/50 hover:bg-slate-100 cursor-pointer"
                                  title="Copy URL to clipboard"
                                >
                                  {copiedUrl === src.url ? (
                                    <>
                                      <Check className="w-3 h-3 text-emerald-600" />
                                      <span className="text-emerald-600">Copied!</span>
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
                        ))}
                      </div>
                    </div>

                    {/* Preventive action recommendations */}
                    <div className="bg-slate-100/50 border border-slate-200/60 rounded-2xl p-4.5 space-y-2.5">
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Citizen Protective Action Blueprint</span>
                      <div className="space-y-2">
                        {pred.preventiveActionPlan && pred.preventiveActionPlan.map((action, aIdx) => (
                          <div key={aIdx} className="flex gap-2 items-start text-xs">
                            <span className="w-4 h-4 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center justify-center text-[9px] font-mono font-black shrink-0 mt-0.5">
                              ✓
                            </span>
                            <p className="text-slate-600 leading-relaxed">{action}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-10 text-slate-500 bg-slate-50 rounded-2xl">
                <p className="text-xs">Predictive modeling is loading. Click "Refresh News Alerts" to load.</p>
              </div>
            )}
          </div>
        )}

        {/* SUB TAB 4: CITIZEN COMMUNITY CHAT */}
        {activeSubTab === "chat" && (
          <div className="bg-white border border-slate-200 rounded-[32px] p-6 space-y-4 shadow-sm">
            <div className="flex justify-between items-center pb-3 border-b border-slate-150">
              <div>
                <h3 className="text-sm font-bold text-slate-800 flex items-center gap-2">
                  <MessageSquare className="w-5 h-5 text-indigo-600 animate-pulse" />
                  <span>Mumbaikar Citizen Chat Rooms</span>
                </h3>
                <p className="text-xs text-slate-500">
                  Select your neighborhood of residence to coordinate local ward improvements and chat with neighbors.
                </p>
              </div>
              <span className="text-[10px] bg-emerald-50 border border-emerald-100 text-emerald-700 px-2.5 py-0.5 rounded-full font-extrabold uppercase font-mono animate-pulse shrink-0">
                ● Live Community
              </span>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 h-[600px] items-stretch">
              {/* AREA SELECTOR PANEL */}
              <div className="lg:col-span-4 bg-slate-50 border border-slate-200/80 rounded-[24px] p-4 flex flex-col justify-between overflow-y-auto">
                <div className="space-y-4">
                  <div>
                    <span className="text-[10px] font-mono font-black text-indigo-600 uppercase tracking-widest block">Choose Neighborhood</span>
                    <p className="text-[11px] text-slate-500">
                      Discuss issues specific to where you live.
                    </p>
                  </div>
                  
                  <div className="space-y-1.5 max-h-[360px] overflow-y-auto pr-1">
                    {MUMBAI_AREAS.map((area) => {
                      const isSelected = selectedArea === area;
                      return (
                        <button
                          key={area}
                          onClick={() => setSelectedArea(area)}
                          className={`w-full flex items-center justify-between p-3 rounded-xl text-left text-xs transition duration-150 cursor-pointer ${
                            isSelected
                              ? "bg-indigo-600 text-white font-extrabold shadow-md shadow-indigo-600/15"
                              : "bg-white hover:bg-slate-100/80 text-slate-700 border border-slate-200/60"
                          }`}
                        >
                          <div className="flex items-center gap-2 truncate">
                            <Navigation className={`w-3.5 h-3.5 shrink-0 ${isSelected ? "text-indigo-200" : "text-indigo-500"}`} />
                            <span className="truncate">{area}</span>
                          </div>
                          <span className={`text-[8px] font-mono px-1.5 py-0.5 rounded-md shrink-0 ${
                            isSelected ? "bg-indigo-700 text-indigo-100" : "bg-slate-150 text-slate-500"
                          }`}>
                            Active
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-200 mt-4">
                  <div className="p-3 bg-indigo-50/45 border border-indigo-100/50 rounded-2xl">
                    <span className="text-[9px] font-mono font-extrabold text-indigo-800 uppercase block">WARD CONNECTIVITY TIP</span>
                    <p className="text-[10px] text-slate-600 leading-normal mt-1">
                      Changing your neighborhood room updates your live chat feed dynamically. Discuss local issues with neighbors instantly.
                    </p>
                  </div>
                </div>
              </div>

              {/* CHAT FEED PANEL */}
              <div className="lg:col-span-8 bg-slate-50/40 border border-slate-200/60 rounded-[24px] p-4 flex flex-col h-[600px] justify-between">
                {/* Chat header showing current area */}
                <div className="bg-white border border-slate-200 rounded-2xl p-3 mb-3 shadow-xs flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <div className="p-1.5 bg-indigo-50 text-indigo-650 rounded-lg">
                      <Navigation className="w-4 h-4" />
                    </div>
                    <div>
                      <h4 className="text-xs font-black text-slate-800 leading-none">
                        #{selectedArea} Channel
                      </h4>
                      <p className="text-[10px] text-slate-400 mt-0.5">
                        Local community board for {selectedArea} residents
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleRequestBmcUpdate}
                      disabled={isSendingChat}
                      className="bg-amber-500 hover:bg-amber-600 disabled:opacity-50 text-white font-extrabold px-3 py-1.5 rounded-xl text-[10px] uppercase tracking-wider flex items-center gap-1.5 shadow-xs transition duration-150 cursor-pointer shrink-0"
                    >
                      <Sparkles className="w-3 h-3" />
                      <span>Get BMC Progress Update</span>
                    </button>
                    <span className="text-[9px] font-mono text-slate-400 shrink-0">
                      {chatMessages.length} messages
                    </span>
                  </div>
                </div>

                {/* Chat Box Conversation */}
                <div className="flex-1 overflow-y-auto space-y-4 p-4 bg-white rounded-2xl border border-slate-200/60 custom-scrollbar mb-3">
                  {chatMessages.length === 0 ? (
                    <div className="h-full flex flex-col items-center justify-center text-center p-8 text-slate-400">
                      <MessageSquare className="w-8 h-8 text-slate-350 mb-2 animate-bounce" />
                      <p className="text-xs font-bold text-slate-500">No messages in #{selectedArea} yet</p>
                      <p className="text-[10px] mt-0.5">Be the first to share a local problem or say hello to neighbors!</p>
                    </div>
                  ) : (
                    chatMessages.map((msg) => {
                      const isMe = msg.sender === currentUserEmail;
                      const isBmcBot = msg.sender === "bmc.bot@mumbai.gov.in";
                      const senderName = isBmcBot ? "BMC Progress Bot" : msg.sender.split("@")[0];

                      return (
                        <div
                          key={msg.id}
                          className={`flex flex-col max-w-[85%] ${isMe ? "ml-auto items-end" : "mr-auto items-start"}`}
                        >
                          <div className="flex items-center gap-1.5 mb-1 flex-wrap">
                            {isBmcBot && (
                              <span className="px-1.5 py-0.5 bg-amber-500 text-white rounded text-[8px] font-extrabold flex items-center gap-0.5">
                                <Sparkles className="w-2.5 h-2.5" />
                                BMC OFFICIAL
                              </span>
                            )}
                            <span className={`text-[10px] font-black ${isBmcBot ? "text-amber-700" : "text-slate-500"}`}>{senderName}</span>
                            <span className="text-[8px] text-slate-400 font-mono">
                              {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                            </span>
                          </div>
                          
                          <div className={`p-3.5 rounded-2xl text-xs shadow-xs leading-relaxed whitespace-pre-line ${
                            isMe
                              ? "bg-indigo-650 text-white rounded-tr-none shadow-indigo-650/10"
                              : isBmcBot
                                ? "bg-amber-50/95 border border-amber-200 text-slate-800 rounded-tl-none font-sans"
                                : "bg-slate-50 text-slate-800 border border-slate-200 rounded-tl-none"
                          }`}>
                            {msg.message}
                          </div>
                        </div>
                      );
                    })
                  )}
                  <div ref={chatBottomRef} />
                </div>

                {/* Message input form */}
                <form onSubmit={handleSendChat} className="flex gap-2.5">
                  <input
                    type="text"
                    value={chatInput}
                    onChange={(e) => setChatInput(e.target.value)}
                    placeholder={`Message #${selectedArea}...`}
                    className="flex-1 bg-white border border-slate-250 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 rounded-xl px-4 py-2.5 text-xs text-slate-800 outline-none transition shadow-inner"
                    disabled={isSendingChat}
                  />
                  <button
                    type="submit"
                    disabled={isSendingChat || !chatInput.trim()}
                    className="bg-indigo-650 hover:bg-indigo-700 disabled:opacity-40 text-white font-extrabold px-5 py-2.5 rounded-xl text-xs uppercase tracking-wider flex items-center justify-center gap-1.5 shadow-sm hover:shadow transition cursor-pointer"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>Send</span>
                  </button>
                </form>
              </div>
            </div>
          </div>
        )}

      </div>
    </div>
  );
}

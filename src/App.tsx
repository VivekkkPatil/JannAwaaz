import React, { useState, useEffect } from "react";
import { motion } from "motion/react";
import { Map, ListFilter, BarChart3, Trophy, Landmark, Flame, User, Info, AlertCircle, HelpCircle, MapPin, Shield, Sparkles, CheckCircle2, Mic, Trash2 } from "lucide-react";
import InteractiveMap from "./components/InteractiveMap";
import ReportForm from "./components/ReportForm";
import IssueList from "./components/IssueList";
import ImpactDashboard from "./components/ImpactDashboard";
import Leaderboard from "./components/Leaderboard";
import BMCDashboard from "./components/BMCDashboard";
import CommunityHub from "./components/CommunityHub";
import VocalAssistant from "./components/VocalAssistant";
import { Issue, CitizenHero, IssueStatus } from "./types";

export default function App() {
  const [activeTab, setActiveTab] = useState<"map" | "issues" | "dashboard" | "leaderboard" | "community">("map");
  const [userRole, setUserRole] = useState<"citizen" | "bmc">("citizen");
  const [issues, setIssues] = useState<Issue[]>([]);
  const [selectedIssue, setSelectedIssue] = useState<Issue | null>(null);
  const [showVocalAssistant, setShowVocalAssistant] = useState(false);
  
  const [selectedNewLocation, setSelectedNewLocation] = useState<{ latitude: number; longitude: number } | null>(null);
  
  // Filters
  const [categoryFilter, setCategoryFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [showResolvedArchive, setShowResolvedArchive] = useState(false);

  // Leaderboard / Citizen state
  const [citizens, setCitizens] = useState<CitizenHero[]>([]);
  const [userProfile, setUserProfile] = useState<CitizenHero | null>(null);
  const [isResetting, setIsResetting] = useState(false);
  const [isWipingPhotos, setIsWipingPhotos] = useState(false);

  const handleWipeUploadedIssues = async () => {
    const confirmWipe = window.confirm(
      "Are you sure you want to delete all problems from the portal?\n\nThis will make the entire issues list completely empty."
    );
    if (!confirmWipe) return;

    setIsResetting(true);
    try {
      const response = await fetch("/api/issues", {
        method: "DELETE",
      });
      if (!response.ok) {
        throw new Error("Failed to clear issues.");
      }
      await fetchIssues();
      alert("All problems have been successfully deleted from the portal!");
    } catch (err: any) {
      console.error("Error clearing issues:", err);
      alert("Error: " + (err.message || "Could not delete problems."));
    } finally {
      setIsResetting(false);
    }
  };

  const handleWipeUploadedPhotos = async () => {
    const confirmWipe = window.confirm(
      "Are you sure you want to delete all photos from the issues portal?\n\nThis will clear photos from all active issues, keeping the issues active with standard clean icons."
    );
    if (!confirmWipe) return;

    setIsWipingPhotos(true);
    try {
      const response = await fetch("/api/issues/photos", {
        method: "DELETE",
      });
      if (!response.ok) {
        throw new Error("Failed to clear photos.");
      }
      await fetchIssues();
      alert("All photos have been successfully deleted from the portal!");
    } catch (err: any) {
      console.error("Error clearing photos:", err);
      alert("Error: " + (err.message || "Could not delete photos."));
    } finally {
      setIsWipingPhotos(false);
    }
  };

  // Default User Email from Metadata!
  const currentUserEmail = "mailvivek2411@gmail.com";

  // Filtered issues for citizens (removing resolved and flagged by default)
  const citizenIssues = showResolvedArchive
    ? issues
    : issues.filter(
        (i) => i.status !== IssueStatus.RESOLVED && i.status !== IssueStatus.FLAGGED
      );

  // Fetch all issues on mount
  const fetchIssues = async () => {
    try {
      const response = await fetch("/api/issues");
      if (!response.ok) throw new Error("Failed to load issues.");
      const data = await response.json();
      setIssues(data);
    } catch (err) {
      console.error("Error loading issues list:", err);
    }
  };

  // Fetch leaderboard data
  const fetchLeaderboard = async () => {
    try {
      const response = await fetch("/api/leaderboard");
      if (!response.ok) throw new Error("Failed to load citizens leaderboard.");
      const data = await response.json();
      setCitizens(data);

      // Find current user's profile in the leaderboard
      const me = data.find((c: CitizenHero) => c.id === currentUserEmail.trim().toLowerCase());
      if (me) {
        setUserProfile(me);
      } else {
        // Fallback placeholder profile before they make their first action
        setUserProfile({
          id: currentUserEmail,
          name: "Vigilant Vivek",
          points: 120,
          level: "Active Civic Hero",
          reportsCount: 1,
          verificationsCount: 4,
          badge: "Safety Sentinel"
        });
      }
    } catch (err) {
      console.error("Error loading leaderboard:", err);
    }
  };

  useEffect(() => {
    fetchIssues();
    fetchLeaderboard();
  }, []);

  // When a new issue is logged
  const handleIssueReported = (newIssue: Issue) => {
    setIssues((prev) => [...prev, newIssue]);
    setSelectedNewLocation(null);
    fetchLeaderboard(); // Awarded 50 points, refresh levels!
  };

  // When an issue is updated (e.g. upvoted/verified or marked resolved)
  const handleIssueUpdated = (updatedIssue: Issue) => {
    setIssues((prev) => prev.map((i) => (i.id === updatedIssue.id ? updatedIssue : i)));
    setSelectedIssue(updatedIssue);
    fetchLeaderboard(); // Recalculate upvote verification or resolution scores
  };

  // Quick navigation helpers
  const handleSelectIssueFromMap = (issue: Issue) => {
    setSelectedIssue(issue);
    setActiveTab("issues");
  };

  const handleSelectLocationFromMap = (latitude: number, longitude: number) => {
    setSelectedNewLocation({ latitude, longitude });
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans flex flex-col justify-between selection:bg-indigo-600 selection:text-white" id="main-application-stage">
      
      {/* 1. APP NAVBAR HEADER */}
      <header className="border-b border-slate-200 bg-white sticky top-0 z-50 px-6 py-4 flex flex-col lg:flex-row justify-between items-center gap-4 shadow-sm">
        
        {/* Brand identity */}
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center text-white shadow-lg shadow-indigo-200 shrink-0">
            <Landmark className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-xl font-bold font-sans tracking-tight text-slate-800 flex items-center gap-1.5">
              COMMUNITY<span className="text-indigo-600">HERO</span> <span className="text-[9px] bg-slate-100 border border-slate-200 text-slate-500 font-mono font-bold px-1.5 py-0.5 rounded-lg">v1.4</span>
            </h1>
            <p className="text-xs text-slate-500 font-medium">Hyperlocal community reporter & urban planning dashboard</p>
          </div>
        </div>

        {/* Segmented Role Switcher (Centered) */}
        <div className="flex items-center gap-1 bg-slate-100 p-1.5 rounded-2xl border border-slate-200 shadow-sm shrink-0">
          <button
            onClick={() => {
              setUserRole("citizen");
              setActiveTab("map");
            }}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              userRole === "citizen"
                ? "bg-white text-indigo-600 shadow-sm border border-slate-200/50 font-extrabold"
                : "text-slate-500 hover:text-slate-800"
            }`}
            id="role-citizen-btn"
          >
            Citizen Portal
          </button>
          <button
            onClick={() => {
              setUserRole("bmc");
            }}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
              userRole === "bmc"
                ? "bg-slate-800 text-white shadow-sm font-extrabold"
                : "text-slate-500 hover:text-slate-800"
            }`}
            id="role-bmc-btn"
          >
            <Shield className="w-3.5 h-3.5 text-amber-400" />
            <span>BMC Official Portal</span>
          </button>
        </div>

        {/* Right Info Section (Dynamic based on Role) */}
        {userRole === "citizen" ? (
          userProfile && (
            <div className="flex items-center gap-3 bg-slate-100 border border-slate-200 px-4 py-2 rounded-2xl">
              <div className="w-8 h-8 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-600 font-bold font-mono shrink-0 shadow-sm border border-white">
                V
              </div>
              <div className="text-right min-w-0">
                <span className="text-[10px] text-slate-600 block truncate font-mono max-w-[140px]" title={currentUserEmail}>
                  {currentUserEmail}
                </span>
                <span className="text-[10px] text-indigo-600 font-extrabold font-mono flex items-center justify-end gap-1">
                  <Flame className="w-3 h-3 text-indigo-500 animate-pulse" />
                  <span>{userProfile.points} XP • {userProfile.badge}</span>
                </span>
              </div>
            </div>
          )
        ) : (
          <div className="flex items-center gap-3 bg-slate-900 text-white border border-slate-800 px-4 py-2 rounded-2xl shadow-sm">
            <div className="w-8 h-8 rounded-full bg-amber-500 flex items-center justify-center text-slate-900 font-black shrink-0 border border-slate-850">
              BMC
            </div>
            <div className="text-right min-w-0">
              <span className="text-[10px] text-slate-400 block truncate font-bold uppercase tracking-wider">
                Official Session
              </span>
              <span className="text-[10px] text-amber-400 font-extrabold font-mono flex items-center justify-end gap-1">
                <span>District 4 G/S Ward</span>
              </span>
            </div>
          </div>
        )}
      </header>

      {/* 2. MAIN WORKSPACE */}
      <main className="flex-1 w-full max-w-7xl mx-auto p-4 md:p-6 space-y-6" id="main-content-layout">
        
        {/* SUB NAVBAR: App Module Controls (Only for Citizens) */}
        {userRole === "citizen" && (
          <div className="flex flex-col md:flex-row justify-between items-center gap-4 bg-white border border-slate-200 p-4 rounded-3xl shadow-xs">
            {/* Nav Tabs */}
            <nav className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-2xl border border-slate-200 w-full md:w-auto">
              <button
                onClick={() => setActiveTab("map")}
                className={`flex-1 md:flex-none flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  activeTab === "map"
                    ? "bg-indigo-600 text-white shadow-lg shadow-indigo-100 font-extrabold"
                    : "text-slate-600 hover:text-slate-900 hover:bg-slate-200/50"
                }`}
                id="tab-map-trigger"
              >
                <Map className="w-3.5 h-3.5" />
                <span>Map</span>
              </button>

              <button
                onClick={() => setActiveTab("issues")}
                className={`flex-1 md:flex-none flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  activeTab === "issues"
                    ? "bg-indigo-600 text-white shadow-lg shadow-indigo-100 font-extrabold"
                    : "text-slate-600 hover:text-slate-900 hover:bg-slate-200/50"
                }`}
                id="tab-issues-trigger"
              >
                <ListFilter className="w-3.5 h-3.5" />
                <span>Issues</span>
              </button>

              <button
                onClick={() => setActiveTab("community")}
                className={`flex-1 md:flex-none flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  activeTab === "community"
                    ? "bg-indigo-600 text-white shadow-lg shadow-indigo-100 font-extrabold"
                    : "text-slate-600 hover:text-slate-900 hover:bg-slate-200/50"
                }`}
                id="tab-community-trigger"
              >
                <Sparkles className="w-3.5 h-3.5 text-amber-400 animate-pulse" />
                <span>Community Hub</span>
              </button>

              <button
                onClick={() => setActiveTab("dashboard")}
                className={`flex-1 md:flex-none flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  activeTab === "dashboard"
                    ? "bg-indigo-600 text-white shadow-lg shadow-indigo-100 font-extrabold"
                    : "text-slate-600 hover:text-slate-900 hover:bg-slate-200/50"
                }`}
                id="tab-dashboard-trigger"
              >
                <BarChart3 className="w-3.5 h-3.5" />
                <span>Stats</span>
              </button>

              <button
                onClick={() => setActiveTab("leaderboard")}
                className={`flex-1 md:flex-none flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  activeTab === "leaderboard"
                    ? "bg-indigo-600 text-white shadow-lg shadow-indigo-100 font-extrabold"
                    : "text-slate-600 hover:text-slate-900 hover:bg-slate-200/50"
                }`}
                id="tab-leaderboard-trigger"
              >
                <Trophy className="w-3.5 h-3.5" />
                <span>Leaderboard</span>
              </button>
            </nav>

            {/* Archive & Reset Controls */}
            <div className="flex flex-wrap items-center gap-3 w-full md:w-auto justify-center md:justify-end">
              <label className="flex items-center gap-2 text-xs font-bold text-slate-600 select-none cursor-pointer bg-slate-50 hover:bg-slate-100 px-4 py-2.5 rounded-2xl border border-slate-200 shadow-xs transition justify-center">
                <input
                  type="checkbox"
                  checked={showResolvedArchive}
                  onChange={(e) => setShowResolvedArchive(e.target.checked)}
                  className="rounded text-indigo-600 focus:ring-indigo-500 border-slate-300 w-4 h-4 cursor-pointer"
                />
                <span>Include Resolved Archive</span>
              </label>

              <button
                onClick={handleWipeUploadedPhotos}
                disabled={isWipingPhotos}
                className="flex items-center gap-1.5 px-4 py-2.5 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 text-indigo-750 hover:text-indigo-850 rounded-2xl text-xs font-extrabold transition-all cursor-pointer disabled:opacity-50 shadow-xs"
                title="Delete all photos from the entire issues portal while keeping the problems intact"
                id="citizen-wipe-photos-btn"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>{isWipingPhotos ? "Deleting Photos..." : "Delete All Photos"}</span>
              </button>

              <button
                onClick={handleWipeUploadedIssues}
                disabled={isResetting}
                className="flex items-center gap-1.5 px-4 py-2.5 bg-rose-50 hover:bg-rose-100 border border-rose-250 text-rose-700 hover:text-rose-800 rounded-2xl text-xs font-extrabold transition-all cursor-pointer disabled:opacity-50 shadow-xs"
                title="Delete all problems from the entire portal to make the list completely empty"
                id="citizen-wipe-issues-btn"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>{isResetting ? "Deleting..." : "Delete All Problems"}</span>
              </button>
            </div>
          </div>
        )}

        {userRole === "bmc" ? (
          <BMCDashboard
            issues={issues}
            onIssueUpdated={handleIssueUpdated}
            onIssuesCleared={fetchIssues}
          />
        ) : (
          <>
            {activeTab === "map" && (
              <motion.div
                key="map-tab"
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3, ease: "easeOut" }}
                className="grid grid-cols-1 lg:grid-cols-12 gap-6 h-full items-stretch"
              >
                {/* Left 8 cols: Vector neighborhood Map */}
                <div className="lg:col-span-8 h-[450px] lg:h-[580px]">
                  <InteractiveMap
                    issues={citizenIssues}
                    selectedIssue={selectedIssue}
                    onSelectIssue={handleSelectIssueFromMap}
                    onSelectLocation={handleSelectLocationFromMap}
                    selectedNewLocation={selectedNewLocation}
                    categoryFilter={categoryFilter}
                    statusFilter={statusFilter}
                  />
                </div>

                {/* Right 4 cols: Issue Reporting Form */}
                <div className="lg:col-span-4">
                  <ReportForm
                    onIssueReported={handleIssueReported}
                    selectedNewLocation={selectedNewLocation}
                    onSelectLocation={handleSelectLocationFromMap}
                    defaultEmail={currentUserEmail}
                  />
                </div>
              </motion.div>
            )}

            {activeTab === "issues" && (
              <motion.div
                key="issues-tab"
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3, ease: "easeOut" }}
                className="h-full"
              >
                <IssueList
                  issues={citizenIssues}
                  selectedIssue={selectedIssue}
                  onSelectIssue={setSelectedIssue}
                  onIssueUpdated={handleIssueUpdated}
                  currentUserEmail={currentUserEmail}
                  categoryFilter={categoryFilter}
                  setCategoryFilter={setCategoryFilter}
                  statusFilter={statusFilter}
                  setStatusFilter={setStatusFilter}
                />
              </motion.div>
            )}

            {activeTab === "community" && (
              <motion.div
                key="community-tab"
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3, ease: "easeOut" }}
                className="h-full"
              >
                <CommunityHub
                  issues={citizenIssues}
                  onIssueUpdated={handleIssueUpdated}
                  currentUserEmail={currentUserEmail}
                />
              </motion.div>
            )}

            {activeTab === "dashboard" && (
              <motion.div
                key="dashboard-tab"
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3, ease: "easeOut" }}
                className="h-full"
              >
                <ImpactDashboard issues={issues} />
              </motion.div>
            )}

            {activeTab === "leaderboard" && (
              <motion.div
                key="leaderboard-tab"
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3, ease: "easeOut" }}
                className="h-full"
              >
                <Leaderboard citizens={citizens} />
              </motion.div>
            )}
          </>
        )}
      </main>

      {/* 3. DOCK FOOTER */}
      <footer className="border-t border-slate-200 bg-slate-100/80 py-4 text-center text-xs text-slate-500 font-mono tracking-wider flex flex-col sm:flex-row justify-between px-6 gap-2">
        <span>© 2026 COMMUNITY HERO SYSTEM, INC. | DISTRICT 4 CENTRAL STATION</span>
        <div className="flex justify-center gap-4 text-[10px]">
          <span className="text-slate-400">DATABASE: DURABLE FILESYSTEM PERSISTENCE</span>
          <span>•</span>
          <span className="text-indigo-600 font-bold">POWERED BY GEMINI 3.5 FLASH</span>
        </div>
      </footer>

      {/* Multilingual Vocal Assistant Floating Widget (Only in Citizen Portal) */}
      {userRole === "citizen" && (
        <div className="fixed bottom-6 right-6 z-50 flex flex-col items-end space-y-4">
          {showVocalAssistant && (
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 50 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              className="w-80 sm:w-96 shadow-2xl"
            >
              <VocalAssistant onClose={() => setShowVocalAssistant(false)} />
            </motion.div>
          )}

          <button
            onClick={() => setShowVocalAssistant(!showVocalAssistant)}
            className={`flex items-center gap-2 px-5 py-3 rounded-full font-bold text-xs shadow-xl transition-all border shrink-0 hover:scale-105 ${
              showVocalAssistant
                ? "bg-red-500 hover:bg-red-600 border-red-450 text-white"
                : "bg-indigo-600 hover:bg-indigo-700 border-indigo-500 text-white animate-bounce"
            }`}
            id="vocal_assistant_toggle_btn"
          >
            <Mic className="h-4.5 w-4.5" />
            <span>{showVocalAssistant ? "Close Assistant" : "मराठी / ENG Voice Assistant"}</span>
          </button>
        </div>
      )}
    </div>
  );
}

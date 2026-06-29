import React from "react";
import { Award, Trophy, Check, User, ShieldAlert, Star, Compass, Sparkles } from "lucide-react";
import { CitizenHero } from "../types";

interface LeaderboardProps {
  citizens: CitizenHero[];
}

export default function Leaderboard({ citizens }: LeaderboardProps) {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 h-full" id="citizen-leaderboard-pane">
      {/* Left Bento: Explainer & Badge Showcase */}
      <div className="lg:col-span-4 bg-gradient-to-b from-white to-slate-50 border border-slate-200 p-6 rounded-[24px] flex flex-col justify-between space-y-6 shadow-sm">
        <div className="space-y-4">
          <div className="p-3 bg-amber-50 border border-amber-100 text-amber-600 rounded-2xl w-fit">
            <Trophy className="w-6 h-6" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-slate-800 font-sans tracking-tight">Citizen Heroes Gamification</h3>
            <p className="text-xs text-slate-500 mt-1">
              Active citizens are rewarded with points and level upgrades for identifying and resolving infrastructure bottlenecks in Mumbai.
            </p>
          </div>
        </div>

        {/* Gamification Points Structure list */}
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm space-y-2.5 text-xs text-slate-600 font-sans">
          <span className="text-[10px] font-mono font-bold text-slate-400 uppercase tracking-wider block mb-1">XP Points Matrix</span>
          <div className="flex justify-between items-center py-1 border-b border-slate-100">
            <span>Report a New Issue</span>
            <span className="text-amber-600 font-mono font-bold">+50 XP</span>
          </div>
          <div className="flex justify-between items-center py-1 border-b border-slate-100">
            <span>Citizen Sign-off / Verify</span>
            <span className="text-indigo-600 font-mono font-bold">+15 XP</span>
          </div>
          <div className="flex justify-between items-center py-1 border-b border-slate-100">
            <span>Submit Issue Resolution</span>
            <span className="text-emerald-600 font-mono font-bold">+150 XP</span>
          </div>
          <div className="flex justify-between items-center py-1">
            <span>Community Consensus Bonus</span>
            <span className="text-purple-600 font-mono font-bold">+10 XP</span>
          </div>
        </div>

        {/* Dynamic Progression Badges */}
        <div className="space-y-2">
          <span className="text-[10px] font-mono font-bold text-slate-400 uppercase tracking-wider block">Elite Civic Badges</span>
          <div className="grid grid-cols-2 gap-2 text-[10px] font-semibold text-slate-600">
            <div className="flex items-center gap-1.5 p-2 bg-amber-50 rounded-xl border border-amber-100">
              <Star className="w-3.5 h-3.5 text-amber-500" />
              <span>Grand Guardian</span>
            </div>
            <div className="flex items-center gap-1.5 p-2 bg-sky-50 rounded-xl border border-sky-100">
              <Star className="w-3.5 h-3.5 text-sky-500" />
              <span>Safety Sentinel</span>
            </div>
            <div className="flex items-center gap-1.5 p-2 bg-emerald-50 rounded-xl border border-emerald-100">
              <Star className="w-3.5 h-3.5 text-emerald-500" />
              <span>Pothole Patrol</span>
            </div>
            <div className="flex items-center gap-1.5 p-2 bg-purple-50 rounded-xl border border-purple-100">
              <Star className="w-3.5 h-3.5 text-purple-500" />
              <span>Eco Watcher</span>
            </div>
          </div>
        </div>
      </div>

      {/* Right Column: Leaderboard Scores List */}
      <div className="lg:col-span-8 bg-white border border-slate-200 p-6 rounded-[24px] flex flex-col justify-between shadow-sm">
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <div>
              <h4 className="text-sm font-bold text-slate-800">Neighborhood Leaderboard</h4>
              <p className="text-xs text-slate-500">Top citizen volunteers in Mumbai Wards</p>
            </div>
            <div className="flex items-center gap-1 bg-indigo-50 border border-indigo-100 text-indigo-600 px-3 py-1 rounded-xl text-xs font-semibold">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Seeding Active Session</span>
            </div>
          </div>

          {/* Scores Table */}
          <div className="space-y-2.5 overflow-y-auto max-h-[380px] pr-1">
            {citizens.map((citizen, idx) => {
              const isTopThree = idx < 3;
              const trophyColors = ["text-amber-500", "text-slate-400", "text-amber-700"];
              
              return (
                <div
                  key={citizen.id}
                  className="p-4 bg-slate-50/50 rounded-2xl border border-slate-200 hover:border-slate-300 transition flex items-center justify-between gap-4"
                >
                  <div className="flex items-center gap-4 min-w-0">
                    {/* Rank Number or Trophy */}
                    <div className="w-8 h-8 shrink-0 flex items-center justify-center font-mono font-bold text-xs bg-white rounded-xl border border-slate-200 text-slate-600">
                      {isTopThree ? (
                        <Trophy className={`w-4 h-4 ${trophyColors[idx]}`} />
                      ) : (
                        idx + 1
                      )}
                    </div>

                    {/* Citizen Info */}
                    <div className="min-w-0">
                      <h5 className="text-xs font-extrabold text-slate-800 truncate">{citizen.name}</h5>
                      <span className="text-[10px] text-slate-400 block font-mono">{citizen.level}</span>
                    </div>
                  </div>

                  {/* Citizen Stats */}
                  <div className="flex items-center gap-6 font-mono">
                    <div className="text-right hidden sm:block">
                      <span className="text-[9px] text-slate-400 uppercase block">Reports</span>
                      <span className="text-xs text-slate-700 font-bold">{citizen.reportsCount}</span>
                    </div>
                    
                    <div className="text-right hidden sm:block">
                      <span className="text-[9px] text-slate-400 uppercase block">Sign-offs</span>
                      <span className="text-xs text-slate-700 font-bold">{citizen.verificationsCount}</span>
                    </div>

                    <div className="text-right">
                      <span className="text-[9px] text-indigo-500 uppercase font-bold block">XP Points</span>
                      <span className="text-xs text-indigo-650 font-extrabold">{citizen.points}</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Footer info card */}
        <p className="text-[10px] text-slate-400 font-medium mt-4 text-center leading-relaxed">
          Leaderboard lists verified citizens. Points are audited by municipal and local consensus nodes.
        </p>
      </div>
    </div>
  );
}

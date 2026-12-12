"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Flame, Loader2, MessageCircle, UserRound } from "lucide-react";
import { useApp, type TabId } from "./AppProvider";
import { AuthScreen } from "./AuthScreen";
import { DiscoverTab } from "./discover/DiscoverTab";
import { MatchesTab } from "./matches/MatchesTab";
import { MatchOverlay } from "./matches/MatchOverlay";
import { ProfileTab } from "./profile/ProfileTab";

const TABS: { id: TabId; label: string; icon: typeof Flame }[] = [
  { id: "discover", label: "Discover", icon: Flame },
  { id: "matches", label: "Matches", icon: MessageCircle },
  { id: "profile", label: "Profile", icon: UserRound },
];

export function AppShell() {
  const { ready, authUser, backend, tab, setTab, unreadTotal, persona, toast } = useApp();

  return (
    <div className="min-h-[100dvh] w-full sm:py-6">
      <div
        data-testid="app-shell"
        className="relative mx-auto flex h-[100dvh] max-w-[430px] flex-col overflow-hidden bg-canvas sm:h-[min(100dvh-3rem,932px)] sm:rounded-[2.5rem] sm:border sm:border-slate-200 sm:shadow-2xl"
      >
        {!ready ? (
          <div className="flex flex-1 items-center justify-center text-indigo-600" data-testid="app-loading">
            <Loader2 className="animate-spin" />
          </div>
        ) : !authUser ? (
          <AuthScreen />
        ) : (
          <>
            {backend?.mode === "demo" && (
              <div className="pt-safe bg-indigo-600 text-center text-[11px] font-semibold tracking-wide text-white" data-testid="demo-banner">
                <span className="inline-block py-1">LOCAL DEMO MODE · {persona === "seeker" ? "TALENT" : "HIRING LEAD"}</span>
              </div>
            )}
            <main className={`relative flex-1 overflow-hidden ${backend?.mode === "demo" ? "" : "pt-safe"}`}>
              {tab === "discover" && <DiscoverTab />}
              {tab === "matches" && <MatchesTab />}
              {tab === "profile" && <ProfileTab />}
            </main>

            <nav className="pb-safe border-t border-slate-200 bg-white" data-testid="bottom-nav">
              <div className="flex">
                {TABS.map(({ id, label, icon: Icon }) => {
                  const active = tab === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      data-testid={`tab-${id}`}
                      aria-current={active ? "page" : undefined}
                      onClick={() => setTab(id)}
                      className={`relative flex flex-1 flex-col items-center gap-0.5 py-2.5 text-[11px] font-semibold transition-colors ${
                        active ? "text-indigo-600" : "text-slate-400 hover:text-slate-600"
                      }`}
                    >
                      <span className="relative">
                        <Icon size={24} strokeWidth={active ? 2.4 : 2} />
                        {id === "matches" && unreadTotal > 0 && (
                          <span
                            data-testid="matches-unread-badge"
                            className="absolute -right-2.5 -top-1.5 min-w-[18px] rounded-full bg-rose-500 px-1 text-center text-[10px] font-bold leading-[18px] text-white"
                          >
                            {unreadTotal > 9 ? "9+" : unreadTotal}
                          </span>
                        )}
                      </span>
                      {id === "profile" ? (persona === "recruiter" ? "Roles" : "Profile") : label}
                    </button>
                  );
                })}
              </div>
            </nav>

            <MatchOverlay />
          </>
        )}

        <AnimatePresence>
          {toast && (
            <motion.div
              key={toast}
              data-testid="toast"
              initial={{ opacity: 0, y: -12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              className="pointer-events-none absolute left-4 right-4 top-[calc(env(safe-area-inset-top)+2.5rem)] z-50 rounded-2xl bg-slate-900 px-4 py-3 text-center text-sm font-medium text-white shadow-lg"
            >
              {toast}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

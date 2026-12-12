"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { loadMatchService, type MatchBackend, type MatchView, type SessionUser } from "@/services/matchService";
import { swipeId, type Job, type Match, type Persona, type Swipe, type SwipeDirection, type UserProfile } from "@/types/domain";

export type TabId = "discover" | "matches" | "profile";

interface SwipeHistoryEntry {
  actorId: string;
  targetId: string;
  jobId: string;
}

interface AppState {
  backend: MatchBackend | null;
  ready: boolean;
  authUser: SessionUser | null;
  me: UserProfile | null;
  persona: Persona;
  jobs: Job[];
  seekers: UserProfile[];
  swipes: Swipe[];
  matches: MatchView[];
  unreadTotal: number;
  myJobs: Job[];
  activeJobId: string | null;
  setActiveJobId: (id: string | null) => void;
  tab: TabId;
  setTab: (t: TabId) => void;
  openChatId: string | null;
  openChat: (matchId: string | null) => void;
  celebration: Match | null;
  dismissCelebration: () => void;
  toast: string | null;
  showToast: (msg: string) => void;
  canRewind: boolean;
  swipe: (targetId: string, jobId: string, direction: SwipeDirection) => Promise<void>;
  rewind: () => Promise<void>;
  switchPersona: (role: Persona) => Promise<void>;
}

const Ctx = createContext<AppState | null>(null);

export function useApp(): AppState {
  const v = useContext(Ctx);
  if (!v) throw new Error("useApp must be used inside <AppProvider>");
  return v;
}

const seenKey = (uid: string) => `jobswipe-seen-matches-${uid}`;
const readSeen = (uid: string): Set<string> => {
  try {
    return new Set(JSON.parse(localStorage.getItem(seenKey(uid)) ?? "[]") as string[]);
  } catch {
    return new Set();
  }
};
const writeSeen = (uid: string, s: Set<string>) => {
  try {
    localStorage.setItem(seenKey(uid), JSON.stringify([...s]));
  } catch {
    /* ignore */
  }
};

export function AppProvider({ children }: { children: ReactNode }) {
  const [backend, setBackend] = useState<MatchBackend | null>(null);
  const [authUser, setAuthUser] = useState<SessionUser | null>(null);
  const [authResolved, setAuthResolved] = useState(false);
  const [me, setMe] = useState<UserProfile | null>(null);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [seekers, setSeekers] = useState<UserProfile[]>([]);
  const [remoteSwipes, setRemoteSwipes] = useState<Swipe[]>([]);
  const [optimistic, setOptimistic] = useState<Record<string, Swipe | null>>({});
  const [matches, setMatches] = useState<MatchView[]>([]);
  const [activeJobId, setActiveJobId] = useState<string | null>(null);
  const [tab, setTab] = useState<TabId>("discover");
  const [openChatId, setOpenChatId] = useState<string | null>(null);
  const [celebration, setCelebration] = useState<Match | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [history, setHistory] = useState<SwipeHistoryEntry[]>([]);
  const toastTimer = useRef<number | undefined>(undefined);

  const uid = authUser?.uid ?? null;
  const persona: Persona = me?.activeRole ?? "seeker";

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 2600);
  }, []);

  // Boot backend (client only).
  useEffect(() => {
    let alive = true;
    loadMatchService().then((b) => alive && setBackend(b));
    return () => {
      alive = false;
    };
  }, []);

  // Auth.
  useEffect(() => {
    if (!backend) return;
    return backend.onAuthChange((u) => {
      setAuthUser(u);
      setAuthResolved(true);
      setHistory([]);
      setOptimistic({});
      setOpenChatId(null);
    });
  }, [backend]);

  // Profile + global collections.
  useEffect(() => {
    if (!backend || !uid) return;
    const subs = [
      backend.subscribeUser(uid, setMe),
      backend.subscribeJobs(setJobs),
      backend.subscribeSeekers(setSeekers),
      backend.subscribeMatches(uid, setMatches),
    ];
    return () => subs.forEach((u) => u());
  }, [backend, uid]);

  const myJobs = useMemo(() => jobs.filter((j) => j.recruiterId === uid), [jobs, uid]);
  const myJobIdsKey = myJobs.map((j) => j.jobId).sort().join(",");

  // Swipes (depends on own job ids for recruiter-side mutual detection).
  useEffect(() => {
    if (!backend || !uid) return;
    const ids = myJobIdsKey ? myJobIdsKey.split(",") : [];
    return backend.subscribeSwipes(uid, ids, (s) => {
      setRemoteSwipes(s);
      // Drop optimistic entries the server has now confirmed.
      setOptimistic((prev) => {
        const confirmed = new Set(s.map((x) => swipeId(x.actorId, x.targetId, x.jobId)));
        const next: Record<string, Swipe | null> = {};
        for (const [k, v] of Object.entries(prev)) {
          if (v === null ? confirmed.has(k) : !confirmed.has(k)) next[k] = v;
        }
        return next;
      });
    });
  }, [backend, uid, myJobIdsKey]);

  const swipes = useMemo(() => {
    const map = new Map(remoteSwipes.map((s) => [swipeId(s.actorId, s.targetId, s.jobId), s]));
    for (const [k, v] of Object.entries(optimistic)) {
      if (v) map.set(k, v);
      else map.delete(k);
    }
    return [...map.values()];
  }, [remoteSwipes, optimistic]);

  // Keep an active job selected for hiring leads.
  const activeMyJobs = useMemo(() => myJobs.filter((j) => j.isActive), [myJobs]);
  const effectiveActiveJobId =
    activeJobId && activeMyJobs.some((j) => j.jobId === activeJobId) ? activeJobId : (activeMyJobs[0]?.jobId ?? null);

  // Celebrate matches this user hasn't seen yet (including ones created by the other side).
  useEffect(() => {
    if (!uid || celebration) return;
    const seen = readSeen(uid);
    const fresh = matches.find((m) => !seen.has(m.matchId));
    if (fresh) {
      seen.add(fresh.matchId);
      writeSeen(uid, seen);
      // eslint-disable-next-line react-hooks/set-state-in-effect -- reacting to an external realtime snapshot
      setCelebration(fresh);
    }
  }, [matches, uid, celebration]);

  const swipe = useCallback(
    async (targetId: string, jobId: string, direction: SwipeDirection) => {
      if (!backend || !uid) return;
      const key = swipeId(uid, targetId, jobId);
      setOptimistic((p) => ({ ...p, [key]: { actorId: uid, targetId, jobId, direction, createdAt: Date.now() } }));
      setHistory((h) => [...h.slice(-19), { actorId: uid, targetId, jobId }]);
      try {
        const res = await backend.recordSwipe({ actorId: uid, targetId, jobId, direction });
        if (res.match) {
          const seen = readSeen(uid);
          seen.add(res.match.matchId);
          writeSeen(uid, seen);
          setCelebration(res.match);
        }
      } catch (e) {
        setOptimistic((p) => {
          const n = { ...p };
          delete n[key];
          return n;
        });
        showToast(e instanceof Error ? e.message : "Swipe failed");
      }
    },
    [backend, uid, showToast],
  );

  const rewind = useCallback(async () => {
    if (!backend || history.length === 0) return;
    const last = history[history.length - 1];
    const ok = await backend.undoSwipe(last);
    setHistory((h) => h.slice(0, -1));
    if (!ok) {
      showToast("That swipe became a match, so it can't be rewound.");
      return;
    }
    setOptimistic((p) => ({ ...p, [swipeId(last.actorId, last.targetId, last.jobId)]: null }));
  }, [backend, history, showToast]);

  const switchPersona = useCallback(
    async (role: Persona) => {
      if (!backend || !uid) return;
      await backend.switchPersona(uid, role);
      setTab("discover");
      showToast(role === "seeker" ? "Switched to Talent" : "Switched to Hiring Lead");
    },
    [backend, uid, showToast],
  );

  const openChat = useCallback((matchId: string | null) => {
    setOpenChatId(matchId);
    if (matchId) setTab("matches");
  }, []);

  const unreadTotal = matches.reduce((n, m) => n + m.unreadCount, 0);
  const canRewind = history.length > 0;

  const value: AppState = {
    backend,
    ready: Boolean(backend) && authResolved && (!authUser || Boolean(me)),
    authUser,
    me,
    persona,
    jobs,
    seekers,
    swipes,
    matches,
    unreadTotal,
    myJobs,
    activeJobId: effectiveActiveJobId,
    setActiveJobId,
    tab,
    setTab,
    openChatId,
    openChat,
    celebration,
    dismissCelebration: () => setCelebration(null),
    toast,
    showToast,
    canRewind,
    swipe,
    rewind,
    switchPersona,
  };

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

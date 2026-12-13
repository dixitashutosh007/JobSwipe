// Local Demo Mode backend: in-memory state persisted to localStorage, with
// cross-tab sync via the `storage` event (open two tabs, one per persona).
import { SEED_JOBS, SEED_SWIPES, SEED_USERS, DEMO_RECRUITER_ID, DEMO_SEEKER_ID } from "@/data/seed";
import { computeFitment } from "@/lib/matching/fitment";
import {
  matchIdFor,
  swipeId,
  type Job,
  type Match,
  type Message,
  type Persona,
  type Swipe,
  type UserProfile,
} from "@/types/domain";
import type { MatchBackend, MatchView, SessionUser, SwipeInput, SwipeResult, Unsubscribe } from "./types";

// v2: LTM Cloud & Infra dataset (20 roles, 100 talent). Bump when seeds change so stale state never masks them.
const STORAGE_KEY = "jobswipe-demo-v2";
const LEGACY_KEYS = ["jobswipe-demo-v1"];

interface DemoState {
  version: 1;
  users: Record<string, UserProfile>;
  jobs: Record<string, Job>;
  swipes: Record<string, Swipe>;
  matches: Record<string, Match>;
  messages: Record<string, Message[]>;
  session: { persona: Persona; seekerId: string; recruiterId: string };
}

const clone = <T,>(v: T): T => JSON.parse(JSON.stringify(v)) as T;

function seedState(): DemoState {
  const byKey = <T,>(arr: T[], key: (t: T) => string) =>
    Object.fromEntries(arr.map((t) => [key(t), clone(t)])) as Record<string, T>;
  return {
    version: 1,
    users: byKey(SEED_USERS, (u) => u.uid),
    jobs: byKey(SEED_JOBS, (j) => j.jobId),
    swipes: byKey(SEED_SWIPES, (s) => swipeId(s.actorId, s.targetId, s.jobId)),
    matches: {},
    messages: {},
    session: { persona: "seeker", seekerId: DEMO_SEEKER_ID, recruiterId: DEMO_RECRUITER_ID },
  };
}

const AUTO_REPLIES = [
  "Thanks for reaching out! Happy to chat this week. What times work for you?",
  "Great to match! I'd love to hear more about what you're looking for next.",
  "Sounds good. I'll share a few slots for a 20-minute intro call.",
];

export class DemoBackend implements MatchBackend {
  readonly mode = "demo" as const;
  private state: DemoState;
  private listeners = new Set<() => void>();
  private idCounter = 0;
  private scheduledReplies: Record<string, number> = {};

  constructor() {
    this.state = this.load();
    if (typeof window !== "undefined") {
      window.addEventListener("storage", (e) => {
        if (e.key === STORAGE_KEY) {
          this.state = this.load();
          this.emit(false);
        }
      });
    }
  }

  // ------------------------------------------------------------------ infra
  private load(): DemoState {
    if (typeof window === "undefined") return seedState();
    try {
      for (const k of LEGACY_KEYS) window.localStorage.removeItem(k);
    } catch {
      /* storage unavailable */
    }
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as DemoState;
        if (parsed.version === 1) return parsed;
      }
    } catch {
      /* corrupted storage: reseed */
    }
    const fresh = seedState();
    this.persist(fresh);
    return fresh;
  }

  private persist(s: DemoState = this.state) {
    if (typeof window === "undefined") return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(s));
    } catch {
      /* quota exceeded: keep in memory */
    }
  }

  private emit(save = true) {
    if (save) this.persist();
    // Async to mimic onSnapshot and avoid setState-during-render.
    queueMicrotask(() => this.listeners.forEach((l) => l()));
  }

  private watch<T>(select: () => T, cb: (v: T) => void): Unsubscribe {
    const run = () => cb(clone(select()));
    this.listeners.add(run);
    queueMicrotask(run);
    return () => {
      this.listeners.delete(run);
    };
  }

  private newId(prefix: string) {
    this.idCounter += 1;
    return `${prefix}-${Date.now().toString(36)}-${this.idCounter}-${Math.random().toString(36).slice(2, 6)}`;
  }

  private currentUid() {
    const s = this.state.session;
    return s.persona === "seeker" ? s.seekerId : s.recruiterId;
  }

  // ------------------------------------------------------------------ auth
  onAuthChange(cb: (user: SessionUser | null) => void): Unsubscribe {
    let last = "";
    return this.watch(
      () => this.currentUid(),
      (uid) => {
        if (uid !== last) {
          last = uid;
          cb({ uid, email: `${uid}@demo.jobswipe.app` });
        }
      },
    );
  }
  async signInWithEmail() {}
  async signUpWithEmail() {}
  async signInWithGoogle() {}
  async signOut() {}

  demoIdentities() {
    return { seekerId: this.state.session.seekerId, recruiterId: this.state.session.recruiterId };
  }

  setDemoIdentity(role: Persona, uid: string) {
    if (role === "seeker") this.state.session.seekerId = uid;
    else this.state.session.recruiterId = uid;
    this.state.session.persona = role;
    this.emit();
  }

  async resetDemo() {
    this.state = seedState();
    this.emit();
  }

  // ------------------------------------------------------------------ profiles
  subscribeUser(uid: string, cb: (u: UserProfile | null) => void): Unsubscribe {
    return this.watch(() => this.state.users[uid] ?? null, cb);
  }

  subscribeSeekers(cb: (seekers: UserProfile[]) => void): Unsubscribe {
    return this.watch(
      () => Object.values(this.state.users).filter((u) => u.activeRole === "seeker"),
      cb,
    );
  }

  async updateProfile(uid: string, patch: Partial<UserProfile>) {
    const u = this.state.users[uid];
    if (!u) return;
    this.state.users[uid] = { ...u, ...patch, uid };
    this.emit();
  }

  async switchPersona(_uid: string, role: Persona) {
    this.state.session.persona = role;
    this.emit();
  }

  // ------------------------------------------------------------------ jobs
  subscribeJobs(cb: (jobs: Job[]) => void): Unsubscribe {
    return this.watch(() => Object.values(this.state.jobs), cb);
  }

  async saveJob(job: Job) {
    const jobId = job.jobId || this.newId("job");
    this.state.jobs[jobId] = { ...job, jobId };
    this.emit();
  }

  async setJobActive(jobId: string, isActive: boolean) {
    const j = this.state.jobs[jobId];
    if (!j) return;
    this.state.jobs[jobId] = { ...j, isActive };
    this.emit();
  }

  // ------------------------------------------------------------------ swipes
  subscribeSwipes(uid: string, ownJobIds: string[], cb: (swipes: Swipe[]) => void): Unsubscribe {
    const own = new Set(ownJobIds);
    return this.watch(
      () =>
        Object.values(this.state.swipes).filter(
          (s) => s.actorId === uid || s.targetId === uid || (own.has(s.jobId) && s.targetId === s.jobId),
        ),
      cb,
    );
  }

  async recordSwipe(input: SwipeInput): Promise<SwipeResult> {
    const swipe: Swipe = { ...input, createdAt: Date.now() };
    this.state.swipes[swipeId(input.actorId, input.targetId, input.jobId)] = swipe;

    let match: Match | null = null;
    const job = this.state.jobs[input.jobId];
    if (input.direction === "right" && job) {
      const isSeekerSwipe = input.targetId === input.jobId;
      const seekerId = isSeekerSwipe ? input.actorId : input.targetId;
      const counterpart = isSeekerSwipe
        ? this.state.swipes[swipeId(job.recruiterId, seekerId, job.jobId)]
        : this.state.swipes[swipeId(seekerId, job.jobId, job.jobId)];
      const id = matchIdFor(job.jobId, seekerId);
      if (counterpart?.direction === "right" && !this.state.matches[id]) {
        const seeker = this.state.users[seekerId];
        match = {
          matchId: id,
          jobId: job.jobId,
          jobTitle: job.roleTitle,
          companyName: job.companyName,
          recruiterId: job.recruiterId,
          seekerId,
          fitmentScore: seeker ? computeFitment(seeker, job).score : 0,
          createdAt: Date.now(),
          lastMessage: "",
          seekerName: seeker?.name ?? "",
          seekerAvatarUrl: seeker?.avatarUrl ?? "",
          recruiterName: job.recruiterName,
          lastMessageAt: Date.now(),
          unreadCounts: { [job.recruiterId]: 0, [seekerId]: 0 },
        };
        this.state.matches[id] = match;
        this.state.messages[id] = [];
      }
    }
    this.emit();
    return { swipe, match: match ? clone(match) : null };
  }

  async undoSwipe(input: Omit<SwipeInput, "direction">) {
    const id = swipeId(input.actorId, input.targetId, input.jobId);
    if (!this.state.swipes[id]) return false;
    const seekerId = input.targetId === input.jobId ? input.actorId : input.targetId;
    if (this.state.matches[matchIdFor(input.jobId, seekerId)]) return false;
    delete this.state.swipes[id];
    this.emit();
    return true;
  }

  // ------------------------------------------------------------------ matches & chat
  subscribeMatches(uid: string, cb: (matches: MatchView[]) => void): Unsubscribe {
    return this.watch(
      () =>
        Object.values(this.state.matches)
          .filter((m) => m.seekerId === uid || m.recruiterId === uid)
          .map((m) => ({ ...m, unreadCount: m.unreadCounts?.[uid] ?? 0 }))
          .sort((a, b) => (b.lastMessageAt ?? b.createdAt) - (a.lastMessageAt ?? a.createdAt)),
      cb,
    );
  }

  subscribeMessages(matchId: string, cb: (messages: Message[]) => void): Unsubscribe {
    return this.watch(() => this.state.messages[matchId] ?? [], cb);
  }

  private pushMessage(matchId: string, senderId: string, text: string) {
    const m = this.state.matches[matchId];
    if (!m) return;
    const msg: Message = { messageId: this.newId("msg"), senderId, text, createdAt: Date.now(), read: false };
    (this.state.messages[matchId] ??= []).push(msg);
    const other = senderId === m.seekerId ? m.recruiterId : m.seekerId;
    const unread = { ...(m.unreadCounts ?? {}) };
    unread[other] = (unread[other] ?? 0) + 1;
    this.state.matches[matchId] = { ...m, lastMessage: text, lastMessageAt: msg.createdAt, unreadCounts: unread };
    this.emit();
  }

  async sendMessage(matchId: string, senderId: string, text: string) {
    const trimmed = text.trim();
    if (!trimmed) return;
    this.pushMessage(matchId, senderId, trimmed);

    // Simulated counterpart reply (first 3 messages) so chat feels live in a single tab.
    const m = this.state.matches[matchId];
    if (!m) return;
    const other = senderId === m.seekerId ? m.recruiterId : m.seekerId;
    const theirCount =
      (this.state.messages[matchId] ?? []).filter((x) => x.senderId === other).length +
      (this.scheduledReplies[matchId] ?? 0);
    if (theirCount < AUTO_REPLIES.length) {
      this.scheduledReplies[matchId] = (this.scheduledReplies[matchId] ?? 0) + 1;
      window.setTimeout(() => {
        this.scheduledReplies[matchId] -= 1;
        this.pushMessage(matchId, other, AUTO_REPLIES[theirCount]);
      }, 1400);
    }
  }

  async markRead(matchId: string, uid: string) {
    const m = this.state.matches[matchId];
    const msgs = this.state.messages[matchId];
    if (!m || !msgs) return;
    let changed = (m.unreadCounts?.[uid] ?? 0) !== 0;
    for (const msg of msgs) {
      if (msg.senderId !== uid && !msg.read) {
        msg.read = true;
        changed = true;
      }
    }
    if (!changed) return;
    this.state.matches[matchId] = { ...m, unreadCounts: { ...(m.unreadCounts ?? {}), [uid]: 0 } };
    this.emit();
  }
}

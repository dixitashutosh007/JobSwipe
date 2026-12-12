import type { Job, Match, Message, Persona, Swipe, UserProfile } from "@/types/domain";

export type Unsubscribe = () => void;
export type BackendMode = "demo" | "firebase";

export interface SessionUser {
  uid: string;
  email: string | null;
}

export interface SwipeInput {
  actorId: string;
  targetId: string;
  jobId: string;
  direction: Swipe["direction"];
}

export interface SwipeResult {
  swipe: Swipe;
  /** Set when this swipe completed a mutual right-swipe. */
  match: Match | null;
}

/** Match doc enriched with this viewer's unread count. */
export interface MatchView extends Match {
  unreadCount: number;
}

/**
 * Backend contract. Both the Firebase and the Local Demo implementations satisfy it,
 * so UI code never touches Firebase directly.
 */
export interface MatchBackend {
  readonly mode: BackendMode;

  // ---- auth ----
  onAuthChange(cb: (user: SessionUser | null) => void): Unsubscribe;
  signInWithEmail(email: string, password: string): Promise<void>;
  signUpWithEmail(email: string, password: string, name: string): Promise<void>;
  signInWithGoogle(): Promise<void>;
  signOut(): Promise<void>;

  // ---- profiles ----
  subscribeUser(uid: string, cb: (u: UserProfile | null) => void): Unsubscribe;
  subscribeSeekers(cb: (seekers: UserProfile[]) => void): Unsubscribe;
  updateProfile(uid: string, patch: Partial<UserProfile>): Promise<void>;
  /** Persona Switcher. Demo mode swaps demo identities; Firebase mode flips users/{uid}.activeRole. */
  switchPersona(uid: string, role: Persona): Promise<void>;

  // ---- jobs ----
  subscribeJobs(cb: (jobs: Job[]) => void): Unsubscribe;
  saveJob(job: Job): Promise<void>;
  setJobActive(jobId: string, isActive: boolean): Promise<void>;

  // ---- swipes & matches ----
  /** Swipes where the user is actor or target, plus swipes on the user's own jobs. */
  subscribeSwipes(uid: string, ownJobIds: string[], cb: (swipes: Swipe[]) => void): Unsubscribe;
  /** Atomically records the swipe and, if mutual, creates the match. */
  recordSwipe(input: SwipeInput): Promise<SwipeResult>;
  /** Rewind: removes the actor's swipe unless it already produced a match. */
  undoSwipe(input: Omit<SwipeInput, "direction">): Promise<boolean>;

  subscribeMatches(uid: string, cb: (matches: MatchView[]) => void): Unsubscribe;
  subscribeMessages(matchId: string, cb: (messages: Message[]) => void): Unsubscribe;
  sendMessage(matchId: string, senderId: string, text: string): Promise<void>;
  markRead(matchId: string, uid: string): Promise<void>;

  // ---- demo only ----
  resetDemo?(): Promise<void>;
  demoIdentities?(): { seekerId: string; recruiterId: string };
  setDemoIdentity?(role: Persona, uid: string): void;
}

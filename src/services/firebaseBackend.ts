// Firebase backend: Auth (Email/Password + Google) and Cloud Firestore realtime listeners.
// Loaded lazily by matchService only when NEXT_PUBLIC_FIREBASE_API_KEY is set.
import { initializeApp, getApps, type FirebaseApp } from "firebase/app";
import {
  createUserWithEmailAndPassword,
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut as fbSignOut,
  updateProfile as fbUpdateAuthProfile,
  type Auth,
} from "firebase/auth";
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getFirestore,
  increment,
  onSnapshot,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  getDocs,
  Timestamp,
  type DocumentData,
  type Firestore,
} from "firebase/firestore";
import { computeFitment } from "@/lib/matching/fitment";
import { matchIdFor, swipeId, type Job, type Match, type Message, type Persona, type Swipe, type UserProfile } from "@/types/domain";
import type { MatchBackend, MatchView, SessionUser, SwipeInput, SwipeResult, Unsubscribe } from "./types";

export const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};

/** Firestore Timestamp | number | null -> epoch millis. */
const toMillis = (v: unknown): number => {
  if (v instanceof Timestamp) return v.toMillis();
  if (typeof v === "number") return v;
  return Date.now(); // pending serverTimestamp() in local snapshot
};

const toSwipe = (d: DocumentData): Swipe => ({
  actorId: d.actorId,
  targetId: d.targetId,
  jobId: d.jobId,
  direction: d.direction,
  createdAt: toMillis(d.createdAt),
});

const toMatch = (d: DocumentData): Match => ({
  ...(d as Match),
  createdAt: toMillis(d.createdAt),
  lastMessageAt: d.lastMessageAt ? toMillis(d.lastMessageAt) : undefined,
});

export function blankProfile(uid: string, name: string): UserProfile {
  return {
    uid,
    name,
    avatarUrl: "",
    headline: "",
    currentCity: "",
    activeRole: "seeker",
    targetRole: "",
    experienceYears: 0,
    workMode: "Remote",
    expectedSalary: "",
    noticePeriod: "",
    skills: [],
    highlights: [
      { prompt: "Signature Win", answer: "" },
      { prompt: "I'm at my best when", answer: "" },
    ],
    bio: "",
  };
}

export class FirebaseBackend implements MatchBackend {
  readonly mode = "firebase" as const;
  private app: FirebaseApp;
  private auth: Auth;
  private db: Firestore;

  constructor() {
    this.app = getApps()[0] ?? initializeApp(firebaseConfig);
    this.auth = getAuth(this.app);
    this.db = getFirestore(this.app);
  }

  // ------------------------------------------------------------------ auth
  onAuthChange(cb: (user: SessionUser | null) => void): Unsubscribe {
    return onAuthStateChanged(this.auth, async (u) => {
      if (!u) return cb(null);
      await this.ensureProfile(u.uid, u.displayName ?? u.email?.split("@")[0] ?? "New user", u.photoURL ?? "");
      cb({ uid: u.uid, email: u.email });
    });
  }

  private async ensureProfile(uid: string, name: string, avatarUrl: string) {
    const ref = doc(this.db, "users", uid);
    const snap = await getDoc(ref);
    if (!snap.exists()) await setDoc(ref, { ...blankProfile(uid, name), avatarUrl });
  }

  async signInWithEmail(email: string, password: string) {
    await signInWithEmailAndPassword(this.auth, email, password);
  }

  async signUpWithEmail(email: string, password: string, name: string) {
    const cred = await createUserWithEmailAndPassword(this.auth, email, password);
    await fbUpdateAuthProfile(cred.user, { displayName: name });
    await this.ensureProfile(cred.user.uid, name, "");
  }

  async signInWithGoogle() {
    // NOTE: inside Capacitor native shells, swap for @capacitor-firebase/authentication (see HANDOFF_STATUS.md).
    await signInWithPopup(this.auth, new GoogleAuthProvider());
  }

  async signOut() {
    await fbSignOut(this.auth);
  }

  // ------------------------------------------------------------------ profiles
  subscribeUser(uid: string, cb: (u: UserProfile | null) => void): Unsubscribe {
    return onSnapshot(doc(this.db, "users", uid), (s) => cb(s.exists() ? (s.data() as UserProfile) : null));
  }

  subscribeSeekers(cb: (seekers: UserProfile[]) => void): Unsubscribe {
    const q = query(collection(this.db, "users"), where("activeRole", "==", "seeker"));
    return onSnapshot(q, (s) => cb(s.docs.map((d) => d.data() as UserProfile)));
  }

  async updateProfile(uid: string, patch: Partial<UserProfile>) {
    await setDoc(doc(this.db, "users", uid), { ...patch, uid }, { merge: true });
  }

  async switchPersona(uid: string, role: Persona) {
    await updateDoc(doc(this.db, "users", uid), { activeRole: role });
  }

  // ------------------------------------------------------------------ jobs
  subscribeJobs(cb: (jobs: Job[]) => void): Unsubscribe {
    // Seekers only need active jobs, recruiters need their own inactive ones too;
    // the volume is small enough to stream all and filter client-side.
    return onSnapshot(collection(this.db, "jobs"), (s) => cb(s.docs.map((d) => d.data() as Job)));
  }

  async saveJob(job: Job) {
    const ref = job.jobId ? doc(this.db, "jobs", job.jobId) : doc(collection(this.db, "jobs"));
    await setDoc(ref, { ...job, jobId: ref.id });
  }

  async setJobActive(jobId: string, isActive: boolean) {
    await updateDoc(doc(this.db, "jobs", jobId), { isActive });
  }

  // ------------------------------------------------------------------ swipes
  subscribeSwipes(uid: string, ownJobIds: string[], cb: (swipes: Swipe[]) => void): Unsubscribe {
    const buckets = new Map<string, Map<string, Swipe>>();
    const flush = () => {
      const all = new Map<string, Swipe>();
      buckets.forEach((b) => b.forEach((v, k) => all.set(k, v)));
      cb([...all.values()]);
    };
    const listen = (key: string, q: ReturnType<typeof query>) =>
      onSnapshot(q, (s) => {
        buckets.set(key, new Map(s.docs.map((d) => [d.id, toSwipe(d.data() as DocumentData)])));
        flush();
      });

    const col = collection(this.db, "swipes");
    const unsubs: Unsubscribe[] = [
      listen("actor", query(col, where("actorId", "==", uid))),
      listen("target", query(col, where("targetId", "==", uid))),
    ];
    // Firestore `in` supports up to 30 values per query.
    for (let i = 0; i < ownJobIds.length; i += 30) {
      const chunk = ownJobIds.slice(i, i + 30);
      unsubs.push(listen(`jobs-${i}`, query(col, where("targetId", "in", chunk))));
    }
    return () => unsubs.forEach((u) => u());
  }

  async recordSwipe(input: SwipeInput): Promise<SwipeResult> {
    const id = swipeId(input.actorId, input.targetId, input.jobId);
    const swipe: Swipe = { ...input, createdAt: Date.now() };

    const match = await runTransaction(this.db, async (tx) => {
      const jobSnap = await tx.get(doc(this.db, "jobs", input.jobId));
      const job = jobSnap.exists() ? (jobSnap.data() as Job) : null;
      const isSeekerSwipe = input.targetId === input.jobId;
      const seekerId = isSeekerSwipe ? input.actorId : input.targetId;

      let created: Match | null = null;
      if (input.direction === "right" && job) {
        const counterId = isSeekerSwipe
          ? swipeId(job.recruiterId, seekerId, job.jobId)
          : swipeId(seekerId, job.jobId, job.jobId);
        const [counterSnap, matchSnap, seekerSnap] = await Promise.all([
          tx.get(doc(this.db, "swipes", counterId)),
          tx.get(doc(this.db, "matches", matchIdFor(job.jobId, seekerId))),
          tx.get(doc(this.db, "users", seekerId)),
        ]);
        if (counterSnap.exists() && counterSnap.data().direction === "right" && !matchSnap.exists()) {
          const seeker = seekerSnap.exists() ? (seekerSnap.data() as UserProfile) : null;
          created = {
            matchId: matchSnap.id,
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
          tx.set(matchSnap.ref, { ...created, createdAt: serverTimestamp(), lastMessageAt: serverTimestamp() });
        }
      }
      tx.set(doc(this.db, "swipes", id), { ...input, createdAt: serverTimestamp() });
      return created;
    });

    return { swipe, match };
  }

  async undoSwipe(input: Omit<SwipeInput, "direction">) {
    const seekerId = input.targetId === input.jobId ? input.actorId : input.targetId;
    const m = await getDoc(doc(this.db, "matches", matchIdFor(input.jobId, seekerId)));
    if (m.exists()) return false;
    await deleteDoc(doc(this.db, "swipes", swipeId(input.actorId, input.targetId, input.jobId)));
    return true;
  }

  // ------------------------------------------------------------------ matches & chat
  subscribeMatches(uid: string, cb: (matches: MatchView[]) => void): Unsubscribe {
    const buckets: Record<string, Match[]> = { seeker: [], recruiter: [] };
    const flush = () => {
      const all = [...buckets.seeker, ...buckets.recruiter]
        .map((m) => ({ ...m, unreadCount: m.unreadCounts?.[uid] ?? 0 }))
        .sort((a, b) => (b.lastMessageAt ?? b.createdAt) - (a.lastMessageAt ?? a.createdAt));
      cb(all);
    };
    const col = collection(this.db, "matches");
    const u1 = onSnapshot(query(col, where("seekerId", "==", uid)), (s) => {
      buckets.seeker = s.docs.map((d) => toMatch(d.data()));
      flush();
    });
    const u2 = onSnapshot(query(col, where("recruiterId", "==", uid)), (s) => {
      buckets.recruiter = s.docs.map((d) => toMatch(d.data()));
      flush();
    });
    return () => {
      u1();
      u2();
    };
  }

  subscribeMessages(matchId: string, cb: (messages: Message[]) => void): Unsubscribe {
    const q = query(collection(this.db, "matches", matchId, "messages"), orderBy("createdAt", "asc"));
    return onSnapshot(q, (s) =>
      cb(
        s.docs.map((d) => {
          const x = d.data();
          return { messageId: d.id, senderId: x.senderId, text: x.text, read: !!x.read, createdAt: toMillis(x.createdAt) };
        }),
      ),
    );
  }

  async sendMessage(matchId: string, senderId: string, text: string) {
    const trimmed = text.trim();
    if (!trimmed) return;
    const mRef = doc(this.db, "matches", matchId);
    const m = await getDoc(mRef);
    if (!m.exists()) return;
    const data = m.data() as Match;
    const other = senderId === data.seekerId ? data.recruiterId : data.seekerId;
    await addDoc(collection(this.db, "matches", matchId, "messages"), {
      senderId,
      text: trimmed,
      createdAt: serverTimestamp(),
      read: false,
    });
    await updateDoc(mRef, {
      lastMessage: trimmed,
      lastMessageAt: serverTimestamp(),
      [`unreadCounts.${other}`]: increment(1),
    });
  }

  async markRead(matchId: string, uid: string) {
    const q = query(
      collection(this.db, "matches", matchId, "messages"),
      where("read", "==", false),
    );
    const snap = await getDocs(q);
    const batch = writeBatch(this.db);
    snap.docs.forEach((d) => {
      if (d.data().senderId !== uid) batch.update(d.ref, { read: true });
    });
    batch.update(doc(this.db, "matches", matchId), { [`unreadCounts.${uid}`]: 0 });
    await batch.commit();
  }
}

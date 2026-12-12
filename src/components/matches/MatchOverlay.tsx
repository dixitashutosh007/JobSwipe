"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Heart, MessageCircle } from "lucide-react";
import { useMemo } from "react";
import { useApp } from "../AppProvider";
import { Avatar, LogoMark } from "../ui";

const CONFETTI_COLORS = ["#10B981", "#4F46E5", "#F43F5E", "#F59E0B", "#38BDF8"];

/** Full-screen "It's a Match!" celebration. */
export function MatchOverlay() {
  const { celebration, dismissCelebration, openChat, me, persona } = useApp();

  const confetti = useMemo(
    () =>
      Array.from({ length: 28 }, (_, i) => ({
        id: i,
        left: (i * 37) % 100,
        delay: (i % 7) * 0.08,
        rotate: (i * 47) % 360,
        color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
        duration: 1.8 + ((i * 13) % 10) / 10,
      })),
    [],
  );

  const otherName = celebration
    ? persona === "seeker"
      ? (celebration.recruiterName ?? celebration.companyName)
      : (celebration.seekerName ?? "Candidate")
    : "";

  return (
    <AnimatePresence>
      {celebration && (
        <motion.div
          key={celebration.matchId}
          data-testid="match-modal"
          role="dialog"
          aria-label="It's a Match!"
          className="absolute inset-0 z-[60] flex flex-col items-center justify-center overflow-hidden bg-gradient-to-br from-indigo-600 via-violet-600 to-emerald-500 px-8 text-center text-white"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          {confetti.map((c) => (
            <motion.span
              key={c.id}
              className="absolute top-0 h-3 w-2 rounded-sm"
              style={{ left: `${c.left}%`, backgroundColor: c.color }}
              initial={{ y: -40, rotate: 0, opacity: 1 }}
              animate={{ y: 980, rotate: c.rotate + 360, opacity: [1, 1, 0] }}
              transition={{ duration: c.duration, delay: c.delay, ease: "easeIn" }}
            />
          ))}

          <motion.h2
            className="text-5xl font-black italic tracking-tight drop-shadow"
            initial={{ scale: 0.4, opacity: 0, rotate: -8 }}
            animate={{ scale: 1, opacity: 1, rotate: -4 }}
            transition={{ type: "spring", stiffness: 260, damping: 14, delay: 0.1 }}
          >
            It&apos;s a Match!
          </motion.h2>
          <p className="mt-3 text-[15px] text-white/90">
            You and <strong>{otherName}</strong> are both interested in
            <br />
            <strong>{celebration.jobTitle}</strong> at {celebration.companyName}
          </p>

          <div className="mt-8 flex items-center">
            <motion.div initial={{ x: -80, opacity: 0 }} animate={{ x: 10, opacity: 1 }} transition={{ type: "spring", delay: 0.2 }}>
              <div className="rounded-full ring-4 ring-white">
                <Avatar name={me?.name ?? "You"} url={me?.avatarUrl} size={96} />
              </div>
            </motion.div>
            <motion.div
              className="z-10 flex h-12 w-12 items-center justify-center rounded-full bg-white text-emerald-500 shadow-lg"
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ type: "spring", delay: 0.45 }}
            >
              <Heart fill="currentColor" />
            </motion.div>
            <motion.div initial={{ x: 80, opacity: 0 }} animate={{ x: -10, opacity: 1 }} transition={{ type: "spring", delay: 0.2 }}>
              <div className="rounded-full ring-4 ring-white">
                {persona === "seeker" ? (
                  <LogoMark name={celebration.companyName} size={96} />
                ) : (
                  <Avatar name={celebration.seekerName ?? "Candidate"} url={celebration.seekerAvatarUrl} size={96} />
                )}
              </div>
            </motion.div>
          </div>

          <span className="mt-6 rounded-full bg-white/20 px-3 py-1 text-sm font-bold" data-testid="match-fitment">
            {celebration.fitmentScore}% fit
          </span>

          <div className="mt-10 w-full space-y-3">
            <button
              data-testid="match-send-message"
              onClick={() => {
                dismissCelebration();
                openChat(celebration.matchId);
              }}
              className="flex w-full items-center justify-center gap-2 rounded-full bg-white py-3.5 font-bold text-indigo-700 shadow-lg transition active:scale-[0.98]"
            >
              <MessageCircle size={18} /> Send a message
            </button>
            <button
              data-testid="match-keep-swiping"
              onClick={dismissCelebration}
              className="w-full rounded-full border-2 border-white/70 py-3 font-semibold text-white transition active:scale-[0.98]"
            >
              Keep swiping
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

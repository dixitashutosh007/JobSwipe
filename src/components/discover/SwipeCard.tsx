"use client";

import { motion, useIsPresent, useMotionValue, useTransform, type PanInfo } from "framer-motion";
import type { ReactNode } from "react";
import type { SwipeDirection } from "@/types/domain";

const SWIPE_OFFSET = 110;
const SWIPE_VELOCITY = 550;

export const cardVariants = {
  enter: { scale: 0.94, y: 18, opacity: 0 },
  stacked: (depth: number) => ({
    scale: 1 - depth * 0.04,
    y: depth * 14,
    opacity: depth > 2 ? 0 : 1,
    transition: { type: "spring" as const, stiffness: 300, damping: 30 },
  }),
  exit: (dir: SwipeDirection | null) => ({
    x: dir === "right" ? 560 : dir === "left" ? -560 : 0,
    y: dir ? 40 : 0,
    rotate: dir === "right" ? 22 : dir === "left" ? -22 : 0,
    opacity: 0,
    transition: { duration: 0.32, ease: [0.32, 0.72, 0, 1] as const },
  }),
};

interface Props {
  depth: number;
  draggable: boolean;
  onSwipe: (dir: SwipeDirection) => void;
  testId: string;
  children: ReactNode;
}

export function SwipeCard({ depth, draggable, onSwipe, testId, children }: Props) {
  const isPresent = useIsPresent();
  const x = useMotionValue(0);
  const rotate = useTransform(x, [-240, 0, 240], [-14, 0, 14]);
  const likeOpacity = useTransform(x, [20, 110], [0, 1]);
  const passOpacity = useTransform(x, [-110, -20], [1, 0]);
  const likeGlow = useTransform(x, [0, 160], ["rgba(16,185,129,0)", "rgba(16,185,129,0.35)"]);
  const passGlow = useTransform(x, [-160, 0], ["rgba(244,63,94,0.35)", "rgba(244,63,94,0)"]);
  const likeRing = useTransform(likeGlow, (c) => `inset 0 0 0 4px ${c}`);
  const passRing = useTransform(passGlow, (c) => `inset 0 0 0 4px ${c}`);

  const handleDragEnd = (_: unknown, info: PanInfo) => {
    const { offset, velocity } = info;
    if (offset.x > SWIPE_OFFSET || velocity.x > SWIPE_VELOCITY) onSwipe("right");
    else if (offset.x < -SWIPE_OFFSET || velocity.x < -SWIPE_VELOCITY) onSwipe("left");
  };

  return (
    <motion.div
      // Exiting cards get a distinct test id so Playwright never sees two "top" cards.
      data-testid={isPresent ? testId : "swipe-card-exiting"}
      data-depth={depth}
      aria-hidden={!isPresent || depth > 0}
      className="absolute inset-0 will-change-transform"
      style={{ x, rotate, zIndex: 10 - depth, transformOrigin: "50% 90%" }}
      variants={cardVariants}
      initial="enter"
      animate="stacked"
      exit="exit"
      custom={depth}
      drag={draggable && isPresent ? "x" : false}
      dragElastic={0.9}
      dragSnapToOrigin
      dragTransition={{ bounceStiffness: 500, bounceDamping: 28 }}
      onDragEnd={handleDragEnd}
      whileTap={draggable ? { cursor: "grabbing" } : undefined}
    >
      <div className="relative h-full overflow-hidden rounded-[28px] border border-slate-200 bg-white shadow-[0_10px_40px_-12px_rgba(15,23,42,0.25)]">
        {children}

        {draggable && (
          <>
            <motion.div
              aria-hidden
              className="pointer-events-none absolute inset-0 rounded-[28px]"
              style={{ boxShadow: likeRing }}
            />
            <motion.div
              aria-hidden
              className="pointer-events-none absolute inset-0 rounded-[28px]"
              style={{ boxShadow: passRing }}
            />
            <motion.div
              data-testid="stamp-interested"
              style={{ opacity: likeOpacity }}
              className="pointer-events-none absolute left-5 top-8 -rotate-12 rounded-xl border-4 border-emerald-500 bg-white/80 px-3 py-1 text-3xl font-black tracking-wider text-emerald-500"
            >
              INTERESTED
            </motion.div>
            <motion.div
              data-testid="stamp-pass"
              style={{ opacity: passOpacity }}
              className="pointer-events-none absolute right-5 top-8 rotate-12 rounded-xl border-4 border-rose-500 bg-white/80 px-3 py-1 text-3xl font-black tracking-wider text-rose-500"
            >
              PASS
            </motion.div>
          </>
        )}
      </div>
    </motion.div>
  );
}

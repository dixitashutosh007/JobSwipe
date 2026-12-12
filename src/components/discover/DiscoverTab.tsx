"use client";

import { AnimatePresence } from "framer-motion";
import { Briefcase, Inbox, RotateCcw, SearchX } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { buildRecruiterDeck, buildSeekerDeck, type JobCardModel, type TalentCardModel } from "@/lib/matching/deck";
import type { SwipeDirection } from "@/types/domain";
import { useApp } from "../AppProvider";
import { EmptyState } from "../ui";
import { ActionDock } from "./ActionDock";
import { ActiveJobSelector } from "./ActiveJobSelector";
import { JobCardContent, TalentCardContent } from "./CardContent";
import { DetailsSheet } from "./DetailsSheet";
import { SwipeCard } from "./SwipeCard";

type DeckItem = { kind: "job"; key: string; card: JobCardModel } | { kind: "talent"; key: string; card: TalentCardModel };

export function DiscoverTab() {
  const { me, persona, jobs, seekers, swipes, myJobs, activeJobId, setActiveJobId, swipe, rewind, canRewind, setTab } =
    useApp();
  const [exitDir, setExitDir] = useState<SwipeDirection | null>(null);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const busy = useRef(false);

  const activeJobs = useMemo(() => myJobs.filter((j) => j.isActive), [myJobs]);
  const activeJob = activeJobs.find((j) => j.jobId === activeJobId) ?? null;

  const deck: DeckItem[] = useMemo(() => {
    if (!me) return [];
    if (persona === "seeker") {
      return buildSeekerDeck(me, jobs, swipes).map((card) => ({ kind: "job" as const, key: card.job.jobId, card }));
    }
    if (!activeJob) return [];
    return buildRecruiterDeck(me.uid, activeJob, seekers, swipes).map((card) => ({
      kind: "talent" as const,
      key: `${activeJob.jobId}:${card.seeker.uid}`,
      card,
    }));
  }, [me, persona, jobs, seekers, swipes, activeJob]);

  const top = deck[0] ?? null;

  const commit = useCallback(
    (dir: SwipeDirection) => {
      if (!top || busy.current) return;
      busy.current = true;
      setExitDir(dir);
      setDetailsOpen(false);
      const p =
        top.kind === "job"
          ? swipe(top.card.job.jobId, top.card.job.jobId, dir)
          : swipe(top.card.seeker.uid, activeJob!.jobId, dir);
      void p.finally(() => {
        busy.current = false;
      });
    },
    [top, swipe, activeJob],
  );

  // Desktop keyboard shortcuts.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (t && ["INPUT", "TEXTAREA", "SELECT"].includes(t.tagName)) return;
      if (e.key === "ArrowRight") commit("right");
      else if (e.key === "ArrowLeft") commit("left");
      else if (e.key === "ArrowUp") setDetailsOpen(true);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [commit]);

  const header = (
    <div className="shrink-0 px-4 pb-2 pt-3">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">
          Job<span className="text-indigo-600">Swipe</span>
        </h1>
        <span
          data-testid="discover-persona-label"
          className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
            persona === "seeker" ? "bg-indigo-50 text-indigo-700" : "bg-emerald-50 text-emerald-700"
          }`}
        >
          {persona === "seeker" ? "Talent" : "Hiring Lead"}
        </span>
      </div>
      {persona === "recruiter" && activeJobs.length > 0 && (
        <div className="mt-2.5">
          <ActiveJobSelector jobs={activeJobs} value={activeJobId} onChange={setActiveJobId} />
        </div>
      )}
    </div>
  );

  if (persona === "recruiter" && activeJobs.length === 0) {
    return (
      <div className="flex h-full flex-col">
        {header}
        <EmptyState
          icon={<Briefcase />}
          title="No active roles"
          body="Create or activate a role to start reviewing talent for it."
        >
          <button
            data-testid="discover-go-roles"
            onClick={() => setTab("profile")}
            className="rounded-full bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white"
          >
            Manage roles
          </button>
        </EmptyState>
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col" data-testid="discover-tab">
      {header}
      <div className="relative flex-1 px-3 pb-3">
        <div
          key={persona === "seeker" ? `seeker:${me?.uid}` : `recruiter:${activeJob?.jobId}`}
          className="relative h-full"
          data-testid="card-stack"
          data-count={deck.length}
        >
          <AnimatePresence custom={exitDir} initial={false} onExitComplete={() => setExitDir(null)}>
            {deck
              .slice(0, 3)
              .map((item, depth) => (
                <SwipeCard
                  key={item.key}
                  depth={depth}
                  draggable={depth === 0}
                  onSwipe={commit}
                  testId={depth === 0 ? "swipe-card-top" : `swipe-card-${depth}`}
                >
                  {item.kind === "job" ? (
                    <JobCardContent card={item.card} onDetails={() => setDetailsOpen(true)} />
                  ) : (
                    <TalentCardContent card={item.card} onDetails={() => setDetailsOpen(true)} />
                  )}
                </SwipeCard>
              ))
              .reverse()}
          </AnimatePresence>

          {deck.length === 0 && (
            <div className="absolute inset-0" data-testid="deck-empty">
              <EmptyState
                icon={persona === "seeker" ? <SearchX /> : <Inbox />}
                title="You're all caught up"
                body={
                  persona === "seeker"
                    ? "No more roles pass your deal-breakers right now. Check back soon or widen your profile."
                    : "No more talent passes this role's deal-breakers. Try another role or relax requirements."
                }
              >
                {canRewind && (
                  <button
                    onClick={() => void rewind()}
                    className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700"
                  >
                    <RotateCcw size={14} /> Rewind last swipe
                  </button>
                )}
              </EmptyState>
            </div>
          )}
        </div>

        {deck.length > 0 && (
          <ActionDock
            disabled={!top}
            canRewind={canRewind}
            onRewind={() => void rewind()}
            onPass={() => commit("left")}
            onDetails={() => setDetailsOpen(true)}
            onInterested={() => commit("right")}
          />
        )}
      </div>

      <DetailsSheet
        open={detailsOpen}
        onClose={() => setDetailsOpen(false)}
        item={top ? (top.kind === "job" ? { kind: "job", card: top.card } : { kind: "talent", card: top.card }) : null}
      />
    </div>
  );
}

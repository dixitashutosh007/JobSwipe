"use client";

import { ChevronUp, Heart, RotateCcw, X } from "lucide-react";

interface Props {
  disabled: boolean;
  canRewind: boolean;
  onRewind: () => void;
  onPass: () => void;
  onDetails: () => void;
  onInterested: () => void;
}

const base =
  "flex items-center justify-center rounded-full bg-white shadow-[0_6px_20px_-6px_rgba(15,23,42,0.35)] ring-1 ring-slate-200 transition active:scale-90 disabled:opacity-40 disabled:active:scale-100";

export function ActionDock({ disabled, canRewind, onRewind, onPass, onDetails, onInterested }: Props) {
  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-4 z-20 flex items-center justify-center gap-4" data-testid="action-dock">
      <button
        type="button"
        aria-label="Rewind"
        data-testid="swipe-rewind"
        disabled={!canRewind}
        onClick={onRewind}
        className={`${base} pointer-events-auto h-12 w-12 text-amber-500`}
      >
        <RotateCcw size={20} strokeWidth={2.5} />
      </button>
      <button
        type="button"
        aria-label="Pass"
        data-testid="swipe-pass"
        disabled={disabled}
        onClick={onPass}
        className={`${base} pointer-events-auto h-16 w-16 text-rose-500`}
      >
        <X size={30} strokeWidth={3} />
      </button>
      <button
        type="button"
        aria-label="Details"
        data-testid="swipe-details"
        disabled={disabled}
        onClick={onDetails}
        className={`${base} pointer-events-auto h-12 w-12 text-indigo-600`}
      >
        <ChevronUp size={22} strokeWidth={2.5} />
      </button>
      <button
        type="button"
        aria-label="Interested"
        data-testid="swipe-interested"
        disabled={disabled}
        onClick={onInterested}
        className={`${base} pointer-events-auto h-16 w-16 text-emerald-500`}
      >
        <Heart size={28} strokeWidth={2.5} fill="currentColor" />
      </button>
    </div>
  );
}

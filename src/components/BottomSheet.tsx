"use client";

import { AnimatePresence, motion } from "framer-motion";
import { X } from "lucide-react";
import type { ReactNode } from "react";

interface Props {
  open: boolean;
  onClose: () => void;
  title: string;
  testId?: string;
  children: ReactNode;
}

/** Draggable bottom-sheet drawer, scoped to the app viewport. */
export function BottomSheet({ open, onClose, title, testId = "bottom-sheet", children }: Props) {
  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            key="scrim"
            className="absolute inset-0 z-40 bg-slate-900/40"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
          />
          <motion.div
            key="sheet"
            data-testid={testId}
            role="dialog"
            aria-label={title}
            className="pb-safe absolute inset-x-0 bottom-0 z-50 flex max-h-[88%] flex-col rounded-t-[28px] bg-white shadow-2xl"
            initial={{ y: "100%" }}
            animate={{ y: 0 }}
            exit={{ y: "100%" }}
            transition={{ type: "spring", stiffness: 380, damping: 38 }}
            drag="y"
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0, bottom: 0.6 }}
            onDragEnd={(_, info) => {
              if (info.offset.y > 120 || info.velocity.y > 600) onClose();
            }}
          >
            <div className="flex shrink-0 flex-col items-center pt-2.5">
              <div className="h-1.5 w-10 rounded-full bg-slate-200" />
            </div>
            <div className="flex shrink-0 items-center justify-between px-5 pb-2 pt-3">
              <h3 className="text-lg font-bold text-slate-900">{title}</h3>
              <button
                type="button"
                aria-label="Close"
                data-testid={`${testId}-close`}
                onClick={onClose}
                className="rounded-full p-1.5 text-slate-500 hover:bg-slate-100"
              >
                <X size={20} />
              </button>
            </div>
            <div className="overflow-y-auto px-5 pb-6" onPointerDownCapture={(e) => e.stopPropagation()}>
              {children}
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}

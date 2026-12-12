"use client";

import { ArrowLeft, Send, Sparkles } from "lucide-react";
import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import type { MatchView } from "@/services/matchService";
import type { Message } from "@/types/domain";
import { useApp } from "../AppProvider";
import { Avatar, FitmentBadge, LogoMark } from "../ui";
import { buildIcebreakers } from "./icebreakers";

const timeFmt = (ms: number) => new Date(ms).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });

export function ChatView({ match, onBack }: { match: MatchView; onBack: () => void }) {
  const { backend, me, persona, jobs, seekers } = useApp();
  const [messages, setMessages] = useState<Message[]>([]);
  const [draft, setDraft] = useState("");
  const endRef = useRef<HTMLDivElement>(null);
  const uid = me?.uid ?? "";

  useEffect(() => {
    if (!backend) return;
    return backend.subscribeMessages(match.matchId, setMessages);
  }, [backend, match.matchId]);

  // Mark incoming messages read while the thread is open.
  const unreadIncoming = messages.some((m) => m.senderId !== uid && !m.read) || match.unreadCount > 0;
  useEffect(() => {
    if (backend && uid && unreadIncoming) void backend.markRead(match.matchId, uid);
  }, [backend, uid, match.matchId, unreadIncoming]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages.length]);

  const icebreakers = useMemo(
    () =>
      buildIcebreakers(
        match,
        persona,
        jobs.find((j) => j.jobId === match.jobId),
        seekers.find((s) => s.uid === match.seekerId),
      ),
    [match, persona, jobs, seekers],
  );
  const iHaveSent = messages.some((m) => m.senderId === uid);

  const send = async (text: string) => {
    if (!backend || !uid || !text.trim()) return;
    setDraft("");
    await backend.sendMessage(match.matchId, uid, text);
  };

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    void send(draft);
  };

  const title = persona === "seeker" ? (match.recruiterName ?? match.companyName) : (match.seekerName ?? "Candidate");

  return (
    <div className="flex h-full flex-col bg-canvas" data-testid="chat-view">
      <header className="flex shrink-0 items-center gap-3 border-b border-slate-200 bg-white px-3 py-2.5">
        <button
          type="button"
          aria-label="Back"
          data-testid="chat-back"
          onClick={onBack}
          className="rounded-full p-1.5 text-slate-600 hover:bg-slate-100"
        >
          <ArrowLeft size={22} />
        </button>
        {persona === "seeker" ? (
          <LogoMark name={match.companyName} size={40} />
        ) : (
          <Avatar name={match.seekerName ?? "Candidate"} url={match.seekerAvatarUrl} size={40} />
        )}
        <div className="min-w-0 flex-1">
          <p className="truncate font-semibold text-slate-900" data-testid="chat-title">
            {title}
          </p>
          <p className="truncate text-xs text-slate-500">
            {match.jobTitle} · {match.companyName}
          </p>
        </div>
        <FitmentBadge score={match.fitmentScore} />
      </header>

      <div className="no-scrollbar flex-1 space-y-2 overflow-y-auto px-4 py-4" data-testid="chat-messages">
        <p className="pb-2 text-center text-xs text-slate-400">
          You matched on {new Date(match.createdAt).toLocaleDateString()}. Say hi!
        </p>
        {messages.map((m) => {
          const mine = m.senderId === uid;
          return (
            <div key={m.messageId} className={`flex ${mine ? "justify-end" : "justify-start"}`}>
              <div
                data-testid={mine ? "chat-message-mine" : "chat-message-theirs"}
                className={`max-w-[78%] rounded-3xl px-4 py-2.5 text-[15px] leading-snug ${
                  mine ? "rounded-br-lg bg-indigo-600 text-white" : "rounded-bl-lg border border-slate-200 bg-white text-slate-900"
                }`}
              >
                {m.text}
                <span className={`mt-1 block text-right text-[10px] ${mine ? "text-indigo-200" : "text-slate-400"}`}>
                  {timeFmt(m.createdAt)}
                </span>
              </div>
            </div>
          );
        })}
        <div ref={endRef} />
      </div>

      {!iHaveSent && (
        <div className="no-scrollbar flex shrink-0 gap-2 overflow-x-auto px-3 pb-2" data-testid="icebreakers">
          {icebreakers.map((ib, i) => (
            <button
              key={i}
              type="button"
              data-testid={`icebreaker-${i}`}
              onClick={() => void send(ib)}
              className="flex w-64 shrink-0 items-start gap-2 rounded-2xl border border-indigo-100 bg-indigo-50 px-3 py-2 text-left text-xs font-medium leading-snug text-indigo-800 transition active:scale-[0.98]"
            >
              <Sparkles size={14} className="mt-0.5 shrink-0" />
              {ib}
            </button>
          ))}
        </div>
      )}

      <form onSubmit={onSubmit} className="flex shrink-0 items-center gap-2 border-t border-slate-200 bg-white px-3 py-2.5">
        <input
          data-testid="chat-input"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="Type a message"
          maxLength={1000}
          className="flex-1 rounded-full border border-slate-200 bg-slate-50 px-4 py-2.5 text-[15px] outline-none focus:border-indigo-500 focus:bg-white"
        />
        <button
          type="submit"
          aria-label="Send"
          data-testid="chat-send"
          disabled={!draft.trim()}
          className="flex h-10 w-10 items-center justify-center rounded-full bg-indigo-600 text-white transition active:scale-90 disabled:opacity-40"
        >
          <Send size={18} />
        </button>
      </form>
    </div>
  );
}

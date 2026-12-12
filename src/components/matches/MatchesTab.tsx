"use client";

import { HeartHandshake } from "lucide-react";
import { useApp } from "../AppProvider";
import { Avatar, EmptyState, LogoMark } from "../ui";
import { ChatView } from "./ChatView";

export function MatchesTab() {
  const { matches, persona, openChatId, openChat, setTab } = useApp();
  const open = matches.find((m) => m.matchId === openChatId);

  if (open) return <ChatView match={open} onBack={() => openChat(null)} />;

  return (
    <div className="flex h-full flex-col" data-testid="matches-tab">
      <div className="shrink-0 px-4 pb-2 pt-3">
        <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">Matches</h1>
        <p className="text-sm text-slate-500">
          {persona === "seeker" ? "Hiring teams who liked you back." : "Talent who liked your roles back."}
        </p>
      </div>

      {matches.length === 0 ? (
        <EmptyState
          icon={<HeartHandshake />}
          title="No matches yet"
          body="When you and the other side both swipe right, you'll match and can chat here."
        >
          <button
            onClick={() => setTab("discover")}
            className="rounded-full bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white"
          >
            Start swiping
          </button>
        </EmptyState>
      ) : (
        <>
          <div className="no-scrollbar flex shrink-0 gap-3 overflow-x-auto px-4 py-2">
            {matches.map((m) => (
              <button
                key={m.matchId}
                onClick={() => openChat(m.matchId)}
                className="flex w-16 shrink-0 flex-col items-center gap-1"
              >
                <div className={`rounded-full p-0.5 ${m.unreadCount > 0 ? "bg-gradient-to-br from-indigo-500 to-emerald-500" : ""}`}>
                  <div className="rounded-full bg-white p-0.5">
                    {persona === "seeker" ? (
                      <LogoMark name={m.companyName} size={52} />
                    ) : (
                      <Avatar name={m.seekerName ?? "?"} url={m.seekerAvatarUrl} size={52} />
                    )}
                  </div>
                </div>
                <span className="w-full truncate text-center text-[11px] font-medium text-slate-600">
                  {persona === "seeker" ? m.companyName : (m.seekerName ?? "").split(" ")[0]}
                </span>
              </button>
            ))}
          </div>

          <ul className="flex-1 divide-y divide-slate-100 overflow-y-auto" data-testid="matches-list">
            {matches.map((m) => (
              <li key={m.matchId}>
                <button
                  data-testid={`match-item-${m.matchId}`}
                  onClick={() => openChat(m.matchId)}
                  className="flex w-full items-center gap-3 px-4 py-3 text-left transition hover:bg-white active:bg-slate-100"
                >
                  {persona === "seeker" ? (
                    <LogoMark name={m.companyName} size={52} />
                  ) : (
                    <Avatar name={m.seekerName ?? "?"} url={m.seekerAvatarUrl} size={52} />
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline justify-between gap-2">
                      <p className="truncate font-semibold text-slate-900">
                        {persona === "seeker" ? `${m.recruiterName ?? ""} · ${m.companyName}` : m.seekerName}
                      </p>
                      <span className="shrink-0 text-xs font-semibold text-emerald-600">{m.fitmentScore}%</span>
                    </div>
                    <p className="truncate text-xs font-medium text-indigo-600">{m.jobTitle}</p>
                    <p className={`truncate text-sm ${m.unreadCount > 0 ? "font-semibold text-slate-900" : "text-slate-500"}`}>
                      {m.lastMessage || "New match! Break the ice 👋"}
                    </p>
                  </div>
                  {m.unreadCount > 0 && (
                    <span
                      data-testid="match-unread-badge"
                      className="min-w-[22px] rounded-full bg-rose-500 px-1.5 text-center text-xs font-bold leading-[22px] text-white"
                    >
                      {m.unreadCount}
                    </span>
                  )}
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}

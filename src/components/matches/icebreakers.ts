import type { Job, Match, Persona, UserProfile } from "@/types/domain";

const first = (name: string | undefined) => (name ?? "").split(" ")[0] || "there";

/** One-tap smart icebreakers, generated deterministically from match context. */
export function buildIcebreakers(
  match: Match,
  persona: Persona,
  job: Job | undefined,
  seeker: UserProfile | undefined,
): string[] {
  if (persona === "seeker") {
    const own = job?.highlights[0]?.answer;
    return [
      `Hi ${first(match.recruiterName)}! The ${match.jobTitle} role really stood out to me. What does success look like in the first 90 days?`,
      own
        ? `"${own.slice(0, 70)}${own.length > 70 ? "…" : ""}" sounds exciting. How big is the team I'd be working with?`
        : `How big is the team I'd be working with at ${match.companyName}?`,
      `Would you be open to a quick 20-minute intro call this week?`,
    ];
  }
  const win = seeker?.highlights[0]?.answer;
  const core = seeker?.skills.filter((s) => s.core).map((s) => s.name).slice(0, 2).join(" and ");
  return [
    `Hi ${first(match.seekerName)}! Thanks for your interest in ${match.jobTitle} at ${match.companyName}. When are you free for a quick chat?`,
    win
      ? `Loved your signature win: "${win.slice(0, 60)}${win.length > 60 ? "…" : ""}" Can you tell me more about how you approached it?`
      : `I'd love to hear about a project you're proud of.`,
    core ? `Your ${core} experience is exactly what we need. What are you looking for in your next role?` : `What are you looking for in your next role?`,
  ];
}

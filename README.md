# JobSwipe

Two-sided, swipe-based job matchmaking. Talent swipes on roles, Hiring Leads swipe on talent, and a mutual right-swipe
unlocks a realtime chat.

```bash
npm install
npm run dev        # http://localhost:3000, runs in Local Demo Mode with no setup
npm run build      # static export to out/
```

- No Firebase keys? The app runs in **Local Demo Mode** with seeded data. Use **Profile → I'm using JobSwipe as** to flip
  between Talent and Hiring Lead.
- Firebase setup, demo walkthrough and next steps: see [`HANDOFF_STATUS.md`](./HANDOFF_STATUS.md).
- Architecture and rules for contributors and agents: see [`AGENTS.md`](./AGENTS.md).

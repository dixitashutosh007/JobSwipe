// Pre-seeded Local Demo Mode dataset. Also used by scripts/seed-firestore (see HANDOFF_STATUS.md).
// 3 recruiters, 6 roles, 8 talent profiles, 2 pre-staged recruiter right-swipes on the demo talent,
// and 2 pre-staged talent right-swipes on the demo hiring lead's roles.
import type { Job, Skill, Swipe, UserProfile } from "@/types/domain";

/** Fixed epoch so seeds are deterministic. */
const T0 = Date.UTC(2026, 11, 1, 9, 0, 0);

export const DEMO_SEEKER_ID = "seeker-aarav";
export const DEMO_RECRUITER_ID = "recruiter-priya";

const skills = (core: string[], rest: string[]): Skill[] => [
  ...core.map((name) => ({ name, core: true })),
  ...rest.map((name) => ({ name, core: false })),
];

const recruiter = (
  uid: string,
  name: string,
  headline: string,
  currentCity: string,
): UserProfile => ({
  uid,
  name,
  avatarUrl: "",
  headline,
  currentCity,
  activeRole: "recruiter",
  targetRole: "",
  experienceYears: 0,
  workMode: "Hybrid",
  expectedSalary: "",
  noticePeriod: "",
  skills: [],
  highlights: [
    { prompt: "Teams I've built", answer: "Hiring for small, senior teams that ship weekly." },
    { prompt: "What I look for", answer: "Ownership, curiosity and clear writing." },
  ],
  bio: "",
});

export const SEED_RECRUITERS: UserProfile[] = [
  recruiter(DEMO_RECRUITER_ID, "Priya Nair", "Head of Engineering Talent · Nimbus Cloud", "Bengaluru"),
  recruiter("recruiter-daniel", "Daniel Okafor", "Data Hiring Lead · Helix Data", "Hyderabad"),
  recruiter("recruiter-sofia", "Sofia Alvarez", "Technical Recruiter · Orbit Pay", "Pune"),
];

export const SEED_SEEKERS: UserProfile[] = [
  {
    uid: DEMO_SEEKER_ID,
    name: "Aarav Mehta",
    avatarUrl: "",
    headline: "Platform Engineer · Kubernetes & IaC",
    currentCity: "Bengaluru",
    activeRole: "seeker",
    targetRole: "Senior Platform Engineer",
    experienceYears: 5,
    workMode: "Hybrid",
    expectedSalary: "₹38–45 LPA",
    noticePeriod: "30 days",
    skills: skills(["Kubernetes", "Terraform", "AWS", "Go"], ["Python", "Docker", "Prometheus", "TypeScript"]),
    highlights: [
      { prompt: "Signature Win", answer: "Moved 140 services to EKS with zero-downtime cutovers and cut infra spend 31%." },
      { prompt: "I'm at my best when", answer: "I can turn a messy on-call rotation into boring, well-paved golden paths." },
    ],
    bio: "Five years building internal developer platforms. I care about paved roads, sane defaults and pager-free weekends. Previously at a fintech scale-up running 600+ nodes across three regions.",
  },
  {
    uid: "seeker-meera",
    name: "Meera Iyer",
    avatarUrl: "",
    headline: "Staff SRE · Observability nerd",
    currentCity: "Bengaluru",
    activeRole: "seeker",
    targetRole: "Site Reliability Engineer",
    experienceYears: 7,
    workMode: "On-site",
    expectedSalary: "₹50–60 LPA",
    noticePeriod: "60 days",
    skills: skills(["Kubernetes", "Prometheus", "Linux", "Go"], ["Python", "Terraform", "Grafana", "Ansible"]),
    highlights: [
      { prompt: "Signature Win", answer: "Built an SLO program that took p99 incident MTTR from 52 to 11 minutes." },
      { prompt: "Green flag in a team", answer: "Blameless postmortems that actually lead to roadmap changes." },
    ],
    bio: "SRE who enjoys the intersection of reliability and developer experience. Led observability for a 200-engineer org.",
  },
  {
    uid: "seeker-rohan",
    name: "Rohan Kapoor",
    avatarUrl: "",
    headline: "ML Engineer · MLOps & model serving",
    currentCity: "Hyderabad",
    activeRole: "seeker",
    targetRole: "ML Engineer",
    experienceYears: 4,
    workMode: "Hybrid",
    expectedSalary: "₹32–40 LPA",
    noticePeriod: "Immediate",
    skills: skills(["Python", "PyTorch", "MLOps", "Kubernetes"], ["SQL", "Docker", "AWS", "Spark"]),
    highlights: [
      { prompt: "Signature Win", answer: "Shipped a feature store that cut model training data prep from days to hours." },
      { prompt: "Currently learning", answer: "Distillation tricks for running LLMs cheaply on CPUs." },
    ],
    bio: "ML engineer bridging research and production. I like owning models end to end, from notebooks to on-call.",
  },
  {
    uid: "seeker-zara",
    name: "Zara Khan",
    avatarUrl: "",
    headline: "Senior Frontend Engineer · Design systems",
    currentCity: "Pune",
    activeRole: "seeker",
    targetRole: "Senior Frontend Engineer",
    experienceYears: 6,
    workMode: "Remote",
    expectedSalary: "₹40–48 LPA",
    noticePeriod: "45 days",
    skills: skills(["TypeScript", "React", "Next.js", "Testing"], ["GraphQL", "Node.js", "Tailwind", "Figma"]),
    highlights: [
      { prompt: "Signature Win", answer: "Built a design system now used by 9 product teams, with 98% component test coverage." },
      { prompt: "Unpopular opinion", answer: "Most loading spinners should be skeletons, and most modals should be pages." },
    ],
    bio: "Frontend engineer obsessed with accessible, fast UIs. I pair closely with designers and love a good Storybook.",
  },
  {
    uid: "seeker-ethan",
    name: "Ethan Brooks",
    avatarUrl: "",
    headline: "Backend Engineer · Go & distributed systems",
    currentCity: "Bengaluru",
    activeRole: "seeker",
    targetRole: "Backend / Platform Engineer",
    experienceYears: 3,
    workMode: "Hybrid",
    expectedSalary: "₹26–32 LPA",
    noticePeriod: "30 days",
    skills: skills(["Go", "AWS", "Kubernetes", "PostgreSQL"], ["Docker", "gRPC", "Terraform", "Redis"]),
    highlights: [
      { prompt: "Signature Win", answer: "Rewrote a payments ledger service in Go, handling 4x peak traffic on half the hardware." },
      { prompt: "I'm looking for", answer: "A team where juniors get real ownership and seniors write things down." },
    ],
    bio: "Backend engineer with a soft spot for boring, reliable systems and well-written RFCs.",
  },
  {
    uid: "seeker-ananya",
    name: "Ananya Rao",
    avatarUrl: "",
    headline: "Cloud Security Engineer · AWS & IAM",
    currentCity: "Pune",
    activeRole: "seeker",
    targetRole: "Cloud Security Engineer",
    experienceYears: 8,
    workMode: "On-site",
    expectedSalary: "₹55–65 LPA",
    noticePeriod: "90 days",
    skills: skills(["AWS", "IAM", "Security", "Terraform"], ["Python", "Kubernetes", "Azure", "SIEM"]),
    highlights: [
      { prompt: "Signature Win", answer: "Rolled out least-privilege IAM across 70 AWS accounts with no broken deploys." },
      { prompt: "Proudest habit", answer: "Every finding I file ships with a Terraform fix, not just a ticket." },
    ],
    bio: "Security engineer who believes guardrails beat gates. Background in pen-testing, now building secure-by-default platforms.",
  },
  {
    uid: "seeker-lucas",
    name: "Lucas Ferreira",
    avatarUrl: "",
    headline: "Data Engineer · Spark & Airflow",
    currentCity: "Lisbon",
    activeRole: "seeker",
    targetRole: "Data Platform Engineer",
    experienceYears: 5,
    workMode: "Remote",
    expectedSalary: "€70–80k",
    noticePeriod: "30 days",
    skills: skills(["Python", "Spark", "Airflow", "AWS"], ["SQL", "dbt", "Kafka", "Snowflake"]),
    highlights: [
      { prompt: "Signature Win", answer: "Migrated 400 nightly batch jobs to incremental pipelines, cutting compute cost by 45%." },
      { prompt: "Best way to work with me", answer: "Async-first, with clear data contracts and a weekly demo." },
    ],
    bio: "Data engineer building reliable lakehouse platforms. Remote for 4 years across EU and APAC teams.",
  },
  {
    uid: "seeker-kavya",
    name: "Kavya Menon",
    avatarUrl: "",
    headline: "Full-stack Engineer · TypeScript & cloud",
    currentCity: "Bengaluru",
    activeRole: "seeker",
    targetRole: "Software Engineer",
    experienceYears: 2,
    workMode: "Hybrid",
    expectedSalary: "₹18–24 LPA",
    noticePeriod: "15 days",
    skills: skills(["TypeScript", "React", "Node.js", "AWS"], ["Docker", "Python", "SQL", "Testing"]),
    highlights: [
      { prompt: "Signature Win", answer: "Built our customer onboarding flow solo; activation rose 18% in the first month." },
      { prompt: "Fun fact", answer: "I run a weekend coding club for 30 high-school students." },
    ],
    bio: "Early-career full-stack engineer who ships fast and asks a lot of questions.",
  },
];

export const SEED_USERS: UserProfile[] = [...SEED_SEEKERS, ...SEED_RECRUITERS];

export const SEED_JOBS: Job[] = [
  {
    jobId: "job-nimbus-platform",
    recruiterId: DEMO_RECRUITER_ID,
    recruiterName: "Priya Nair",
    companyName: "Nimbus Cloud",
    roleTitle: "Senior Platform Engineer",
    isActive: true,
    city: "Bengaluru",
    workMode: "Hybrid",
    minExperience: 4,
    maxExperience: 8,
    mustHaveSkills: ["Kubernetes", "Terraform", "AWS", "Go"],
    salaryBand: "₹40–55 LPA",
    pitch: "Own the internal developer platform that 300 engineers deploy through every day. Greenfield golden paths, real budget, and a team that hates toil as much as you do.",
    highlights: [
      { prompt: "What You'll Own", answer: "Our multi-region EKS fleet, Terraform module library and the self-serve deploy pipeline." },
      { prompt: "Why Now", answer: "We just raised Series C and are doubling the platform team to 10 this year." },
    ],
    fullDescription:
      "Nimbus Cloud builds usage-based billing infrastructure for SaaS companies.\n\nResponsibilities:\n• Design and operate multi-region Kubernetes (EKS) clusters.\n• Maintain a Terraform module library used by every product team.\n• Build self-serve golden paths for service creation, deploys and observability.\n• Participate in a humane on-call rotation (1 week in 8).\n\nRequirements:\n• 4+ years in platform/infra roles.\n• Strong Kubernetes, Terraform and AWS fundamentals.\n• Comfortable writing Go for tooling and operators.\n\nBenefits: ESOPs, ₹1L learning budget, 2 office days/week in Indiranagar.",
  },
  {
    jobId: "job-nimbus-sre",
    recruiterId: DEMO_RECRUITER_ID,
    recruiterName: "Priya Nair",
    companyName: "Nimbus Cloud",
    roleTitle: "Site Reliability Engineer",
    isActive: true,
    city: "Bengaluru",
    workMode: "Remote",
    minExperience: 3,
    maxExperience: 7,
    mustHaveSkills: ["Prometheus", "Kubernetes", "Python", "Linux"],
    salaryBand: "₹32–45 LPA",
    pitch: "Make billing never go down. You'll own SLOs, alerting and incident tooling for systems that move $2B a year.",
    highlights: [
      { prompt: "What You'll Own", answer: "SLO definitions, the Prometheus/Grafana stack, and our incident response tooling." },
      { prompt: "First 90 Days", answer: "Kill the 20 noisiest alerts and ship automated runbooks for the top 5 incidents." },
    ],
    fullDescription:
      "Remote-first SRE role on the Nimbus reliability team.\n\nYou will:\n• Define and track SLOs with product teams.\n• Run and scale Prometheus, Thanos and Grafana.\n• Build incident tooling in Python.\n• Lead blameless postmortems.\n\nYou have: 3+ years SRE/ops experience, strong Linux and Kubernetes debugging skills.",
  },
  {
    jobId: "job-helix-data",
    recruiterId: "recruiter-daniel",
    recruiterName: "Daniel Okafor",
    companyName: "Helix Data",
    roleTitle: "Data Platform Engineer",
    isActive: true,
    city: "Hyderabad",
    workMode: "Remote",
    minExperience: 4,
    maxExperience: 9,
    mustHaveSkills: ["Python", "Spark", "AWS", "Airflow"],
    salaryBand: "₹36–50 LPA",
    pitch: "Build the lakehouse behind clinical-trial analytics used by 40 pharma teams. Petabyte scale, remote-first, async culture.",
    highlights: [
      { prompt: "What You'll Own", answer: "Ingestion pipelines on Spark + Airflow and our data quality framework on AWS." },
      { prompt: "Team Vibe", answer: "Six engineers across four time zones. Written RFCs, weekly demos, no meeting Wednesdays." },
    ],
    fullDescription:
      "Helix Data powers analytics for clinical research.\n\nResponsibilities:\n• Build and operate Spark pipelines orchestrated by Airflow.\n• Own data contracts and quality checks.\n• Optimize cost and performance on AWS (EMR, S3, Glue).\n\nRequirements: 4+ years data engineering, strong Python, production Spark experience.",
  },
  {
    jobId: "job-helix-ml",
    recruiterId: "recruiter-daniel",
    recruiterName: "Daniel Okafor",
    companyName: "Helix Data",
    roleTitle: "Machine Learning Engineer",
    isActive: true,
    city: "Hyderabad",
    workMode: "Hybrid",
    minExperience: 3,
    maxExperience: 6,
    mustHaveSkills: ["Python", "PyTorch", "MLOps", "Kubernetes"],
    salaryBand: "₹30–42 LPA",
    pitch: "Take trial-outcome models from notebook to production. Own training pipelines, serving and monitoring on Kubernetes.",
    highlights: [
      { prompt: "What You'll Own", answer: "Model training pipelines, the serving stack on Kubernetes and drift monitoring." },
      { prompt: "Why It Matters", answer: "Better predictions mean fewer failed trials and faster access to new treatments." },
    ],
    fullDescription:
      "Hybrid role in Hyderabad (3 days/week in HITEC City).\n\n• Productionize PyTorch models.\n• Build MLOps tooling: feature store, model registry, CI for models.\n• Operate GPU workloads on Kubernetes.\n\nRequirements: 3+ years ML engineering, strong Python, hands-on Kubernetes.",
  },
  {
    jobId: "job-orbit-frontend",
    recruiterId: "recruiter-sofia",
    recruiterName: "Sofia Alvarez",
    companyName: "Orbit Pay",
    roleTitle: "Senior Frontend Engineer",
    isActive: true,
    city: "Pune",
    workMode: "Remote",
    minExperience: 4,
    maxExperience: 8,
    mustHaveSkills: ["TypeScript", "React", "Next.js", "Testing"],
    salaryBand: "₹38–50 LPA",
    pitch: "Craft the checkout that 12M shoppers use every month. Performance budgets, a real design system and full-stack freedom.",
    highlights: [
      { prompt: "What You'll Own", answer: "Checkout web app, our React design system and the frontend performance budget." },
      { prompt: "How We Ship", answer: "Trunk-based, feature-flagged, 30+ deploys a day with Playwright on every PR." },
    ],
    fullDescription:
      "Orbit Pay is a payments platform for Indian D2C brands.\n\n• Lead development of the Next.js checkout.\n• Evolve the design system with our design team.\n• Own Core Web Vitals and test coverage.\n\nRequirements: 4+ years frontend, expert TypeScript + React, strong testing habits.",
  },
  {
    jobId: "job-orbit-security",
    recruiterId: "recruiter-sofia",
    recruiterName: "Sofia Alvarez",
    companyName: "Orbit Pay",
    roleTitle: "Cloud Security Engineer",
    isActive: true,
    city: "Pune",
    workMode: "On-site",
    minExperience: 5,
    maxExperience: 10,
    mustHaveSkills: ["AWS", "IAM", "Terraform", "Security"],
    salaryBand: "₹50–65 LPA",
    pitch: "Secure a PCI-DSS Level 1 payments cloud. Guardrails over gates: you'll build the paved road that keeps engineers safe by default.",
    highlights: [
      { prompt: "What You'll Own", answer: "AWS org guardrails, IAM strategy and our policy-as-code pipeline in Terraform." },
      { prompt: "Big Bet", answer: "Moving every team to just-in-time access with zero standing admin rights by Q3." },
    ],
    fullDescription:
      "On-site in Pune (Baner) with our security team.\n\n• Design AWS org-level guardrails (SCPs, IAM boundaries).\n• Build policy-as-code checks in CI.\n• Lead threat modelling and PCI audits.\n\nRequirements: 5+ years cloud security, deep AWS IAM, Terraform.",
  },
];

/**
 * Pre-staged swipes.
 * - 2 incoming recruiter right-swipes on the demo talent (Aarav): right-swiping either boosted
 *   "Hiring Team Interested" card in Discover creates an instant mutual match.
 * - 2 talent right-swipes on Priya's roles: as the demo Hiring Lead, right-swiping Meera
 *   (Senior Platform Engineer) or Ethan (Site Reliability Engineer) creates an instant match.
 */
export const SEED_SWIPES: Swipe[] = [
  { actorId: DEMO_RECRUITER_ID, targetId: DEMO_SEEKER_ID, jobId: "job-nimbus-platform", direction: "right", createdAt: T0 },
  { actorId: "recruiter-daniel", targetId: DEMO_SEEKER_ID, jobId: "job-helix-data", direction: "right", createdAt: T0 + 60_000 },
  { actorId: "seeker-meera", targetId: "job-nimbus-platform", jobId: "job-nimbus-platform", direction: "right", createdAt: T0 + 120_000 },
  { actorId: "seeker-ethan", targetId: "job-nimbus-sre", jobId: "job-nimbus-sre", direction: "right", createdAt: T0 + 180_000 },
];

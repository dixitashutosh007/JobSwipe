#!/usr/bin/env node
// Generates the Local Demo Mode dataset: LTM Cloud & Infra practice, 20 roles + 100 talent profiles.
//
//   node scripts/generate-cloud-market-seed.mjs
//
// Output: src/data/cloud-market-seed.json (imported by src/data/seed.ts, reusable by a Firestore seed script).
// Deterministic: a fixed PRNG seed means the same JSON every run. Every person and employer named in a
// talent profile is fictional. Salary bands are 2026 market estimates for IT-services cloud & infra hiring.
//
// Each role gets 5 targeted candidates: 2 strong fits (in band, right city, most must-haves as core skills),
// 2 partial fits (fewer must-haves, 1 yr under or overqualified, compatible but different work mode) and
// 1 edge profile that a hard filter removes for that role (other city, too junior, remote-only, or no
// skill overlap). Candidates also cross-match sibling roles, which gives the decks a realistic spread.
import { writeFileSync } from "node:fs";

const OUT = new URL("../src/data/cloud-market-seed.json", import.meta.url);
const T0 = Date.UTC(2026, 11, 1, 9, 0, 0);
const LIMITS = { skills: 8, core: 4, mustHave: 5, highlight: 160, pitch: 220 };

// ------------------------------------------------------------------ deterministic PRNG (mulberry32)
let seed = 0x1a2b3c4d;
const rand = () => {
  seed |= 0;
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const int = (lo, hi) => lo + Math.floor(rand() * (hi - lo + 1));
const pick = (arr) => arr[Math.floor(rand() * arr.length)];
const shuffle = (arr) => {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};
const r = { int, pick };
const thousands = (text) => text.replace(/\b\d{4,}\b/g, (m) => Number(m).toLocaleString("en-US"));

// ------------------------------------------------------------------ recruiters
const PRIYA = "recruiter-priya";
const JORDAN = "recruiter-jordan";
const HANNAH = "recruiter-hannah";

const recruiters = [
  {
    uid: PRIYA,
    name: "Priya Nair",
    headline: "Talent Acquisition Lead · LTM Cloud & Infra (India)",
    currentCity: "Bangalore",
    highlights: [
      { prompt: "Teams I hire for", answer: "Cloud transformation, migration, managed services and presales pods across Bangalore, Pune, Mumbai and Noida." },
      { prompt: "What I look for", answer: "Hands-on depth in one hyperscaler, real migration scars, and people who can explain a design to a customer." },
    ],
  },
  {
    uid: JORDAN,
    name: "Jordan Ellis",
    headline: "Talent Acquisition Partner · LTM Cloud & Infra (Americas)",
    currentCity: "Dallas",
    highlights: [
      { prompt: "Teams I hire for", answer: "Client-facing architects, program leads, alliance sellers and client partners for US BFSI, pharma and retail accounts." },
      { prompt: "What I look for", answer: "Customer presence. You own the room, the relationship and the outcome, with an offshore team behind you." },
    ],
  },
  {
    uid: HANNAH,
    name: "Hannah de Vries",
    headline: "Talent Acquisition Partner · LTM Cloud & Infra (UK & Europe)",
    currentCity: "London",
    highlights: [
      { prompt: "Teams I hire for", answer: "Client partners and onsite cloud architects for financial services, insurance and logistics clients in the UK and Benelux." },
      { prompt: "What I look for", answer: "Trusted-advisor energy, regulated-industry context, and comfort working with a global delivery model." },
    ],
  },
];
const RECRUITER_NAME = Object.fromEntries(recruiters.map((x) => [x.uid, x.name]));

// ------------------------------------------------------------------ geography, money, notice periods
const OFFSHORE = ["Bangalore", "Pune", "Mumbai", "Noida"];
const US_METROS = ["New York", "Jersey City", "Tampa", "Dallas", "Chicago", "Atlanta", "Charlotte", "Seattle", "Austin"];
const OTHER_CITY = {
  IN: (city) => OFFSHORE.filter((c) => c !== city),
  US: (city) => ["Chicago", "Atlanta", "Charlotte", "Phoenix"].filter((c) => c !== city),
  UK: () => ["Manchester", "Edinburgh"],
  NL: () => ["Rotterdam", "Utrecht"],
};
const NOTICE = {
  IN: ["Immediate", "15 days", "30 days", "30 days", "60 days", "60 days", "90 days", "90 days (buyout possible)"],
  US: ["2 weeks", "2 weeks", "3 weeks", "Immediate", "4 weeks"],
  UK: ["1 month", "3 months", "3 months", "2 months"],
  NL: ["1 month", "2 months", "1 month"],
};
const money = (cur, a, b) => {
  switch (cur) {
    case "INR":
      return `₹${a}–${b} LPA`;
    case "USD":
      return `$${a}K–$${b}K`;
    case "GBP":
      return `£${a}K–£${b}K`;
    default:
      return `€${a}K–€${b}K`;
  }
};

// ------------------------------------------------------------------ names (fictional combinations)
const NAMES = {
  IN: {
    first: ["Aditi", "Rahul", "Sneha", "Vikram", "Kavya", "Arjun", "Neha", "Siddharth", "Pooja", "Karthik", "Divya", "Manish", "Ritu", "Abhishek", "Shreya", "Nikhil", "Anjali", "Varun", "Swati", "Gaurav", "Lakshmi", "Harish", "Megha", "Rohit", "Ishita", "Suresh", "Priyanka", "Amit", "Deepa", "Sanjay", "Tanvi", "Rajesh", "Nandini", "Kunal", "Bhavna", "Prakash", "Shalini", "Vivek", "Aishwarya", "Mohit", "Revathi", "Saurabh", "Pallavi", "Ashwin", "Farah", "Imran", "Joseph", "Gurpreet", "Tenzin", "Rina"],
    last: ["Sharma", "Iyer", "Reddy", "Kulkarni", "Menon", "Patil", "Deshmukh", "Gupta", "Verma", "Rao", "Joshi", "Bhat", "Pillai", "Chatterjee", "Banerjee", "Singh", "Malhotra", "Agarwal", "Kumar", "Shetty", "Krishnan", "Mishra", "Pandey", "Saxena", "Naidu", "Fernandes", "Qureshi", "D'Souza", "Ghosh", "Sinha", "Bose", "Hegde", "Chauhan", "Mathew", "Thakur", "Shah", "Desai", "Tiwari"],
  },
  US: {
    first: ["Michael", "Jessica", "David", "Ashley", "Brian", "Lauren", "Kevin", "Rachel", "Jason", "Nicole", "Marcus", "Tanya", "Ryan", "Christina", "Andre", "Melissa", "Greg", "Monica", "Derek", "Samantha", "Luis", "Erin", "Omar", "Kimberly", "Raj", "Anita", "Sunil", "Grace"],
    last: ["Carter", "Brennan", "Morales", "Whitaker", "Nguyen", "Patel", "Holloway", "Ramirez", "Sullivan", "Kowalski", "Brooks", "Fischer", "Delgado", "Hayes", "Coleman", "Murphy", "Chen", "Gallagher", "Reyes", "Donovan", "Iyengar", "Kaplan", "Bishop"],
  },
  UK: {
    first: ["Oliver", "Charlotte", "James", "Amelia", "Harry", "Sophie", "Thomas", "Emily", "George", "Zainab", "Callum", "Imogen", "Rhys", "Anil"],
    last: ["Whitfield", "Harrington", "Patel", "Ashworth", "Bennett", "Clarke", "Khan", "Doyle", "Pemberton", "Shaw", "Okonkwo", "Fletcher"],
  },
  NL: {
    first: ["Daan", "Sanne", "Lars", "Femke", "Joost", "Eva", "Bram", "Lotte", "Ruben", "Anouk", "Karan", "Noor"],
    last: ["Jansen", "Bakker", "Visser", "Smit", "Mulder", "de Boer", "Meijer", "van Dijk", "Hendriks", "Kuiper", "Brouwer", "Dekker"],
  },
};
const usedNames = new Set(["Aarav Mehta", "Priya Nair", "Jordan Ellis", "Hannah de Vries"]);
const slug = (s) => s.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
function newName(region) {
  const pool = NAMES[region];
  for (let i = 0; i < 500; i++) {
    const n = `${pick(pool.first)} ${pick(pool.last)}`;
    if (!usedNames.has(n)) {
      usedNames.add(n);
      return n;
    }
  }
  throw new Error(`name pool exhausted for ${region}`);
}

// ------------------------------------------------------------------ the 20 roles
// edge = which hard filter removes the 5th targeted candidate for this role.
const ROLES = [
  // ---------------------------------------------------------------- offshore · Bangalore
  {
    id: "job-ltm-technical-architect",
    title: "Technical Architect – Cloud & Infra",
    recruiter: PRIYA, region: "IN", city: "Bangalore", mode: "Hybrid", min: 16, max: 20,
    must: ["AWS", "Azure", "Solution Architecture", "Terraform", "Kubernetes"],
    cur: "INR", sal: [55, 75], edge: "junior",
    pitch: "Be the design authority for multi-million-dollar cloud transformation deals. Shape target architectures for Fortune 500 clients and guide 40+ engineers through delivery.",
    highlights: [
      ["What You'll Own", "Target-state architecture, design reviews and technical governance across 3–4 transformation programs at once."],
      ["Who Thrives Here", "Architects who still read Terraform plans, can whiteboard a landing zone and defend it to a client CTO."],
    ],
    description: [
      "LTM's Cloud & Infra practice is hiring a Technical Architect to lead architecture for large data-centre exit and cloud transformation programs.",
      "Responsibilities:\n• Own target-state architecture across AWS and Azure for enterprise clients.\n• Run architecture review boards and sign off designs, NFRs and runbooks.\n• Partner with presales on solutioning for deals above $10M TCV.\n• Mentor cloud architects and lead engineers across delivery pods.",
      "Requirements:\n• 16+ years total experience, 7+ in cloud architecture.\n• Hands-on AWS and Azure, Terraform and Kubernetes.\n• Professional-level hyperscaler certification preferred.",
      "Work model: Hybrid, 3 days a week at the Whitefield campus, with short client visits.",
    ],
    cand: {
      target: "Technical Architect",
      headlines: ["Principal Cloud Architect · Multi-cloud", "Enterprise Architect · Cloud & DC transformation", "Chief Architect · Hybrid cloud"],
      extras: ["GCP", "Landing Zone", "TOGAF", "Networking", "Migration", "Ansible", "Security", "FinOps"],
      wins: [
        () => `Designed the AWS and Azure target state for a ${r.int(3, 6)}-data-centre exit at a global bank, ${r.int(2400, 5200)} workloads moved in 18 months.`,
        () => `Led architecture for a $${r.int(18, 45)}M multi-cloud transformation deal, from orals to steady state, with zero Sev-1 cutovers.`,
        () => `Built the reference landing zone now reused on ${r.int(9, 17)} client programs, cutting design phase from 10 weeks to 3.`,
        () => `Turned around a red migration program by re-architecting the network hub, saving ${r.int(14, 30)}% of the run cost.`,
      ],
      best: ["I can take a vague client ambition and turn it into a design 40 engineers can execute.", "The room has a CTO, a CFO and a whiteboard, and the trade-offs are real."],
      certs: ["AWS Solutions Architect Professional", "Azure Solutions Architect Expert", "TOGAF 9.2", "CKA", "HashiCorp Terraform Associate"],
      domain: "infrastructure and cloud architecture",
      bio: ["Started in data-centre engineering and grew into enterprise cloud architecture.", "Most of my work sits at the intersection of client strategy and hands-on design."],
    },
  },
  {
    id: "job-ltm-cloud-architect",
    title: "Cloud Architect (AWS / Azure)",
    recruiter: PRIYA, region: "IN", city: "Bangalore", mode: "Hybrid", min: 10, max: 14,
    must: ["AWS", "Azure", "Terraform", "Landing Zone", "Kubernetes"],
    cur: "INR", sal: [38, 55], edge: "city",
    pitch: "Design landing zones, migration waves and modernization patterns for global clients. You set the blueprint, an engineering pod builds it with you.",
    highlights: [
      ["What You'll Own", "Landing zone design, migration wave architecture and container platform patterns for 1–2 enterprise accounts."],
      ["Why This Role", "Greenfield multi-cloud work, a certification budget, and a clear path to Technical Architect."],
    ],
    description: [
      "We are looking for a Cloud Architect to design and govern multi-cloud environments for BFSI and retail clients.",
      "Responsibilities:\n• Design AWS Control Tower and Azure landing zones with Terraform.\n• Define migration patterns (rehost, replatform, refactor) and wave plans.\n• Architect EKS/AKS platforms and shared services.\n• Review IaC and guide engineers in delivery.",
      "Requirements:\n• 10–14 years total, 5+ in cloud architecture.\n• Strong AWS and Azure, Terraform, Kubernetes.\n• Associate or Professional certification.",
      "Work model: Hybrid, 3 days a week in Bangalore.",
    ],
    cand: {
      target: "Cloud Architect",
      headlines: ["Cloud Architect · Landing zones & IaC", "Senior Cloud Architect · AWS & Azure", "Solutions Architect · Containers & multi-cloud"],
      extras: ["Networking", "Migration", "GCP", "Security", "Ansible", "Python", "FinOps", "Azure DevOps"],
      wins: [
        () => `Designed an Azure landing zone for a European insurer, onboarding ${r.int(60, 180)} subscriptions with policy-as-code guardrails.`,
        () => `Architected an EKS platform hosting ${r.int(120, 400)} microservices for a US retailer, with blue/green cutover on Black Friday week.`,
        () => `Migrated ${r.int(700, 2100)} VMs to AWS in ${r.int(5, 9)} waves for a healthcare client, beating the exit date by a quarter.`,
        () => `Wrote the Terraform module library our practice now reuses on ${r.int(6, 14)} accounts.`,
      ],
      best: ["I own the blueprint and still get to review the pull requests.", "I'm untangling a messy hybrid network into something a client can actually operate."],
      certs: ["AWS Solutions Architect Professional", "Azure Solutions Architect Expert", "CKA", "HashiCorp Terraform Associate", "Google Professional Cloud Architect"],
      domain: "cloud engineering and architecture",
      bio: ["I moved from sysadmin to cloud engineer to architect, so I design for the people who run it.", "I've worked on both AWS-first and Azure-first accounts and enjoy multi-cloud trade-offs."],
    },
  },
  {
    id: "job-ltm-ai-engineer",
    title: "AI Engineer – GenAI on Cloud",
    recruiter: PRIYA, region: "IN", city: "Bangalore", mode: "Hybrid", min: 6, max: 10,
    must: ["Python", "LLM", "Amazon Bedrock", "RAG", "LangChain"],
    cur: "INR", sal: [25, 42], edge: "skills",
    pitch: "Build production GenAI on AWS and Azure: RAG assistants, agentic ops copilots and AIOps for our managed-services clients. 6–10 yrs overall, 1–2 yrs hands-on GenAI.",
    highlights: [
      ["What You'll Own", "Design and ship RAG and agent workflows on Bedrock and Azure OpenAI, from PoC to a monitored production service."],
      ["Who Thrives Here", "Engineers with solid cloud or data roots who have spent the last 1–2 years building real LLM apps."],
    ],
    description: [
      "The AI Engineering pod inside Cloud & Infra builds GenAI accelerators for IT operations, migration assessment and service desk automation.",
      "Responsibilities:\n• Build RAG pipelines, evaluation harnesses and guardrails.\n• Deploy on Amazon Bedrock, Azure OpenAI and SageMaker.\n• Integrate with ServiceNow, observability and ITSM data.\n• Track cost, latency and quality in production.",
      "Requirements:\n• 6–10 years total experience in software, data or cloud engineering.\n• 1–2 years of relevant hands-on GenAI/LLM work.\n• Strong Python; vector databases; one hyperscaler.",
      "Work model: Hybrid, 3 days a week in Bangalore.",
    ],
    cand: {
      target: "AI Engineer",
      headlines: ["AI Engineer · RAG & agents", "ML Engineer turned GenAI builder", "Data Engineer · LLM apps on AWS"],
      extras: ["Azure OpenAI", "Vector Databases", "SageMaker", "Docker", "FastAPI", "AWS", "MLOps", "Prompt Engineering"],
      wins: [
        () => `Shipped a RAG assistant over ${r.int(12, 60)}K runbooks that resolves ${r.int(22, 41)}% of L1 tickets without a human.`,
        () => `Built an agentic migration-assessment tool that cut discovery from ${r.int(4, 8)} weeks to ${r.int(4, 9)} days on a 900-server estate.`,
        () => `Cut LLM inference cost ${r.int(35, 62)}% by routing between Bedrock models with an eval harness I wrote.`,
        () => `Took a GenAI PoC to production for a pharma client in ${r.int(8, 14)} weeks, with guardrails that passed their AI risk review.`,
      ],
      best: ["I can measure whether the model is actually right, not just whether the demo looks good.", "I get to bridge solid backend engineering with fast-moving LLM tooling."],
      certs: ["AWS Machine Learning Specialty", "Azure AI Engineer Associate", "AWS Solutions Architect Associate", "DeepLearning.AI GenAI with LLMs"],
      domain: "software and data engineering, the last 1–2 in GenAI",
      bio: ["I spent most of my career building data and backend systems before moving into LLM applications.", "I care about evals, cost and guardrails as much as model choice."],
      adjacent: ["Java", "Spring Boot", "Microservices", "SQL", "Kafka", "React", "Jenkins", "Docker"],
    },
  },
  {
    id: "job-ltm-sre",
    title: "Site Reliability Engineer",
    recruiter: PRIYA, region: "IN", city: "Bangalore", mode: "Hybrid", min: 5, max: 9,
    must: ["Kubernetes", "Prometheus", "Python", "Linux", "Grafana"],
    cur: "INR", sal: [20, 34], edge: "remote",
    pitch: "Keep 24x7 platforms for global clients boringly reliable. Own SLOs, observability and automation that takes toil off the managed-services floor.",
    highlights: [
      ["What You'll Own", "SLOs, alerting and incident automation for Kubernetes platforms supporting 3 enterprise clients."],
      ["Why This Role", "An SRE practice that is growing fast, with real say in tooling and a 1-in-6 on-call rotation."],
    ],
    description: [
      "Join the SRE guild in our managed cloud services unit.",
      "Responsibilities:\n• Define and track SLOs with client stakeholders.\n• Run Prometheus, Grafana and Loki stacks at scale.\n• Automate remediation in Python and Kubernetes operators.\n• Lead blameless postmortems.",
      "Requirements:\n• 5–9 years in operations, DevOps or SRE.\n• Strong Linux and Kubernetes troubleshooting.\n• Python scripting for automation.",
      "Work model: Hybrid, 3 days a week in Bangalore (Manyata Tech Park).",
    ],
    cand: {
      target: "Site Reliability Engineer",
      headlines: ["SRE · Observability & automation", "Senior SRE · Kubernetes platforms", "Production Engineer · Linux & K8s"],
      extras: ["Terraform", "AWS", "Docker", "Ansible", "Go", "Loki", "PagerDuty", "Jenkins"],
      wins: [
        () => `Built an SLO program that cut MTTR from ${r.int(45, 80)} to ${r.int(9, 18)} minutes across 3 client platforms.`,
        () => `Automated ${r.int(40, 70)}% of recurring alerts with Python runbooks, freeing two engineers from night shifts.`,
        () => `Migrated monitoring for ${r.int(300, 900)} nodes from Nagios to Prometheus and Grafana with no blind spots.`,
        () => `Ran the incident bridge for a ${r.int(4, 9)}-hour regional outage and wrote the postmortem the client still shares.`,
      ],
      best: ["I can turn a noisy pager into a few alerts that actually matter.", "There's a messy incident to calm down and then make sure never happens again."],
      certs: ["CKA", "CKAD", "AWS SysOps Administrator Associate", "Prometheus Certified Associate"],
      domain: "operations and site reliability",
      bio: ["I started on a NOC floor and moved into SRE because I wanted to fix root causes.", "I like dashboards that tell a story and alerts that wake people for good reasons."],
    },
  },
  // ---------------------------------------------------------------- offshore · Pune
  {
    id: "job-ltm-aws-engineer",
    title: "AWS Cloud Engineer",
    recruiter: PRIYA, region: "IN", city: "Pune", mode: "Hybrid", min: 6, max: 10,
    must: ["AWS", "Terraform", "Python", "Linux", "CloudFormation"],
    cur: "INR", sal: [16, 28], edge: "city",
    pitch: "Build and run AWS estates for global enterprises. Landing zones, migrations and automation, with a pod that ships infrastructure as code every day.",
    highlights: [
      ["What You'll Own", "IaC for VPCs, EC2, RDS, EKS and IAM across client accounts, plus automation that keeps them compliant."],
      ["Why This Role", "AWS Premier Partner work: real migrations, certification vouchers and exposure to MAP-funded programs."],
    ],
    description: [
      "We need AWS Cloud Engineers for migration and managed-services programs out of our Pune (Hinjewadi) delivery centre.",
      "Responsibilities:\n• Build AWS infrastructure with Terraform and CloudFormation.\n• Execute rehost and replatform migrations with AWS MGN and DMS.\n• Automate operations with Python and Lambda.\n• Support production environments and change windows.",
      "Requirements:\n• 6–10 years total, 3+ hands-on AWS.\n• Terraform or CloudFormation in production.\n• AWS Associate certification preferred.",
      "Work model: Hybrid, 3 days a week in Pune.",
    ],
    cand: {
      target: "AWS Cloud Engineer",
      headlines: ["AWS Engineer · IaC & migrations", "Cloud Engineer · AWS automation", "Senior AWS Engineer · Landing zones"],
      extras: ["Lambda", "EKS", "Docker", "Jenkins", "Ansible", "Bash", "CloudWatch", "Git"],
      wins: [
        () => `Migrated ${r.int(250, 900)} servers to AWS with MGN for a US insurer, with every cutover inside the change window.`,
        () => `Rebuilt a hand-clicked AWS estate in Terraform: ${r.int(14, 40)} accounts, drift detection and zero manual changes since.`,
        () => `Wrote Lambda automation that shuts down idle non-prod, saving the client $${r.int(18, 60)}K a month.`,
        () => `Set up AWS Control Tower with ${r.int(20, 80)} guardrails for a bank's new cloud foundation.`,
      ],
      best: ["Everything is in code and the plan output is boring.", "I'm migrating something old and making it cheaper and safer on the way."],
      certs: ["AWS Solutions Architect Associate", "AWS SysOps Administrator Associate", "HashiCorp Terraform Associate", "AWS DevOps Engineer Professional"],
      domain: "infrastructure and AWS engineering",
      bio: ["I came up through Linux administration and moved to AWS when our first client went all-in on cloud.", "I enjoy migrations most: discovery, waves, cutover night, and the cost graph after."],
    },
  },
  {
    id: "job-ltm-devops-engineer",
    title: "DevOps Engineer",
    recruiter: PRIYA, region: "IN", city: "Pune", mode: "Hybrid", min: 6, max: 10,
    must: ["Kubernetes", "Jenkins", "Terraform", "Docker", "AWS"],
    cur: "INR", sal: [18, 30], edge: "junior",
    pitch: "Build CI/CD and container platforms that client product teams love. Pipelines, GitOps and Kubernetes at enterprise scale, out of our Pune hub.",
    highlights: [
      ["What You'll Own", "CI/CD pipelines, GitOps workflows and EKS/AKS clusters for 2 enterprise product portfolios."],
      ["Who Thrives Here", "Engineers who automate the second time they do something and treat pipelines as products."],
    ],
    description: [
      "Our DevOps Center of Excellence builds delivery platforms for application modernization programs.",
      "Responsibilities:\n• Build CI/CD with Jenkins, GitHub Actions and Argo CD.\n• Operate Kubernetes clusters (EKS/AKS) and Helm charts.\n• Provision infrastructure with Terraform.\n• Embed security scanning in pipelines (DevSecOps).",
      "Requirements:\n• 6–10 years total, 4+ in DevOps.\n• Kubernetes, Docker, Jenkins, Terraform, AWS.\n• CKA/CKAD is a plus.",
      "Work model: Hybrid, 3 days a week in Pune.",
    ],
    cand: {
      target: "DevOps Engineer",
      headlines: ["DevOps Engineer · CI/CD & Kubernetes", "Senior DevOps Engineer · GitOps", "Platform Engineer · Pipelines & containers"],
      extras: ["Argo CD", "Helm", "GitHub Actions", "Azure", "Ansible", "Python", "SonarQube", "Linux"],
      wins: [
        () => `Cut release lead time from ${r.int(9, 20)} days to under ${r.int(2, 6)} hours with GitOps on EKS for a retail client.`,
        () => `Built a pipeline template library now used by ${r.int(40, 160)} microservices across 6 teams.`,
        () => `Moved ${r.int(80, 250)} Jenkins jobs to declarative pipelines with SAST and image scanning built in.`,
        () => `Ran the container platform through a ${r.int(5, 12)}x traffic spike during a client's sale event without a page.`,
      ],
      best: ["Developers stop noticing the pipeline because it just works.", "I can kill a manual step for good."],
      certs: ["CKA", "CKAD", "AWS DevOps Engineer Professional", "HashiCorp Terraform Associate", "Azure DevOps Engineer Expert"],
      domain: "build, release and DevOps engineering",
      bio: ["I began as a build and release engineer and grew with the move to containers.", "I like making the right way the easy way for developers."],
    },
  },
  {
    id: "job-ltm-finops",
    title: "FinOps Lead – Cloud Cost Optimization",
    recruiter: PRIYA, region: "IN", city: "Pune", mode: "Hybrid", min: 5, max: 9,
    must: ["FinOps", "AWS", "Azure", "Cost Optimization", "Power BI"],
    cur: "INR", sal: [18, 30], edge: "remote",
    pitch: "Help clients spend smarter on cloud. Own cost visibility, rightsizing and commitment strategy for portfolios worth $40M+ a year.",
    highlights: [
      ["What You'll Own", "Cost dashboards, savings plans strategy, tagging governance and monthly optimization reviews with client CFO teams."],
      ["Why This Role", "FinOps is one of the fastest-growing cloud disciplines. You'll help build our practice from 12 people to 40."],
    ],
    description: [
      "LTM's FinOps practice runs cost optimization as a managed service for global clients.",
      "Responsibilities:\n• Build cost and usage reporting in Power BI and native tools.\n• Drive rightsizing, scheduling and storage tiering.\n• Model Savings Plans and Reserved Instance coverage.\n• Run tagging and showback governance.",
      "Requirements:\n• 5–9 years in cloud operations, finance or engineering.\n• Hands-on AWS and Azure billing data.\n• FinOps Certified Practitioner preferred.",
      "Work model: Hybrid, 3 days a week in Pune.",
    ],
    cand: {
      target: "FinOps Lead",
      headlines: ["FinOps Practitioner · AWS & Azure", "Cloud Cost Analyst · Showback & savings plans", "FinOps Engineer · Automation & reporting"],
      extras: ["SQL", "Python", "Tagging Governance", "Cloudability", "Excel", "GCP", "Kubernetes", "Stakeholder Management"],
      wins: [
        () => `Cut a client's annual cloud bill by $${r.int(2, 9)}.${r.int(1, 9)}M through rightsizing and savings plans, without touching SLAs.`,
        () => `Took tagging compliance from ${r.int(30, 55)}% to ${r.int(92, 99)}% across ${r.int(150, 600)} accounts, enabling showback per business unit.`,
        () => `Built the Power BI cost cockpit a CFO now opens every Monday.`,
        () => `Lifted commitment coverage from ${r.int(35, 55)}% to ${r.int(78, 90)}% while keeping waste under 3%.`,
      ],
      best: ["Engineers and finance finally agree on one number.", "I find the quiet $50K a month nobody was looking at."],
      certs: ["FinOps Certified Practitioner", "FinOps Certified Professional", "AWS Cloud Practitioner", "Azure Fundamentals", "PL-300 Power BI Analyst"],
      domain: "cloud operations and cost management",
      bio: ["I sit between engineering and finance and speak both languages.", "Most of my wins are unglamorous: tags, schedules and well-timed commitments."],
    },
  },
  // ---------------------------------------------------------------- offshore · Mumbai
  {
    id: "job-ltm-presales-architect",
    title: "Presales Solution Architect – Cloud",
    recruiter: PRIYA, region: "IN", city: "Mumbai", mode: "Hybrid", min: 8, max: 10,
    must: ["Solution Architecture", "AWS", "Azure", "RFP Response", "Cost Estimation"],
    cur: "INR", sal: [30, 45], edge: "city",
    pitch: "Win the next big cloud deal. Shape solutions, write winning RFP responses and present to client CXOs alongside our sales leaders.",
    highlights: [
      ["What You'll Own", "Solution design, effort and cost models, and orals for cloud migration and managed services deals of $5–50M."],
      ["Who Thrives Here", "Architects who love the pitch as much as the design, and can build a TCO model at midnight before a deadline."],
    ],
    description: [
      "The Cloud & Infra presales team supports deals across the US, UK and Europe from Mumbai (Powai).",
      "Responsibilities:\n• Lead solutioning for RFPs and proactive proposals.\n• Build effort estimates, pricing inputs and TCO models.\n• Present solutions in client orals.\n• Create reusable solution assets with hyperscaler partners.",
      "Requirements:\n• 8–10 years, with 3+ in presales or solutioning.\n• Strong AWS and Azure knowledge.\n• Excellent written and verbal communication.",
      "Work model: Hybrid, 3 days a week in Mumbai, some US-overlap calls.",
    ],
    cand: {
      target: "Presales Architect",
      headlines: ["Presales Architect · Cloud & infra deals", "Solution Architect · RFPs & orals", "Bid Solution Lead · Migration & managed services"],
      extras: ["Migration", "Managed Services", "GCP", "TCO Modelling", "Stakeholder Management", "Pricing", "Networking", "Presentation"],
      wins: [
        () => `Solutioned a $${r.int(12, 48)}M data-centre exit deal for a US retailer and won it against two global SIs.`,
        () => `Built a TCO model reused on ${r.int(15, 40)} proposals that shortened estimate cycles by half.`,
        () => `Maintained a ${r.int(38, 55)}% win rate on cloud RFPs over two years, presenting at ${r.int(20, 45)} orals.`,
        () => `Co-created an AWS MAP-funded migration offer with our alliance team that generated $${r.int(6, 20)}M pipeline.`,
      ],
      best: ["The RFP is ambiguous and I get to propose something the client didn't know to ask for.", "I'm in front of a client CXO explaining why our design is the safer bet."],
      certs: ["AWS Solutions Architect Professional", "Azure Solutions Architect Expert", "AWS Cloud Practitioner", "Google Professional Cloud Architect"],
      domain: "delivery and presales for cloud and infrastructure",
      bio: ["I moved from delivery into presales because I liked shaping deals more than inheriting them.", "I write fast, estimate carefully and enjoy client orals."],
    },
  },
  {
    id: "job-ltm-migration-lead",
    title: "Cloud Migration Lead – VMware to Azure",
    recruiter: PRIYA, region: "IN", city: "Mumbai", mode: "Hybrid", min: 10, max: 14,
    must: ["Azure", "VMware", "Azure Migrate", "Migration", "Terraform"],
    cur: "INR", sal: [32, 48], edge: "junior",
    pitch: "Lead VMware exits to Azure for clients rethinking their virtualization costs. Plan the waves, run cutover weekends and land thousands of VMs safely.",
    highlights: [
      ["What You'll Own", "Discovery, wave planning, migration factory runbooks and cutover governance for 2,000+ VM estates."],
      ["Why This Role", "VMware licensing changes have made exits the hottest migration work in the market. Real scale, real urgency."],
    ],
    description: [
      "We are scaling our Azure migration factory for VMware exit programs.",
      "Responsibilities:\n• Lead discovery and dependency mapping with Azure Migrate.\n• Plan migration waves and cutover runbooks.\n• Build Azure VMware Solution or native IaaS targets with Terraform.\n• Manage a team of 8–15 migration engineers.",
      "Requirements:\n• 10–14 years total, 4+ leading migrations.\n• Deep VMware vSphere and Azure IaaS.\n• Experience with migration tooling and factory models.",
      "Work model: Hybrid, 3 days a week in Mumbai.",
    ],
    cand: {
      target: "Cloud Migration Lead",
      headlines: ["Migration Lead · VMware to Azure", "Azure Migration Architect · DC exit", "Infrastructure Lead · Virtualization & cloud"],
      extras: ["Azure VMware Solution", "Windows Server", "PowerShell", "Networking", "AWS", "ServiceNow", "Team Leadership", "Backup & DR"],
      wins: [
        () => `Led a VMware exit of ${r.int(1800, 4200)} VMs to Azure over ${r.int(10, 16)} months with a 99.6% first-time cutover rate.`,
        () => `Designed the migration factory runbook now standard across ${r.int(4, 9)} LTM programs.`,
        () => `Cut a client's virtualization licence bill by ${r.int(28, 45)}% by right-sizing during their Azure move.`,
        () => `Ran ${r.int(30, 70)} cutover weekends with a 12-person team and no rollback beyond the change window.`,
      ],
      best: ["It's cutover weekend and the plan is holding.", "I can untangle application dependencies nobody documented."],
      certs: ["Azure Solutions Architect Expert", "Azure Administrator Associate", "VMware VCP-DCV", "PMP"],
      domain: "virtualization, data centre and Azure migration",
      bio: ["A decade of vSphere before I led my first Azure migration.", "I like migration factories: repeatable, measurable and calm."],
    },
  },
  {
    id: "job-ltm-azure-infra",
    title: "Azure Infrastructure Engineer",
    recruiter: PRIYA, region: "IN", city: "Mumbai", mode: "Hybrid", min: 5, max: 8,
    must: ["Azure", "Terraform", "PowerShell", "Azure DevOps", "Networking"],
    cur: "INR", sal: [14, 24], edge: "remote",
    pitch: "Build and automate Azure foundations for BFSI clients. Hub-and-spoke networks, policy, IaC pipelines and the occasional tricky ExpressRoute.",
    highlights: [
      ["What You'll Own", "Azure networking, IaC pipelines in Azure DevOps and policy-as-code for regulated client tenants."],
      ["Who Thrives Here", "Engineers who like networking puzzles and automating everything with PowerShell and Terraform."],
    ],
    description: [
      "Join our Azure engineering pod serving banks and insurers.",
      "Responsibilities:\n• Build hub-and-spoke networks, Azure Firewall and ExpressRoute.\n• Write Terraform modules and Azure DevOps pipelines.\n• Implement Azure Policy and RBAC guardrails.\n• Support migrations and BAU changes.",
      "Requirements:\n• 5–8 years total, 3+ on Azure.\n• Terraform, PowerShell, Azure networking.\n• AZ-104 or AZ-700 preferred.",
      "Work model: Hybrid, 3 days a week in Mumbai.",
    ],
    cand: {
      target: "Azure Infrastructure Engineer",
      headlines: ["Azure Engineer · Networking & IaC", "Azure Cloud Engineer · Policy & automation", "Infrastructure Engineer · Azure & Windows"],
      extras: ["Azure Policy", "Windows Server", "Active Directory", "Bicep", "AKS", "Linux", "Azure Firewall", "Git"],
      wins: [
        () => `Built a hub-and-spoke Azure network for a bank across ${r.int(3, 6)} regions with ExpressRoute and zero firewall gaps at audit.`,
        () => `Turned ${r.int(60, 200)} hand-built Azure resources into Terraform modules with Azure DevOps approvals.`,
        () => `Wrote PowerShell automation that cut new-subscription setup from ${r.int(3, 6)} days to ${r.int(30, 90)} minutes.`,
        () => `Rolled out Azure Policy guardrails that blocked ${r.int(200, 900)} non-compliant deployments in the first quarter.`,
      ],
      best: ["There's a routing problem nobody can explain yet.", "I can replace a runbook with a pipeline."],
      certs: ["Azure Administrator Associate", "Azure Network Engineer Associate", "HashiCorp Terraform Associate", "Azure DevOps Engineer Expert"],
      domain: "Windows, networking and Azure infrastructure",
      bio: ["Windows and network admin first, Azure engineer since our first client went cloud.", "I enjoy regulated environments where the details actually matter."],
    },
  },
  // ---------------------------------------------------------------- offshore · Noida
  {
    id: "job-ltm-system-admin",
    title: "System Administrator – Linux & Windows",
    recruiter: PRIYA, region: "IN", city: "Noida", mode: "On-site", min: 4, max: 6,
    must: ["Linux", "Windows Server", "VMware", "Active Directory", "Shell Scripting"],
    cur: "INR", sal: [6, 10], edge: "city",
    pitch: "Run the servers that keep global clients online. Patching, AD, VMware and automation in a 24x7 managed infrastructure centre.",
    highlights: [
      ["What You'll Own", "L2/L3 administration for 1,500+ Linux and Windows servers, patch cycles and VMware clusters."],
      ["Why This Role", "A clear path into cloud: our sysadmins rotate into Azure and AWS pods with paid certifications."],
    ],
    description: [
      "Our Noida (Sector 62) infrastructure operations centre supports US and European clients around the clock.",
      "Responsibilities:\n• Administer RHEL, Ubuntu and Windows Server fleets.\n• Manage Active Directory, DNS, DHCP and GPOs.\n• Operate VMware vSphere clusters.\n• Automate patching and health checks with shell and PowerShell.",
      "Requirements:\n• 4–6 years system administration.\n• Linux and Windows Server, VMware, AD.\n• Willingness to work rotational shifts.",
      "Work model: On-site in Noida, rotational shifts.",
    ],
    cand: {
      target: "System Administrator",
      headlines: ["System Administrator · Linux & Windows", "Senior Sysadmin · VMware & AD", "Infrastructure Engineer · Server operations"],
      extras: ["PowerShell", "Ansible", "ServiceNow", "Backup & DR", "Azure", "Patching", "DNS", "Nagios"],
      wins: [
        () => `Automated monthly patching for ${r.int(900, 2400)} servers, cutting the window from 3 nights to 1.`,
        () => `Rebuilt a failing VMware cluster at 2 AM with zero data loss for a US healthcare client.`,
        () => `Cleaned up Active Directory for ${r.int(8, 25)}K users, removing ${r.int(1200, 4000)} stale accounts before an audit.`,
        () => `Wrote shell health checks that caught ${r.int(30, 90)} disk and memory issues before they became tickets.`,
      ],
      best: ["The night shift is quiet because I fixed the root cause in the day.", "I get to script away a task I've done by hand too many times."],
      certs: ["RHCSA", "Microsoft Azure Administrator Associate", "VMware VCP-DCV", "ITIL 4 Foundation"],
      domain: "system administration",
      bio: ["I've run mixed Linux and Windows estates in a 24x7 operations centre.", "I'm working towards a cloud role and already hold my first Azure certification."],
    },
  },
  {
    id: "job-ltm-cloud-support",
    title: "Cloud Support Engineer (L2)",
    recruiter: PRIYA, region: "IN", city: "Noida", mode: "Hybrid", min: 4, max: 6,
    must: ["AWS", "Azure", "Linux", "ITIL", "CloudWatch"],
    cur: "INR", sal: [7, 12], edge: "junior",
    pitch: "Be the first line of defence for client cloud estates. Troubleshoot, resolve and automate L2 incidents across AWS and Azure in a follow-the-sun team.",
    highlights: [
      ["What You'll Own", "L2 incident resolution, monitoring and change execution for AWS and Azure workloads under strict SLAs."],
      ["Why This Role", "Hands-on exposure to two hyperscalers, a certification budget and a path to cloud engineering."],
    ],
    description: [
      "Join our Cloud Managed Services desk in Noida.",
      "Responsibilities:\n• Resolve L2 incidents on EC2, Azure VMs, storage and networking.\n• Monitor with CloudWatch and Azure Monitor.\n• Execute standard changes under ITIL.\n• Write KB articles and small automations.",
      "Requirements:\n• 4–6 years in infrastructure or cloud support.\n• AWS and Azure fundamentals, Linux.\n• ITIL Foundation; shift flexibility.",
      "Work model: Hybrid, 3 days a week in Noida, rotational shifts.",
    ],
    cand: {
      target: "Cloud Support Engineer",
      headlines: ["Cloud Support Engineer · AWS & Azure", "L2 Cloud Operations Engineer", "Cloud Ops Analyst · Monitoring & incidents"],
      extras: ["Azure Monitor", "ServiceNow", "Windows Server", "Bash", "Networking", "Backup & DR", "Python", "PowerShell"],
      wins: [
        () => `Kept a ${r.int(98, 99)}.${r.int(5, 9)}% SLA on ${r.int(400, 1500)} monthly incidents for a UK retail client.`,
        () => `Wrote ${r.int(30, 90)} KB articles that let L1 close common EC2 and VM issues on their own.`,
        () => `Built CloudWatch alarms that caught a failing RDS replica ${r.int(20, 60)} minutes before customers noticed.`,
        () => `Automated user and disk requests with scripts, cutting ticket handling time by ${r.int(25, 45)}%.`,
      ],
      best: ["The ticket is weird and the logs are the only clue.", "I can turn a repeat incident into a fix that sticks."],
      certs: ["AWS Cloud Practitioner", "AWS SysOps Administrator Associate", "Azure Administrator Associate", "ITIL 4 Foundation"],
      domain: "IT and cloud support",
      bio: ["I've worked in follow-the-sun support teams for global clients.", "I like calm troubleshooting and leaving good notes for the next shift."],
    },
  },
  {
    id: "job-ltm-cloud-security",
    title: "Cloud Security Engineer",
    recruiter: PRIYA, region: "IN", city: "Noida", mode: "Hybrid", min: 6, max: 10,
    must: ["AWS", "Azure", "IAM", "CSPM", "Terraform"],
    cur: "INR", sal: [22, 36], edge: "skills",
    pitch: "Secure multi-cloud estates for regulated clients. Guardrails, CSPM, identity and policy-as-code that keep engineers fast and auditors happy.",
    highlights: [
      ["What You'll Own", "CSPM rollout, IAM design, security guardrails and audit evidence across AWS and Azure client tenants."],
      ["Who Thrives Here", "Security engineers who code, prefer guardrails over gates, and can explain risk to a CISO."],
    ],
    description: [
      "Join the Cloud Security CoE serving BFSI and healthcare clients.",
      "Responsibilities:\n• Deploy and tune CSPM (Wiz, Prisma Cloud, Defender for Cloud).\n• Design IAM, SCPs and Azure Policy guardrails.\n• Build policy-as-code checks in Terraform pipelines.\n• Support ISO 27001, SOC 2 and PCI audits.",
      "Requirements:\n• 6–10 years in security or cloud engineering.\n• Deep AWS and Azure identity.\n• Terraform and scripting.",
      "Work model: Hybrid, 3 days a week in Noida.",
    ],
    cand: {
      target: "Cloud Security Engineer",
      headlines: ["Cloud Security Engineer · CSPM & IAM", "DevSecOps Engineer · Policy as code", "Security Architect · AWS & Azure"],
      extras: ["Wiz", "Defender for Cloud", "Python", "Kubernetes", "SIEM", "Security", "Zero Trust", "OPA"],
      wins: [
        () => `Rolled out CSPM across ${r.int(150, 500)} cloud accounts and cut critical misconfigurations by ${r.int(70, 92)}% in a quarter.`,
        () => `Designed least-privilege IAM for a bank, removing ${r.int(1500, 6000)} unused permissions with no outages.`,
        () => `Built Terraform policy checks that block public storage and open ports before they reach production.`,
        () => `Led cloud evidence for a PCI-DSS audit with zero findings on ${r.int(2, 4)} in-scope environments.`,
      ],
      best: ["I can make the secure option the default one.", "There's an audit coming and the evidence already exists."],
      certs: ["AWS Security Specialty", "Azure Security Engineer Associate", "CCSP", "CKS", "CISSP"],
      domain: "security and cloud engineering",
      bio: ["I moved from network security into cloud as clients moved their crown jewels.", "I believe guardrails beat gates."],
      adjacent: ["Firewalls", "Palo Alto", "Checkpoint", "SIEM", "Splunk", "Incident Response", "Networking", "ISO 27001"],
    },
  },
  // ---------------------------------------------------------------- onsite · United States
  {
    id: "job-ltm-aws-sales-us",
    title: "AWS Alliance Sales Executive",
    recruiter: JORDAN, region: "US", city: "United States (any state)", mode: "Remote", min: 10, max: 15,
    must: ["Enterprise Sales", "AWS Co-sell", "Cloud Migration", "AWS MAP", "Salesforce CRM"],
    cur: "USD", sal: [150, 180], edge: "junior",
    salaryBand: "$150K–$180K base + $90K–$120K variable",
    pitch: "Sell AWS-led transformation with one of AWS's largest SI partners. Co-sell with AWS account teams, use MAP funding and build an 8-figure pipeline. Any US state.",
    highlights: [
      ["What You'll Own", "A $15M+ annual quota for AWS migration and modernization services, co-selling with AWS field teams."],
      ["Why This Role", "Uncapped variable, Premier Partner status, and an offshore delivery engine that makes your deals win."],
    ],
    description: [
      "Join LTM's AWS Business Unit as an Alliance Sales Executive.",
      "Responsibilities:\n• Build and close AWS migration, modernization and managed services deals.\n• Co-sell with AWS account managers and partner development managers.\n• Package MAP and other AWS funding programs into proposals.\n• Keep pipeline hygiene in Salesforce.",
      "Requirements:\n• 10–15 years in enterprise IT services sales, 4+ selling cloud.\n• Strong AWS ecosystem relationships.\n• Track record of $10M+ annual bookings.",
      "Work model: Remote from any US state, travel up to 50% to clients and AWS offices.",
    ],
    cand: {
      target: "AWS Alliance Sales",
      headlines: ["Cloud Sales Director · AWS ecosystem", "Enterprise Account Executive · Cloud services", "Alliance Sales Lead · AWS & migration"],
      extras: ["Account Management", "Deal Shaping", "Negotiation", "Pipeline Management", "Azure", "Managed Services", "BFSI", "Retail"],
      wins: [
        () => `Closed $${r.int(14, 32)}M in AWS migration bookings in FY25, ${r.int(118, 160)}% of quota.`,
        () => `Co-sold a $${r.int(8, 20)}M MAP-funded mainframe and data-centre exit with the AWS field team for a US insurer.`,
        () => `Built an AWS partner pipeline from zero to $${r.int(40, 90)}M in ${r.int(14, 24)} months in a new territory.`,
        () => `President's Club ${r.int(2, 4)} years running at a global SI.`,
      ],
      best: ["The AWS rep, the client and our delivery team are all pulling the same way.", "I'm opening a logo nobody thought we could win."],
      certs: ["AWS Cloud Practitioner", "AWS Partner: Sales Accreditation", "MEDDICC trained", "Azure Fundamentals"],
      domain: "enterprise technology sales",
      bio: ["I sell outcomes, not hours, and I lean on hyperscaler partnerships to do it.", "Most of my bookings came from migration and managed services deals."],
    },
  },
  {
    id: "job-ltm-client-partner-us",
    title: "Client Partner – Cloud & Infra (BFSI)",
    recruiter: JORDAN, region: "US", city: "New York", mode: "On-site", min: 16, max: 18,
    must: ["Account Management", "P&L Ownership", "Cloud Transformation", "BFSI", "Deal Shaping"],
    cur: "USD", sal: [240, 280], edge: "city",
    salaryBand: "$240K–$280K base + 30% variable",
    pitch: "Own and grow a $40M+ BFSI portfolio in New York. Be the trusted advisor to client CIOs, shape transformation deals and lead a 300-person delivery organization.",
    highlights: [
      ["What You'll Own", "Revenue, margin and growth of 2–3 strategic banking accounts, plus the relationships with their CIO and CTO teams."],
      ["Who Thrives Here", "Leaders who have grown accounts from $20M to $50M and can run a QBR and a war room in the same week."],
    ],
    description: [
      "LTM is hiring a Client Partner for its Cloud & Infra business with leading US financial institutions.",
      "Responsibilities:\n• Own account P&L, revenue growth and client satisfaction.\n• Shape large cloud transformation and managed services deals.\n• Build executive relationships across client IT and business.\n• Orchestrate global delivery and practice teams.",
      "Requirements:\n• 16–18 years in IT services, 6+ in client-facing account leadership.\n• BFSI domain depth.\n• Proven P&L ownership of $25M+ accounts.",
      "Work model: On-site at client locations in Manhattan, 4–5 days a week.",
    ],
    cand: {
      target: "Client Partner",
      headlines: ["Client Partner · BFSI cloud services", "Account Director · Banking & capital markets", "Delivery Partner · Infra transformation"],
      extras: ["Stakeholder Management", "Managed Services", "AWS", "Azure", "Contract Negotiation", "Pricing", "Salesforce CRM", "Capital Markets"],
      wins: [
        () => `Grew a tier-1 bank account from $${r.int(14, 24)}M to $${r.int(38, 60)}M in ${r.int(3, 5)} years at ${r.int(28, 36)}% margin.`,
        () => `Shaped and won a $${r.int(60, 140)}M infrastructure managed services renewal against an incumbent.`,
        () => `Rescued a strategic account at risk, moving CSAT from ${r.int(4, 6)} to ${r.int(8, 9)} and securing a 5-year extension.`,
        () => `Led a ${r.int(250, 600)}-person onsite-offshore team through a regulator-driven data-centre exit.`,
      ],
      best: ["A client CIO calls me before they call the competition.", "We're shaping a deal that changes the account's trajectory."],
      certs: ["AWS Cloud Practitioner", "Wharton Executive Program", "ITIL 4 Strategic Leader", "PMP"],
      domain: "IT services delivery and account leadership",
      bio: ["I've spent my career on the client side of IT services, mostly with banks.", "I measure success in renewals, references and the margin line."],
    },
  },
  {
    id: "job-ltm-cloud-architect-nj",
    title: "Onsite Cloud Architect – Life Sciences",
    recruiter: JORDAN, region: "US", city: "Jersey City", mode: "On-site", min: 12, max: 16,
    must: ["AWS", "Azure", "Landing Zone", "GxP Compliance", "Terraform"],
    cur: "USD", sal: [165, 195], edge: "remote",
    salaryBand: "$165K–$195K + bonus",
    pitch: "Be the onsite architect for a top-10 pharma client in New Jersey. Lead validated cloud platforms, guide the offshore team and own the architecture relationship.",
    highlights: [
      ["What You'll Own", "Validated AWS and Azure landing zones, architecture decisions and design authority for a pharma client's cloud program."],
      ["Why This Role", "A long-running strategic account, real GxP work and a 120-person offshore team that builds what you design."],
    ],
    description: [
      "LTM's Life Sciences cloud program needs an onsite Cloud Architect in New Jersey.",
      "Responsibilities:\n• Design GxP-validated landing zones on AWS and Azure.\n• Lead architecture reviews and client design authority meetings.\n• Translate requirements for the offshore engineering team.\n• Support CSV/CSA documentation and audits.",
      "Requirements:\n• 12–16 years total, 6+ in cloud architecture.\n• Pharma or life sciences experience with GxP.\n• AWS or Azure professional certification.",
      "Work model: On-site at client campus in New Jersey, 4 days a week.",
    ],
    cand: {
      target: "Cloud Architect",
      headlines: ["Cloud Architect · Life sciences", "Senior Cloud Architect · Regulated workloads", "Infrastructure Architect · AWS & Azure"],
      extras: ["Kubernetes", "Security", "Migration", "Networking", "Validation", "Stakeholder Management", "GCP", "SAP on Cloud"],
      wins: [
        () => `Designed a GxP-validated AWS landing zone for a pharma major, passing FDA-readiness review on the first attempt.`,
        () => `Moved ${r.int(300, 900)} lab and manufacturing workloads to Azure with full validation documentation.`,
        () => `Led design authority for a $${r.int(20, 45)}M cloud program with a ${r.int(80, 150)}-person offshore team.`,
        () => `Cut a client's validation effort by ${r.int(30, 50)}% by moving from CSV to risk-based CSA with automated evidence.`,
      ],
      best: ["I'm the bridge between a regulated client and a fast offshore team.", "Compliance and speed both win."],
      certs: ["AWS Solutions Architect Professional", "Azure Solutions Architect Expert", "CKA", "Certified Validation Professional"],
      domain: "infrastructure and cloud architecture, mostly in life sciences",
      bio: ["I've worked onsite with pharma clients for most of my career.", "I'm comfortable in audits and in architecture reviews."],
    },
  },
  {
    id: "job-ltm-migration-pm-dallas",
    title: "Cloud Migration Program Manager",
    recruiter: JORDAN, region: "US", city: "Dallas", mode: "On-site", min: 12, max: 16,
    must: ["Program Management", "Cloud Migration", "AWS", "VMware", "Stakeholder Management"],
    cur: "USD", sal: [150, 175], edge: "city",
    salaryBand: "$150K–$175K + bonus",
    pitch: "Run a 3,000-server migration for a Dallas-based retail and logistics client. Own the plan, the risks and the client steering committee.",
    highlights: [
      ["What You'll Own", "End-to-end program governance, wave schedules, risk logs and steering committees for a multi-year AWS migration."],
      ["Who Thrives Here", "PMs with technical depth who can read a dependency map and hold a vendor-heavy room together."],
    ],
    description: [
      "We are hiring an onsite Program Manager in Dallas for a large data-centre exit program.",
      "Responsibilities:\n• Own integrated program plan and wave schedule.\n• Run steering committees and client governance.\n• Manage risks, dependencies and change control.\n• Coordinate onsite and offshore migration teams.",
      "Requirements:\n• 12–16 years total, 5+ managing infrastructure or cloud programs.\n• AWS migration and VMware background.\n• PMP or equivalent.",
      "Work model: On-site at client offices in Dallas, 4–5 days a week.",
    ],
    cand: {
      target: "Migration Program Manager",
      headlines: ["Program Manager · Cloud migration", "Senior PM · Data-centre exit", "Delivery Manager · Infrastructure programs"],
      extras: ["PMP", "Agile", "Risk Management", "Azure", "Budgeting", "ServiceNow", "Vendor Management", "Jira"],
      wins: [
        () => `Delivered a ${r.int(1800, 3500)}-server AWS migration ${r.int(6, 12)} weeks early and ${r.int(4, 11)}% under budget.`,
        () => `Ran steering committees for a $${r.int(25, 60)}M program across 5 vendors with zero escalations to the client CIO.`,
        () => `Rebaselined a failing migration, recovering ${r.int(3, 6)} months of slip in two quarters.`,
        () => `Managed ${r.int(60, 140)} cutover events with a 99% success rate.`,
      ],
      best: ["The plan is complex but everyone knows what happens next.", "I can turn a red program green."],
      certs: ["PMP", "SAFe Agilist", "AWS Cloud Practitioner", "ITIL 4 Foundation", "PgMP"],
      domain: "infrastructure delivery and program management",
      bio: ["I've managed infrastructure programs for retailers, logistics firms and banks.", "I stay technical enough to challenge the plan."],
    },
  },
  {
    id: "job-ltm-cloud-ops-tampa",
    title: "Cloud Operations Lead (Onsite)",
    recruiter: JORDAN, region: "US", city: "Tampa", mode: "On-site", min: 10, max: 14,
    must: ["AWS", "ITIL", "ServiceNow", "Linux", "Incident Management"],
    cur: "USD", sal: [125, 145], edge: "junior",
    salaryBand: "$125K–$145K + bonus",
    pitch: "Lead cloud operations onsite for a Florida healthcare client. Own major incidents, service reviews and a 60-person offshore operations team.",
    highlights: [
      ["What You'll Own", "Service delivery, major incident management and monthly service reviews for a 24x7 AWS managed-services contract."],
      ["Why This Role", "A stable, growing account where operations leaders move into delivery management within two years."],
    ],
    description: [
      "LTM is hiring an onsite Cloud Operations Lead in Tampa, Florida.",
      "Responsibilities:\n• Lead major incidents and problem management.\n• Run service reviews and SLA reporting.\n• Coordinate offshore L2/L3 operations teams.\n• Drive automation and continuous improvement.",
      "Requirements:\n• 10–14 years in infrastructure operations, 3+ on AWS.\n• ITIL processes and ServiceNow.\n• Healthcare or regulated industry exposure preferred.",
      "Work model: On-site at client offices in Tampa, 5 days a week.",
    ],
    cand: {
      target: "Cloud Operations Lead",
      headlines: ["Cloud Operations Lead · AWS managed services", "Service Delivery Manager · Infra ops", "Major Incident Manager · Cloud"],
      extras: ["Azure", "Problem Management", "Automation", "Windows Server", "Team Leadership", "SLA Management", "Python", "Healthcare"],
      wins: [
        () => `Cut P1 incidents by ${r.int(40, 65)}% in a year through problem management on a healthcare AWS estate.`,
        () => `Ran ${r.int(12, 30)} major incident bridges with average restore under ${r.int(40, 75)} minutes.`,
        () => `Led a ${r.int(40, 80)}-person offshore ops team to the client's top vendor score two years running.`,
        () => `Automated SLA reporting in ServiceNow, saving ${r.int(20, 40)} hours a month.`,
      ],
      best: ["It's a major incident and the client trusts me to run the bridge.", "I can make operations predictable."],
      certs: ["ITIL 4 Managing Professional", "AWS SysOps Administrator Associate", "ServiceNow CSA", "PMP"],
      domain: "infrastructure operations and service delivery",
      bio: ["I've run onsite operations for healthcare and insurance clients in Florida.", "Calm under pressure, obsessed with root causes."],
    },
  },
  // ---------------------------------------------------------------- onsite · UK & Europe
  {
    id: "job-ltm-client-partner-uk",
    title: "Client Partner – Cloud & Infra (UK)",
    recruiter: HANNAH, region: "UK", city: "London", mode: "On-site", min: 16, max: 18,
    must: ["Account Management", "P&L Ownership", "Cloud Transformation", "BFSI", "Deal Shaping"],
    cur: "GBP", sal: [150, 180], edge: "skills",
    salaryBand: "£150K–£180K + 25% bonus",
    pitch: "Lead and grow a £30M+ financial services portfolio in London. Own executive relationships, shape transformation deals and steer global delivery.",
    highlights: [
      ["What You'll Own", "P&L, growth and executive relationships for strategic UK insurance and banking accounts."],
      ["Who Thrives Here", "Leaders with a City network who can grow accounts and keep a global delivery team aligned."],
    ],
    description: [
      "LTM is hiring a Client Partner in London for its Cloud & Infra business with UK financial services clients.",
      "Responsibilities:\n• Own account P&L and growth targets.\n• Build CIO and CTO-level relationships.\n• Shape cloud transformation and managed services deals.\n• Lead account governance and delivery assurance.",
      "Requirements:\n• 16–18 years in IT services, 6+ in account leadership.\n• UK BFSI client relationships.\n• Proven P&L ownership of £20M+ accounts.",
      "Work model: On-site at client locations in the City and Canary Wharf, 4 days a week.",
    ],
    cand: {
      target: "Client Partner",
      headlines: ["Client Partner · UK financial services", "Account Director · Insurance & banking", "Delivery Director · Cloud & infra"],
      extras: ["Stakeholder Management", "Managed Services", "Azure", "AWS", "Contract Negotiation", "Pricing", "Insurance", "Regulatory Change"],
      wins: [
        () => `Grew a UK insurer account from £${r.int(10, 18)}M to £${r.int(28, 45)}M in ${r.int(3, 5)} years.`,
        () => `Won a £${r.int(40, 110)}M cloud and infrastructure managed services deal with a high-street bank.`,
        () => `Led a ${r.int(200, 500)}-person delivery organization through a regulator-mandated resilience program.`,
        () => `Turned a loss-making account to ${r.int(22, 30)}% margin in 18 months while lifting CSAT.`,
      ],
      best: ["The client sees me as part of their leadership team.", "We're shaping a deal that sets the account up for five years."],
      certs: ["AWS Cloud Practitioner", "London Business School Senior Executive Programme", "ITIL 4 Strategic Leader"],
      domain: "IT services account leadership",
      bio: ["I've led UK financial services accounts for global IT services firms.", "Long relationships, honest conversations, healthy margins."],
      adjacent: ["Product Management", "Digital Marketing", "UX Strategy", "E-commerce", "Agile Coaching", "Brand Strategy", "Analytics", "CRM"],
    },
  },
  {
    id: "job-ltm-azure-architect-ams",
    title: "Azure Cloud Architect (Onsite)",
    recruiter: HANNAH, region: "NL", city: "Amsterdam", mode: "On-site", min: 10, max: 15,
    must: ["Azure", "Terraform", "Kubernetes", "Landing Zone", "Networking"],
    cur: "EUR", sal: [95, 120], edge: "city",
    salaryBand: "€95K–€120K + expat ruling eligible",
    pitch: "Architect Azure platforms onsite for a Dutch logistics leader. Landing zones, AKS and network design, with a global team to build them.",
    highlights: [
      ["What You'll Own", "Azure landing zone, AKS platform and hybrid network architecture for a logistics client's cloud-first program."],
      ["Why This Role", "A multi-year program in Amsterdam with real architecture ownership and an EU-wide client footprint."],
    ],
    description: [
      "LTM is hiring an onsite Azure Cloud Architect in Amsterdam.",
      "Responsibilities:\n• Design Azure landing zones with Terraform.\n• Architect AKS platforms and shared services.\n• Design hybrid connectivity and network security.\n• Lead design authority with the client's architecture board.",
      "Requirements:\n• 10–15 years total, 5+ in Azure architecture.\n• Terraform, Kubernetes and Azure networking.\n• EU work authorization or eligibility for a skilled-migrant permit.",
      "Work model: On-site at client offices in Amsterdam, 4 days a week.",
    ],
    cand: {
      target: "Azure Cloud Architect",
      headlines: ["Azure Architect · Landing zones & AKS", "Cloud Architect · Azure & networking", "Platform Architect · Kubernetes on Azure"],
      extras: ["Azure Policy", "Bicep", "Security", "Azure DevOps", "AWS", "Migration", "Stakeholder Management", "GitOps"],
      wins: [
        () => `Designed an Azure landing zone for a logistics group across ${r.int(8, 20)} EU countries with policy-driven guardrails.`,
        () => `Built an AKS platform running ${r.int(150, 500)} services with GitOps and zero-downtime upgrades.`,
        () => `Re-architected hybrid connectivity for ${r.int(30, 90)} warehouses, cutting latency by ${r.int(25, 50)}%.`,
        () => `Led a cloud architecture board that approved ${r.int(40, 120)} designs in a year without slowing delivery.`,
      ],
      best: ["I own the platform design and work side by side with the client's teams.", "Networking, Kubernetes and governance all meet in one design."],
      certs: ["Azure Solutions Architect Expert", "Azure Network Engineer Associate", "CKA", "HashiCorp Terraform Associate"],
      domain: "infrastructure and Azure architecture",
      bio: ["I've worked onsite with Benelux clients across logistics and finance.", "I like platforms that are boring to run and easy to build on."],
    },
  },
];

// ------------------------------------------------------------------ jobs
const jobs = ROLES.map((role) => ({
  jobId: role.id,
  recruiterId: role.recruiter,
  recruiterName: RECRUITER_NAME[role.recruiter],
  companyName: "LTM",
  roleTitle: role.title,
  isActive: true,
  city: role.city,
  workMode: role.mode,
  minExperience: role.min,
  maxExperience: role.max,
  mustHaveSkills: role.must,
  salaryBand: role.salaryBand ?? money(role.cur, role.sal[0], role.sal[1]),
  pitch: role.pitch,
  highlights: role.highlights.map(([prompt, answer]) => ({ prompt, answer })),
  fullDescription: role.description.join("\n\n"),
}));

// ------------------------------------------------------------------ candidates
const TIERS = ["strong", "strong", "partial", "partial", "edge"];

function candidateCity(role, tier) {
  if (tier === "edge" && role.edge === "city") return pick(OTHER_CITY[role.region](role.city));
  if (role.mode === "Remote") return pick(US_METROS);
  return role.city;
}

function candidateMode(role, tier) {
  if (tier === "edge" && role.edge === "remote") return "Remote";
  if (role.mode === "Remote") return tier === "partial" ? pick(["Hybrid", "On-site"]) : "Remote";
  if (role.mode === "On-site") return "On-site";
  // Hybrid role: strong candidates mostly Hybrid, partial candidates often On-site (compatible, lower score).
  if (tier === "partial") return rand() < 0.6 ? "On-site" : "Hybrid";
  return rand() < 0.8 ? "Hybrid" : "On-site";
}

function candidateExperience(role, tier) {
  if (tier === "edge" && role.edge === "junior") return Math.max(1, role.min - int(2, 4));
  if (tier === "partial") return rand() < 0.5 ? role.min - 1 : role.max + int(1, 4);
  return int(role.min, role.max);
}

function candidateSkills(role, tier) {
  const c = role.cand;
  if (tier === "edge" && role.edge === "skills") {
    const adj = shuffle(c.adjacent);
    return [...adj.slice(0, 4).map((name) => ({ name, core: true })), ...adj.slice(4, 8).map((name) => ({ name, core: false }))];
  }
  const must = shuffle(role.must);
  const extras = shuffle(c.extras);
  let core;
  let rest;
  if (tier === "partial") {
    // 2 must-haves: one core, one supporting.
    core = [must[0], ...extras.slice(0, 3)];
    rest = [must[1], ...extras.slice(3, 6)];
  } else {
    const nCore = rand() < 0.5 ? 4 : 3;
    core = must.slice(0, nCore);
    while (core.length < 4) core.push(extras.shift());
    rest = [...must.slice(nCore, nCore + 1), ...extras].slice(0, 4);
  }
  const seen = new Set();
  const out = [];
  for (const [list, isCore] of [[core, true], [rest, false]]) {
    for (const name of list) {
      if (!name || seen.has(name)) continue;
      seen.add(name);
      out.push({ name, core: isCore });
    }
  }
  for (const name of shuffle(c.extras)) {
    if (out.length >= LIMITS.skills) break;
    if (!seen.has(name)) {
      seen.add(name);
      out.push({ name, core: false });
    }
  }
  return out.slice(0, LIMITS.skills);
}

function candidateSalary(role, years) {
  const [lo, hi] = role.sal;
  const span = Math.max(1, role.max - role.min);
  const t = Math.min(1.35, Math.max(-0.4, (years - role.min) / span));
  const base = lo + (hi - lo) * t;
  const step = role.cur === "INR" ? (lo < 20 ? 1 : 2) : 5;
  const a = Math.max(step, Math.round((base * (0.92 + rand() * 0.12)) / step) * step);
  const b = a + step * (role.cur === "INR" ? (lo < 20 ? int(2, 3) : int(2, 4)) : int(2, 4));
  return money(role.cur, a, b);
}

function regionFor(role, city) {
  if (role.region === "IN") return "IN";
  if (role.region === "NL") return rand() < 0.25 ? "IN" : "NL"; // expat architects are common in NL
  if (role.region === "UK") return rand() < 0.2 ? "IN" : "UK";
  return city && rand() < 0.2 ? "IN" : "US"; // Indian-origin professionals in US onsite roles
}

const seekers = [];
const targeted = {}; // jobId -> uids in TIERS order

// Aarav Mehta (the demo Talent) is the first strong SRE candidate; his profile is hand-tuned so his
// deck shows a spread: SRE (strong), Cloud Architect (1 yr under), AI Engineer and AWS Sales (weak).
const AARAV = {
  uid: "seeker-aarav",
  name: "Aarav Mehta",
  avatarUrl: "",
  headline: "Senior SRE · Kubernetes & IaC",
  currentCity: "Bangalore",
  activeRole: "seeker",
  targetRole: "Site Reliability Engineer",
  experienceYears: 9,
  workMode: "Hybrid",
  expectedSalary: "₹32–36 LPA",
  noticePeriod: "30 days",
  skills: [
    { name: "Kubernetes", core: true },
    { name: "Terraform", core: true },
    { name: "AWS", core: true },
    { name: "Python", core: true },
    { name: "Prometheus", core: false },
    { name: "Linux", core: false },
    { name: "Grafana", core: false },
    { name: "Docker", core: false },
  ],
  highlights: [
    { prompt: "Signature Win", answer: "Moved 140 services to EKS with zero-downtime cutovers and cut infra spend 31% for a US fintech client." },
    { prompt: "I'm at my best when", answer: "I can turn a messy on-call rotation into boring, well-paved golden paths." },
  ],
  bio: "Nine years in infrastructure, the last five in SRE and platform work for global clients. I care about paved roads, sane defaults and pager-free weekends. Eyeing a move into cloud architecture next.",
};

for (const role of ROLES) {
  targeted[role.id] = [];
  TIERS.forEach((tier, i) => {
    if (role.id === "job-ltm-sre" && i === 0) {
      seekers.push(AARAV);
      targeted[role.id].push(AARAV.uid);
      return;
    }
    const c = role.cand;
    const city = candidateCity(role, tier);
    const region = regionFor(role, tier === "edge" && role.edge === "city");
    const name = newName(region);
    const years = candidateExperience(role, tier);
    const mode = candidateMode(role, tier);
    const skills = candidateSkills(role, tier);
    const noticeRegion = role.region;
    const second =
      rand() < 0.5
        ? { prompt: "Certifications", answer: shuffle(c.certs).slice(0, int(2, 3)).join(", ") + "." }
        : { prompt: "I'm at my best when", answer: pick(c.best) };
    const modePhrase =
      mode === "Remote" ? ", looking for remote work" : mode === "On-site" ? ", happy to work on-site" : ", open to hybrid";
    const isAdjacent = tier === "edge" && role.edge === "skills";
    const domain = isAdjacent ? "adjacent technology roles" : c.domain;
    const seeker = {
      uid: `seeker-${slug(name)}`,
      name,
      avatarUrl: "",
      headline: isAdjacent ? `${skills[0].name} & ${skills[1].name} specialist · exploring ${c.target} roles` : pick(c.headlines),
      currentCity: city,
      activeRole: "seeker",
      targetRole: c.target,
      experienceYears: years,
      workMode: mode,
      expectedSalary: candidateSalary(role, years),
      noticePeriod: pick(NOTICE[noticeRegion]),
      skills,
      highlights: [{ prompt: "Signature Win", answer: thousands(pick(c.wins)()) }, second],
      bio: `${years} years in ${domain}. ${pick(c.bio)} Based in ${city}${modePhrase}.`,
    };
    seekers.push(seeker);
    targeted[role.id].push(seeker.uid);
  });
}

// ------------------------------------------------------------------ pre-staged swipes
const swipes = [];
let tick = 0;
const swipe = (actorId, targetId, jobId, direction = "right") =>
  swipes.push({ actorId, targetId, jobId, direction, createdAt: T0 + 60_000 * tick++ });

// Hiring team already likes the demo Talent: these two cards show "Hiring Team Interested" for Aarav
// and right-swiping either creates an instant match.
swipe(PRIYA, "seeker-aarav", "job-ltm-sre");
swipe(PRIYA, "seeker-aarav", "job-ltm-cloud-architect");

// Candidates who already applied (right-swiped) to Priya's roles: as the demo Hiring Lead, right-swiping
// them creates an instant match.
for (const jobId of [
  "job-ltm-technical-architect",
  "job-ltm-aws-engineer",
  "job-ltm-devops-engineer",
  "job-ltm-ai-engineer",
  "job-ltm-cloud-support",
  "job-ltm-presales-architect",
  "job-ltm-migration-lead",
]) {
  swipe(targeted[jobId][0], jobId, jobId);
  swipe(targeted[jobId][2], jobId, jobId); // a partial fit applied too
}
// Applicants for the US / UK roles, plus incoming interest from Jordan and Hannah.
for (const jobId of ["job-ltm-client-partner-us", "job-ltm-aws-sales-us", "job-ltm-client-partner-uk", "job-ltm-azure-architect-ams"]) {
  swipe(targeted[jobId][0], jobId, jobId);
}
swipe(JORDAN, targeted["job-ltm-cloud-architect-nj"][1], "job-ltm-cloud-architect-nj");
swipe(HANNAH, targeted["job-ltm-azure-architect-ams"][1], "job-ltm-azure-architect-ams");

// ------------------------------------------------------------------ validation
const fail = (msg) => {
  throw new Error(`seed validation: ${msg}`);
};
if (jobs.length !== 20) fail(`expected 20 jobs, got ${jobs.length}`);
if (seekers.length !== 100) fail(`expected 100 seekers, got ${seekers.length}`);
const uids = new Set();
for (const s of seekers) {
  if (uids.has(s.uid)) fail(`duplicate uid ${s.uid}`);
  uids.add(s.uid);
  if (s.skills.length > LIMITS.skills) fail(`${s.uid} has ${s.skills.length} skills`);
  if (s.skills.filter((k) => k.core).length > LIMITS.core) fail(`${s.uid} has >4 core skills`);
  s.skills.forEach((k, i) => {
    if (k.core !== i < 4) fail(`${s.uid} core skills must be the first 4`);
  });
  if (s.highlights.length !== 2) fail(`${s.uid} needs 2 highlights`);
  for (const h of s.highlights) if (h.answer.length > LIMITS.highlight) fail(`${s.uid} highlight ${h.answer.length} chars: ${h.answer}`);
}
for (const j of jobs) {
  if (j.mustHaveSkills.length > LIMITS.mustHave) fail(`${j.jobId} has >5 must-haves`);
  if (j.pitch.length > LIMITS.pitch) fail(`${j.jobId} pitch is ${j.pitch.length} chars`);
  if (j.highlights.length !== 2) fail(`${j.jobId} needs 2 highlights`);
  for (const h of j.highlights) if (h.answer.length > LIMITS.highlight) fail(`${j.jobId} highlight ${h.answer.length} chars`);
}
for (const rec of recruiters) for (const h of rec.highlights) if (h.answer.length > LIMITS.highlight) fail(`${rec.uid} highlight too long`);

// ------------------------------------------------------------------ write
const recruiterProfiles = recruiters.map((x) => ({
  uid: x.uid,
  name: x.name,
  avatarUrl: "",
  headline: x.headline,
  currentCity: x.currentCity,
  activeRole: "recruiter",
  targetRole: "",
  experienceYears: 0,
  workMode: "Hybrid",
  expectedSalary: "",
  noticePeriod: "",
  skills: [],
  highlights: x.highlights,
  bio: "",
}));

const data = {
  $comment:
    "Generated by scripts/generate-cloud-market-seed.mjs. Do not edit by hand; change the generator and re-run. Fictional people; salary bands are 2026 market estimates.",
  generatedFor: "LTM Cloud & Infra practice demo",
  demo: { seekerId: AARAV.uid, recruiterId: PRIYA },
  recruiters: recruiterProfiles,
  jobs,
  seekers,
  swipes,
};
writeFileSync(OUT, JSON.stringify(data, null, 2) + "\n");
console.log(`wrote ${jobs.length} jobs, ${seekers.length} seekers, ${recruiters.length} recruiters, ${swipes.length} swipes → ${OUT.pathname}`);

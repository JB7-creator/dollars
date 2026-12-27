// ============================================================================
// SKILL STACK, ROLE MODELS, VERIFIED RESOURCES & THE DAILY SPRINT SCHEDULE
// Single source of truth used by both the AI advisors and the /skills + / UI.
// ============================================================================

export type SkillResource = {
  title: string;
  url: string;
  outcome: string;
};

export type SkillTrack = {
  id: "video_editing" | "python" | "ai_training" | "content";
  name: string;
  tagline: string;
  software: string;
  roleModels: { name: string; why: string }[];
  mustKnow: string[];
  whatYouGain: string;
  unfairEdge: string;
  resources: SkillResource[];
  dailyDrills: string[];
};

export const SKILL_TRACKS: SkillTrack[] = [
  {
    id: "video_editing",
    name: "Video Editing",
    tagline: "Retention, pacing & storytelling — not cheap flashy cuts",
    software: "CapCut Desktop (Free — fast, low RAM, built-in captions). Upgrade to DaVinci Resolve later.",
    roleModels: [
      {
        name: "Hayden Hillier-Smith",
        why: "Master of pacing, emotional arc, J-cuts/L-cuts, and making every cut earn its place.",
      },
      {
        name: "Paddy Galloway",
        why: "Proves packaging, the first 30 seconds, and viewer psychology beat fancy effects.",
      },
    ],
    mustKnow: [
      "First 3–5 seconds (Hook Engineering): visual pattern interrupt + clear promise.",
      "Pacing & J-cuts / L-cuts: cut all dead air; let audio lead video so viewers never get bored.",
      "Audio > Visuals: clean voice EQ, consistent loudness, subtle SFX hits/risers.",
      "Dynamic captions + intentional zoom keyframes for short-form Reels/Shorts/TikTok.",
    ],
    whatYouGain:
      "Immediate freelance skill ($15–$50/short or $500–$1,500/mo retainers once you show retention proof) + zero cost to edit your own content.",
    unfairEdge:
      "Pair CapCut with your Python/FFmpeg scripts to auto-cut silences and auto-caption — delivering 5x faster than normal editors.",
    resources: [
      {
        title: "CapCut Desktop Full Tutorial (YouTube)",
        url: "https://www.youtube.com/watch?v=C5O353fpPwM",
        outcome: "Cut dead air, sync audio, add dynamic captions, and export 1080p vertical clips in <45 mins.",
      },
      {
        title: "Hayden Hillier-Smith (YouTube)",
        url: "https://www.youtube.com/@HillierSmith",
        outcome: "Understand retention, pacing, and story so clients pay for views instead of $5/hr cuts.",
      },
      {
        title: "Paddy Galloway (YouTube)",
        url: "https://www.youtube.com/@PaddyGalloway",
        outcome: "Master hooks, packaging, and viewer psychology to pitch creators on growth outcomes.",
      },
    ],
    dailyDrills: [
      "Edit a 30–60s vertical clip with zero dead air, 1 J-cut, clean captions, and a 3-sec hook.",
      "Re-edit a 45s talking-head clip using only audio + pacing (no flashy effects) and check retention feel.",
      "Send 3 before/after 30s sample edits to local/online creators or Vector One prospects.",
    ],
  },
  {
    id: "python",
    name: "Python & Automation",
    tagline: "Build real automation & AI tools — zero tutorial hell",
    software: "VS Code + Python 3.12+ + FFmpeg (100% free)",
    roleModels: [
      {
        name: "Andrej Karpathy",
        why: "Build from scratch in code; understand fundamentals and fast feedback loops.",
      },
      {
        name: "Corey Schafer & ArjanCodes",
        why: "Clean, modular Python engineering (venvs, APIs, OOP) that doesn't break in production.",
      },
    ],
    mustKnow: [
      "Core fluency: functions, OOP, error handling, venv, JSON, APIs (requests/httpx).",
      "Media automation: ffmpeg / moviepy / faster-whisper to auto-cut silence and caption video.",
      "Web automation: playwright / beautifulsoup4 to scrape trends, leads, and research.",
      "AI agent tooling: FastAPI + Groq/Gemini APIs to ship real micro-tools.",
    ],
    whatYouGain:
      "10x leverage over commodity freelancers: you sell automated content pipelines and AI workflows instead of manual labor.",
    unfairEdge:
      "Most editors can't code; most coders can't edit. Combining both puts you in the top 1%.",
    resources: [
      {
        title: "Automate the Boring Stuff with Python (Free Online Book)",
        url: "https://automatetheboringstuff.com/",
        outcome: "Write scripts that automate files, web scraping, and repetitive computer tasks.",
      },
      {
        title: "Corey Schafer (YouTube)",
        url: "https://www.youtube.com/@coreyms",
        outcome: "Lock in rock-solid core Python, Git, virtual environments, and APIs.",
      },
      {
        title: "ArjanCodes (YouTube)",
        url: "https://www.youtube.com/@ArjanCodes",
        outcome: "Write clean, modular Python architecture that scales into paid client tools.",
      },
      {
        title: "Andrej Karpathy (YouTube)",
        url: "https://www.youtube.com/@AndrejKarpathy",
        outcome: "Understand LLMs and AI from first principles — ahead of 95% of API-wrapper devs.",
      },
    ],
    dailyDrills: [
      "Write and run 1 working Python script today (e.g., FFmpeg silence trimmer or auto-renamer) and push to GitHub.",
      "Build a CLI script that takes a topic and generates 5 structured video hooks via Groq/Gemini.",
      "Refactor one messy script into clean functions with error handling and a README.",
    ],
  },
  {
    id: "ai_training",
    name: "AI Training & Side Hustle",
    tagline: "Legitimate Kenya-safe USD/KES cashflow bridge (zero scams, zero VPNs)",
    software: "Browser + clean profile + real Kenya ID (never use VPNs or bought accounts)",
    roleModels: [
      {
        name: "Alexandr Wang (Scale AI / Data-Centric AI)",
        why: "AI models only improve with high-precision human rubrics, edge-case testing, and clear reasoning.",
      },
    ],
    mustKnow: [
      "Kenya reality: Outlier & Prolific mostly restrict Kenya; VPNs cause instant KYC bans and lost payouts.",
      "Viable platforms: Alignerr (CS/coding), CrowdGen (Appen), OneForma, TELUS Digital AI, CloudFactory.",
      "Read rubrics like a lawyer: 90% fail assessments by rushing; clear, logical justifications get you kept on high-pay queues.",
      "Treat micro-tasks strictly as a 90-day cashflow bridge — never let $2/hr surveys eat your Python/Editing blocks.",
    ],
    whatYouGain:
      "Immediate, location-independent side-hustle cashflow to pay bills so you never crawl back to a disrespectful employer.",
    unfairEdge:
      "Your CS + Python background qualifies you for higher-paying coding/logic evaluation tiers when available.",
    resources: [
      {
        title: "Alignerr Portal (Labelbox)",
        url: "https://app.alignerr.com/",
        outcome: "Apply for remote CS/writing/AI evaluation roles with real technical assessments.",
      },
      {
        title: "CrowdGen by Appen",
        url: "https://crowdgen.com/",
        outcome: "Access global search evaluation, localization, and AI data projects.",
      },
      {
        title: "OneForma by Centific",
        url: "https://my.oneforma.com/",
        outcome: "Qualify for transcription, rating, and multilingual/English AI tasks.",
      },
      {
        title: "TELUS Digital AI",
        url: "https://app.telusinternational.ai/",
        outcome: "Apply for search relevance and AI rating contributor projects.",
      },
    ],
    dailyDrills: [
      "Complete 1 platform profile/assessment carefully (read every rubric line twice before submitting).",
      "Log 30–60 mins of paid tasks OR send 5 direct Vector One outreach pitches with a clear KES/USD offer.",
    ],
  },
  {
    id: "content",
    name: "Content Creation",
    tagline: "Document your 10.5h/day sprint build in public so opportunities come to you",
    software: "Phone camera / screen recorder + CapCut Desktop",
    roleModels: [
      {
        name: "Dan Koe & Justin Welsh",
        why: "Turn daily learning into clear writing, repeatable content systems, and a one-person business.",
      },
      {
        name: "Paddy Galloway",
        why: "Packaging, hooks, and curiosity gaps that make strangers click and watch.",
      },
    ],
    mustKnow: [
      "Document, don't pretend: '20yo CS builder in Kenya learning Python + Video Editing to build freedom.'",
      "3-Part Formula: Hook (Relatable Problem/Bold Claim) -> Proof (What you built/edited today) -> 1 Takeaway.",
      "Repurpose: 1 weekly core lesson -> 3–5 short vertical clips + X/LinkedIn posts.",
    ],
    whatYouGain:
      "Inbound clients, collaborators, and proof-of-work authority — you escape begging employers forever.",
    unfairEdge:
      "You edit your own videos AND automate your own clipping/ideas with Python.",
    resources: [
      {
        title: "Paddy Galloway (YouTube)",
        url: "https://www.youtube.com/@PaddyGalloway",
        outcome: "Structure hooks, titles, and storytelling so your posts actually get watched.",
      },
      {
        title: "Hayden Hillier-Smith (YouTube)",
        url: "https://www.youtube.com/@HillierSmith",
        outcome: "Make your own talking-head and build-in-public videos engaging from second 0:01.",
      },
    ],
    dailyDrills: [
      "Write 3 hooks about what you built or learned today, pick the sharpest 1, and publish a 30–60s clip or post.",
      "Analyze 1 viral short in your niche: write down why the first 3 seconds worked.",
    ],
  },
];

export type ScheduleSlot = {
  key: string;
  start: string;
  end: string;
  hours: number;
  track: "python" | "ai_training" | "video_editing" | "content" | "review";
  title: string;
  goal: string;
};

/**
 * The daily time-block plan. HONEST TOTAL: these blocks sum to 10.5 hours
 * (2.5 + 3.5 + 2.5 + 1.5 + 0.5) — never label it "10h". Use DAILY_SPRINT_HOURS
 * below, or the literal "10.5-hour sprint".
 * The legacy export name DAILY_10H_SCHEDULE is kept for compatibility;
 * slot keys / times / tracks are a contract consumed by the schedule_blocks
 * table (slot_key, start_time, end_time, track, title) — do not rename them.
 */
export const DAILY_10H_SCHEDULE: ScheduleSlot[] = [
  {
    key: "block_python",
    start: "07:00",
    end: "09:30",
    hours: 2.5,
    track: "python",
    title: "Python & Automation Build",
    goal: "Write & run real code (FFmpeg/automation/APIs). Push proof to GitHub.",
  },
  {
    key: "block_cashflow",
    start: "10:00",
    end: "13:30",
    hours: 3.5,
    track: "ai_training",
    title: "Cashflow Bridge (AI Training + Outreach)",
    goal: "Apply/complete Alignerr, CrowdGen, OneForma, TELUS tasks + 5 Vector One pitches.",
  },
  {
    key: "block_editing",
    start: "14:30",
    end: "17:00",
    hours: 2.5,
    track: "video_editing",
    title: "CapCut Desktop & Retention Craft",
    goal: "Study 1 pacing breakdown + export 1 tight 30–60s edit with clean audio.",
  },
  {
    key: "block_content",
    start: "17:30",
    end: "19:00",
    hours: 1.5,
    track: "content",
    title: "Content Creation (Build in Public)",
    goal: "Turn today's work into 1 published clip or post (Hook -> Proof -> Takeaway).",
  },
  {
    key: "block_review",
    start: "20:00",
    end: "20:30",
    hours: 0.5,
    track: "review",
    title: "BOSS Evening Audit",
    goal: "Log shipped proof, diagnose any friction with logic, lock tomorrow's #1 rep.",
  },
];

/** Computed (not hardcoded) total hours of the daily sprint: 10.5. */
export const DAILY_SPRINT_HOURS = DAILY_10H_SCHEDULE.reduce((sum, s) => sum + s.hours, 0);

export function skillsPromptDigest(): string {
  return SKILL_TRACKS.map(
    (t) =>
      `- ${t.name} (${t.software}): Role models: ${t.roleModels.map((r) => r.name).join(", ")}. ` +
      `Gain: ${t.whatYouGain} Resources: ${t.resources.map((r) => `${r.title} (${r.url})`).join("; ")}`,
  ).join("\n");
}

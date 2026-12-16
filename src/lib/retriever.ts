/**
 * A tiny BM25 retriever over the portfolio content, run entirely in the browser.
 * Powers the "Ask my portfolio" chat: no API, no model, just ranked retrieval with sources.
 */
import { profile } from "../data/profile";

export interface Doc {
  id: string;
  title: string;
  section: string; // anchor to scroll to
  answer: string;
  text: string; // text that gets indexed
}

const STOP = new Set(
  "a an and are as at be by can do does for from has have he his how i in is it its me my of on or so tell that the their this to was what when where which who why will with you your about any did".split(
    " ",
  ),
);

const SYNONYMS: Record<string, string[]> = {
  contact: ["email", "mail", "reach", "hire", "phone", "call", "message"],
  hire: ["contact", "available", "availability", "job", "role", "open"],
  job: ["experience", "work", "role", "intern", "internship"],
  experience: ["work", "intern", "internship", "job", "role"],
  rag: ["retrieval", "augmented", "generation", "search"],
  llm: ["gpt", "transformer", "language", "model"],
  gpt: ["llm", "transformer"],
  agent: ["mcp", "agents", "tool"],
  mcp: ["agent", "protocol", "context"],
  vision: ["cv", "yolo", "opencv", "camera", "detection"],
  robot: ["robotics", "auv", "ros", "rover"],
  study: ["education", "college", "university", "degree", "srm"],
  education: ["study", "college", "degree", "btech"],
  skill: ["stack", "tech", "tools", "language", "framework"],
  award: ["achievement", "prize", "certification", "won"],
  resume: ["cv", "download"],
  intel: ["internship", "openvino", "edge"],
};

const stem = (w: string) => w.replace(/(ing|ed|es|s)$/, "") || w;

export function tokenize(s: string): string[] {
  return s
    .toLowerCase()
    .replace(/[^a-z0-9+#.\s-]/g, " ")
    .split(/[\s.-]+/)
    .filter((w) => w && !STOP.has(w))
    .map(stem);
}

function expand(tokens: string[]): string[] {
  const out = [...tokens];
  for (const t of tokens) for (const [k, vs] of Object.entries(SYNONYMS)) if (stem(k) === t) out.push(...vs.map(stem));
  return out;
}

export function buildDocs(): Doc[] {
  const docs: Doc[] = [
    {
      id: "intro",
      title: "Who is Praveen?",
      section: "about",
      answer: `${profile.name} is an ${profile.title} based in Chennai, India. ${profile.intro} He came to AI from robotics, where he led the software and research teams at SRMAUV.`,
      text: `who is praveen introduction summary bio ai engineer background robotics ${profile.about.paragraphs.join(" ")}`,
    },
    {
      id: "contact",
      title: "Contact",
      section: "contact",
      answer: `The best way to reach Praveen is email: ${profile.contact.email}${
        profile.contact.phone ? ` or phone: ${profile.contact.phone}` : ""
      }. He's also on LinkedIn and GitHub. ${profile.availability}.`,
      text: "contact email mail reach phone call message linkedin hire talk connect",
    },
    {
      id: "availability",
      title: "Availability",
      section: "contact",
      answer: `Yes! ${profile.availability}. He's especially interested in roles around LLM systems, RAG, AI agents/MCP and edge AI. Drop a message in the contact form.`,
      text: "available availability open hire hiring job role internship full time freelance looking opportunity work with",
    },
    {
      id: "resume",
      title: "Resume",
      section: "top",
      answer: "You can download Praveen's resume from the Resume button in the top navigation bar.",
      text: "resume cv download pdf",
    },
    {
      id: "skills",
      title: "Skills",
      section: "skills",
      answer: `His main toolkit: ${Object.entries(profile.skills)
        .map(([k, v]) => `${k}: ${v.slice(0, 5).join(", ")}`)
        .join(". ")}.`,
      text: `skills stack tech tools languages frameworks ${Object.entries(profile.skills)
        .map(([k, v]) => `${k} ${v.join(" ")}`)
        .join(" ")}`,
    },
    {
      id: "awards",
      title: "Awards & certifications",
      section: "experience",
      answer: profile.achievements.map((a) => `${a.title} (${a.org}, ${a.year})`).join("; ") + ".",
      text: `awards achievements prizes certifications hackathon won ${profile.achievements
        .map((a) => `${a.title} ${a.org}`)
        .join(" ")}`,
    },
    {
      id: "projects-overview",
      title: "Projects overview",
      section: "projects",
      answer: `Highlights: ${profile.projects
        .filter((p) => p.featured)
        .map((p) => `${p.title} (${p.tagline.toLowerCase()})`)
        .join(", ")}. There are ${profile.projects.length} projects in total, filterable by LLMs, RAG, Agents, Vision and Robotics.`,
      text: "projects work built portfolio best favorite featured showcase what has he built",
    },
  ];

  for (const p of profile.projects) {
    docs.push({
      id: `p-${p.id}`,
      title: p.title,
      section: "projects",
      answer: `${p.title}: ${p.description} Key results: ${p.highlights.slice(0, 2).join("; ")}.`,
      text: `${p.title} ${p.title} ${p.tagline} ${p.description} ${p.highlights.join(" ")} ${p.tech.join(" ")} ${p.categories.join(" ")} project`,
    });
  }
  for (const e of profile.experience) {
    docs.push({
      id: `e-${e.org}-${e.role}`,
      title: `${e.role} @ ${e.org}`,
      section: "experience",
      answer: `${e.role} at ${e.org} (${e.period}): ${e.points.join(" ")}`,
      text: `${e.role} ${e.org} ${e.org} ${e.org} ${e.period} ${e.points.join(" ")} ${e.tags.join(" ")} ${
        e.kind === "education" ? "education study college university degree" : "experience work job"
      }`,
    });
  }
  return docs;
}

export interface Hit {
  doc: Doc;
  score: number;
}

export function createRetriever(docs: Doc[]) {
  const k1 = 1.4;
  const b = 0.75;
  const toks = docs.map((d) => tokenize(`${d.title} ${d.text}`));
  const avgdl = toks.reduce((a, t) => a + t.length, 0) / toks.length;
  const df = new Map<string, number>();
  toks.forEach((t) => new Set(t).forEach((w) => df.set(w, (df.get(w) ?? 0) + 1)));
  const N = docs.length;
  const idf = (w: string) => Math.log(1 + (N - (df.get(w) ?? 0) + 0.5) / ((df.get(w) ?? 0) + 0.5));

  return (query: string, k = 3): Hit[] => {
    const q = expand(tokenize(query));
    if (!q.length) return [];
    return toks
      .map((t, i) => {
        const tf = new Map<string, number>();
        t.forEach((w) => tf.set(w, (tf.get(w) ?? 0) + 1));
        let score = 0;
        for (const w of q) {
          const f = tf.get(w);
          if (!f) continue;
          score += idf(w) * ((f * (k1 + 1)) / (f + k1 * (1 - b + (b * t.length) / avgdl)));
        }
        return { doc: docs[i], score };
      })
      .filter((h) => h.score > 0)
      .sort((a, b2) => b2.score - a.score)
      .slice(0, k);
  };
}

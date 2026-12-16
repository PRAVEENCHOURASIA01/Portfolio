import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { FiArrowUp, FiCpu, FiX } from "react-icons/fi";
import { buildDocs, createRetriever, type Hit } from "../lib/retriever";
import { profile } from "../data/profile";

interface Msg {
  role: "user" | "bot";
  text: string;
  hits?: Hit[];
  streamed?: boolean;
}

const SUGGESTIONS = ["What has he built with RAG?", "Tell me about Intel", "Is he open to work?", "Top skills?", "How do I contact him?"];

const GREETING: Msg = {
  role: "bot",
  text: `Hi! I'm a tiny retrieval engine (BM25, running in your browser) indexed on ${profile.firstName}'s portfolio. Ask me about his projects, experience, skills or how to reach him.`,
  streamed: true,
};

function Streamed({ text, onDone }: { text: string; onDone: () => void }) {
  const [n, setN] = useState(0);
  const words = useMemo(() => text.split(/(\s+)/), [text]);
  useEffect(() => {
    if (n >= words.length) {
      onDone();
      return;
    }
    const t = setTimeout(() => setN((v) => v + 2), 18);
    return () => clearTimeout(t);
  }, [n, words.length, onDone]);
  return <>{words.slice(0, n).join("")}</>;
}

export default function ChatWidget() {
  const [open, setOpen] = useState(false);
  const [msgs, setMsgs] = useState<Msg[]>([GREETING]);
  const [q, setQ] = useState("");
  const [thinking, setThinking] = useState(false);
  const list = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const docs = useMemo(() => buildDocs(), []);
  const retrieve = useMemo(() => createRetriever(docs), [docs]);

  useEffect(() => {
    list.current?.scrollTo({ top: list.current.scrollHeight, behavior: "smooth" });
  }, [msgs, thinking]);

  useEffect(() => {
    if (open) setTimeout(() => inputRef.current?.focus({ preventScroll: true }), 300);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((v) => !v);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const ask = (text: string) => {
    const query = text.trim();
    if (!query || thinking) return;
    setMsgs((m) => [...m, { role: "user", text: query }]);
    setQ("");
    setThinking(true);
    setTimeout(() => {
      const hits = retrieve(query);
      const isGreeting = /^(hi|hey|hello|yo|hola|namaste)\b/i.test(query);
      const answer = isGreeting
        ? `Hey there! 👋 Try asking about ${profile.firstName}'s RAG work, his Intel internship, or how to get in touch.`
        : hits.length
          ? hits[0].doc.answer
          : `I couldn't find that in the portfolio. Try asking about projects, skills or experience, or email ${profile.contact.email}.`;
      setMsgs((m) => [...m, { role: "bot", text: answer, hits: isGreeting ? [] : hits }]);
      setThinking(false);
    }, 450);
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    ask(q);
  };

  const markDone = (i: number) =>
    setMsgs((m) => (m[i]?.streamed ? m : m.map((x, j) => (j === i ? { ...x, streamed: true } : x))));

  return (
    <>
      <motion.button
        onClick={() => setOpen((v) => !v)}
        initial={{ scale: 0, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ delay: 2, type: "spring" }}
        className="fixed right-4 bottom-4 z-[65] flex h-14 w-14 items-center justify-center gap-2 rounded-full bg-gradient-to-r from-accent to-accent-2 font-medium text-white shadow-2xl shadow-accent/30 sm:h-auto sm:w-auto sm:py-3 sm:pr-5 sm:pl-4 md:right-6 md:bottom-6"
        aria-label={open ? "Close portfolio assistant" : "Open portfolio assistant"}
        aria-expanded={open}
      >
        <span className="relative text-xl sm:text-base">
          {open ? <FiX /> : <FiCpu />}
          {!open && <span className="absolute -top-1 -right-1 h-2 w-2 animate-ping rounded-full bg-white" />}
        </span>
        <span className="hidden text-sm sm:inline">{open ? "Close" : "Ask my portfolio"}</span>
        <kbd className="hidden rounded bg-white/20 px-1.5 py-0.5 font-mono text-[10px] lg:inline">⌘K</kbd>
      </motion.button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 30, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 30, scale: 0.96 }}
            transition={{ type: "spring", stiffness: 320, damping: 30 }}
            className="fixed inset-x-3 bottom-20 z-[65] flex max-h-[70svh] flex-col overflow-hidden rounded-3xl border border-line bg-bg/95 shadow-2xl backdrop-blur-xl md:inset-x-auto md:right-6 md:bottom-24 md:w-[400px]"
            role="dialog"
            aria-label="Portfolio assistant"
          >
            <div className="flex items-center gap-3 border-b border-line px-5 py-4">
              <span className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-accent to-accent-2 text-white">
                <FiCpu />
              </span>
              <div>
                <p className="font-display text-sm font-semibold">Portfolio RAG</p>
                <p className="font-mono text-[10px] text-faint">BM25 · {docs.length} docs · runs locally</p>
              </div>
            </div>

            <div ref={list} className="flex-1 space-y-4 overflow-y-auto px-4 py-4" aria-live="polite">
              {msgs.map((m, i) => (
                <div key={i} className={m.role === "user" ? "flex justify-end" : ""}>
                  <div
                    className={`max-w-[88%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${
                      m.role === "user" ? "bg-fg text-bg" : "bg-fg/[0.06] text-fg"
                    }`}
                  >
                    {m.role === "bot" && !m.streamed ? <Streamed text={m.text} onDone={() => markDone(i)} /> : m.text}
                  </div>
                  {m.role === "bot" && m.hits && m.hits.length > 0 && m.streamed && (
                    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="mt-2 space-y-1.5 pl-1">
                      <p className="font-mono text-[10px] tracking-widest text-faint uppercase">Retrieved sources</p>
                      {m.hits.map((h, j) => (
                        <a
                          key={h.doc.id}
                          href={`#${h.doc.section}`}
                          onClick={() => window.innerWidth < 768 && setOpen(false)}
                          className="flex items-center gap-2 font-mono text-[11px] text-muted hover:text-fg"
                        >
                          <span className="text-accent">[{j + 1}]</span>
                          <span className="truncate">{h.doc.title}</span>
                          <span className="ml-auto h-1 w-14 shrink-0 overflow-hidden rounded-full bg-line">
                            <span
                              className="block h-full bg-accent"
                              style={{ width: `${Math.min(100, (h.score / m.hits![0].score) * 100)}%` }}
                            />
                          </span>
                          <span className="w-8 text-right tabular-nums">{h.score.toFixed(1)}</span>
                        </a>
                      ))}
                    </motion.div>
                  )}
                </div>
              ))}
              {thinking && (
                <div className="flex gap-1 px-2 py-2">
                  {[0, 1, 2].map((d) => (
                    <motion.span
                      key={d}
                      className="h-1.5 w-1.5 rounded-full bg-accent"
                      animate={{ opacity: [0.2, 1, 0.2] }}
                      transition={{ repeat: Infinity, duration: 1, delay: d * 0.15 }}
                    />
                  ))}
                </div>
              )}
            </div>

            <div className="flex gap-1.5 overflow-x-auto px-4 pb-2 [scrollbar-width:none]">
              {SUGGESTIONS.map((s) => (
                <button
                  key={s}
                  onClick={() => ask(s)}
                  className="shrink-0 rounded-full border border-line px-3 py-1.5 text-xs whitespace-nowrap text-muted transition-colors hover:border-accent/50 hover:text-fg"
                >
                  {s}
                </button>
              ))}
            </div>
            <form onSubmit={submit} className="flex items-center gap-2 border-t border-line p-3">
              <input
                ref={inputRef}
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Ask about projects, skills, experience…"
                className="flex-1 bg-transparent px-2 py-2 text-base outline-none placeholder:text-faint md:text-sm"
                aria-label="Your question"
              />
              <button
                type="submit"
                disabled={!q.trim() || thinking}
                className="grid h-9 w-9 place-items-center rounded-full bg-fg text-bg transition-opacity disabled:opacity-30"
                aria-label="Send"
              >
                <FiArrowUp />
              </button>
            </form>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

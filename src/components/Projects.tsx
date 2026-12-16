import { AnimatePresence, motion, useMotionTemplate, useMotionValue, useSpring } from "framer-motion";
import { useEffect, useMemo, useState } from "react";
import { FiArrowUpRight, FiGithub, FiX, FiExternalLink, FiMaximize2 } from "react-icons/fi";
import { profile, type Project, type ProjectCategory } from "../data/profile";
import { SectionHeading } from "./ui";

const FILTERS: ("All" | ProjectCategory)[] = ["All", "LLMs", "RAG", "Agents & MCP", "Vision", "Robotics", "Tools"];

/** Deterministic generative artwork per project: a small graph in the project's colours. */
function ProjectArt({ project, className = "" }: { project: Project; className?: string }) {
  const [c1, c2] = project.palette;
  const { nodes, edges } = useMemo(() => {
    let s = [...project.id].reduce((a, ch) => a * 31 + ch.charCodeAt(0), 7) % 2147483647;
    const r = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
    const nodes = Array.from({ length: 18 }, () => [20 + r() * 360, 20 + r() * 180, 1.5 + r() * 3] as const);
    const edges: [number, number][] = [];
    nodes.forEach((a, i) => {
      const near = nodes
        .map((b, j) => [j, (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2] as const)
        .filter(([j]) => j !== i)
        .sort((x, y) => x[1] - y[1])
        .slice(0, 2);
      near.forEach(([j]) => i < j && edges.push([i, j]));
    });
    return { nodes, edges };
  }, [project.id]);
  const gid = `g-${project.id}`;

  if (project.image) {
    return (
      <div className={`relative overflow-hidden ${className}`}>
        <img
          src={project.image}
          alt=""
          loading="lazy"
          className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-bg/90 via-bg/20 to-transparent" />
      </div>
    );
  }
  return (
    <div className={`relative overflow-hidden ${className}`} style={{ background: `linear-gradient(135deg, ${c1}22, ${c2}22)` }}>
      <svg viewBox="0 0 400 220" preserveAspectRatio="xMidYMid slice" className="h-full w-full" aria-hidden>
        <defs>
          <linearGradient id={gid} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor={c1} />
            <stop offset="1" stopColor={c2} />
          </linearGradient>
          <radialGradient id={`${gid}-r`} cx="0.7" cy="0.3" r="0.8">
            <stop offset="0" stopColor={c1} stopOpacity="0.35" />
            <stop offset="1" stopColor={c2} stopOpacity="0" />
          </radialGradient>
        </defs>
        <rect width="400" height="220" fill={`url(#${gid}-r)`} />
        {edges.map(([a, b], i) => (
          <line
            key={i}
            x1={nodes[a][0]}
            y1={nodes[a][1]}
            x2={nodes[b][0]}
            y2={nodes[b][1]}
            stroke={`url(#${gid})`}
            strokeOpacity="0.5"
            strokeWidth="1"
            className="transition-all duration-700 group-hover:stroke-opacity-90"
          />
        ))}
        {nodes.map(([x, y, rr], i) => (
          <circle key={i} cx={x} cy={y} r={rr} fill={`url(#${gid})`}>
            <animate attributeName="opacity" values="0.5;1;0.5" dur={`${2 + (i % 5)}s`} repeatCount="indefinite" />
          </circle>
        ))}
      </svg>
      <span className="absolute right-4 bottom-3 font-display text-6xl font-bold tracking-tighter opacity-15 md:text-7xl" style={{ color: c1 }}>
        {project.title.slice(0, 2)}
      </span>
    </div>
  );
}

function ProjectCard({ project, onOpen, big }: { project: Project; onOpen: () => void; big?: boolean }) {
  const mx = useMotionValue(50);
  const my = useMotionValue(50);
  const rx = useSpring(0, { stiffness: 200, damping: 20 });
  const ry = useSpring(0, { stiffness: 200, damping: 20 });
  const spotlight = useMotionTemplate`radial-gradient(420px circle at ${mx}% ${my}%, color-mix(in srgb, ${project.palette[0]} 18%, transparent), transparent 70%)`;

  return (
    <motion.article
      layout
      initial={{ opacity: 0, y: 30, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, scale: 0.95 }}
      transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
      style={{ perspective: 1200 }}
      className={big ? "md:col-span-2" : ""}
    >
      <motion.div
        style={{ rotateX: rx, rotateY: ry, transformStyle: "preserve-3d" }}
        onPointerMove={(e) => {
          if (e.pointerType !== "mouse") return;
          const r = e.currentTarget.getBoundingClientRect();
          const px = (e.clientX - r.left) / r.width;
          const py = (e.clientY - r.top) / r.height;
          mx.set(px * 100);
          my.set(py * 100);
          rx.set((0.5 - py) * 6);
          ry.set((px - 0.5) * 6);
        }}
        onPointerLeave={() => {
          rx.set(0);
          ry.set(0);
        }}
        className={`group glass relative flex h-full flex-col overflow-hidden rounded-3xl transition-shadow duration-500 hover:shadow-2xl hover:shadow-black/10 ${
          project.featured ? "border-anim" : ""
        } ${big ? "md:flex-row" : ""}`}
      >
        <motion.div className="pointer-events-none absolute inset-0 z-10 opacity-0 transition-opacity duration-300 group-hover:opacity-100" style={{ background: spotlight }} />
        <button
          onClick={onOpen}
          className={`relative block shrink-0 text-left ${big ? "md:w-1/2" : ""}`}
          aria-label={`Open details for ${project.title}`}
        >
          <ProjectArt project={project} className={big ? "h-52 md:h-full md:min-h-80" : "h-44"} />
          {project.metric && (
            <div className="glass absolute top-4 left-4 rounded-xl px-3 py-1.5">
              <span className="font-display text-sm font-bold">{project.metric.value}</span>{" "}
              <span className="font-mono text-[10px] tracking-wide text-muted uppercase">{project.metric.label}</span>
            </div>
          )}
          {project.featured && (
            <span className="absolute top-4 right-4 rounded-full bg-fg px-2.5 py-1 font-mono text-[10px] tracking-widest text-bg uppercase">
              Featured
            </span>
          )}
        </button>
        <div className={`relative z-20 flex flex-1 flex-col p-6 ${big ? "md:p-8" : ""}`}>
          <div className="mb-2 flex flex-wrap gap-1.5 font-mono text-[10px] tracking-widest text-faint uppercase">
            {project.categories.map((c) => (
              <span key={c}>#{c.replace(/\s&\s/g, "+").replace(/\s/g, "")}</span>
            ))}
          </div>
          <h3 className={`font-display font-semibold tracking-tight ${big ? "text-3xl" : "text-2xl"}`}>{project.title}</h3>
          <p className="mt-1 text-sm font-medium" style={{ color: project.palette[0] }}>
            {project.tagline}
          </p>
          <p className={`mt-3 text-sm leading-relaxed text-muted ${big ? "" : "line-clamp-3"}`}>{project.description}</p>
          <ul className="mt-5 flex flex-wrap gap-1.5">
            {project.tech.slice(0, big ? 8 : 5).map((t) => (
              <li key={t} className="rounded-md border border-line px-2 py-0.5 font-mono text-[11px] text-muted">
                {t}
              </li>
            ))}
          </ul>
          <div className="mt-auto flex items-center gap-2 pt-6">
            <button
              onClick={onOpen}
              className="flex items-center gap-1.5 rounded-xl bg-fg/[0.06] px-3.5 py-2 text-sm font-medium transition-colors hover:bg-fg/10"
            >
              <FiMaximize2 className="text-xs" /> Details
            </button>
            {project.github && (
              <a
                href={project.github}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-sm text-muted transition-colors hover:text-fg"
              >
                <FiGithub /> Code
              </a>
            )}
            {project.demo && (
              <a
                href={project.demo}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-sm text-muted transition-colors hover:text-fg"
              >
                <FiExternalLink /> Live
              </a>
            )}
          </div>
        </div>
      </motion.div>
    </motion.article>
  );
}

function ProjectModal({ project, onClose }: { project: Project; onClose: () => void }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [onClose]);

  return (
    <motion.div
      className="fixed inset-0 z-[80] flex items-end justify-center bg-black/50 backdrop-blur-sm md:items-center md:p-6"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={onClose}
    >
      <motion.div
        role="dialog"
        aria-modal="true"
        aria-labelledby="project-title"
        initial={{ y: 60, opacity: 0, scale: 0.98 }}
        animate={{ y: 0, opacity: 1, scale: 1 }}
        exit={{ y: 60, opacity: 0, scale: 0.98 }}
        transition={{ type: "spring", stiffness: 300, damping: 30 }}
        onClick={(e) => e.stopPropagation()}
        className="relative max-h-[92svh] w-full max-w-2xl overflow-y-auto rounded-t-3xl border border-line bg-bg md:rounded-3xl"
      >
        <ProjectArt project={project} className="h-48 md:h-56" />
        <button
          onClick={onClose}
          className="glass absolute top-4 right-4 z-10 grid h-10 w-10 place-items-center rounded-full"
          aria-label="Close"
          autoFocus
        >
          <FiX />
        </button>
        <div className="p-6 md:p-8">
          <p className="font-mono text-xs tracking-widest uppercase" style={{ color: project.palette[0] }}>
            {project.categories.join(" · ")}
          </p>
          <h3 id="project-title" className="mt-2 font-display text-3xl font-semibold tracking-tight md:text-4xl">
            {project.title}
          </h3>
          <p className="mt-1 text-muted">{project.tagline}</p>
          <p className="mt-5 leading-relaxed text-muted">{project.description}</p>
          <h4 className="mt-7 mb-3 font-mono text-xs tracking-widest text-faint uppercase">Highlights</h4>
          <ul className="space-y-2.5">
            {project.highlights.map((h) => (
              <li key={h} className="flex gap-3 text-sm leading-relaxed">
                <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full" style={{ background: project.palette[0] }} />
                {h}
              </li>
            ))}
          </ul>
          <ul className="mt-7 flex flex-wrap gap-1.5">
            {project.tech.map((t) => (
              <li key={t} className="rounded-md border border-line px-2 py-0.5 font-mono text-xs text-muted">
                {t}
              </li>
            ))}
          </ul>
          <div className="mt-8 flex flex-wrap gap-3">
            {project.github && (
              <a
                href={project.github}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2 rounded-xl bg-fg px-5 py-3 text-sm font-medium text-bg"
              >
                <FiGithub /> View source
              </a>
            )}
            {project.demo && (
              <a
                href={project.demo}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2 rounded-xl border border-line px-5 py-3 text-sm font-medium"
              >
                Live demo <FiArrowUpRight />
              </a>
            )}
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}

export default function Projects() {
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>("All");
  const [open, setOpen] = useState<Project | null>(null);
  const [showAll, setShowAll] = useState(false);

  const list = profile.projects.filter((p) => filter === "All" || p.categories.includes(filter));
  const limit = 7;
  const visible = filter === "All" && !showAll ? list.slice(0, limit) : list;

  return (
    <section id="projects" className="relative py-24 md:py-36">
      <div className="mx-auto max-w-6xl px-5 md:px-8">
        <SectionHeading
          index="03"
          kicker="Selected work"
          title={
            <>
              Things I've <span className="text-gradient">built</span>.
            </>
          }
          subtitle="LLMs trained from scratch, production RAG, MCP servers for agents, and real-time vision. Open any card for the details and numbers."
        />

        <div className="-mx-5 mb-10 overflow-x-auto px-5 [scrollbar-width:none] md:mx-0 md:px-0" role="tablist" aria-label="Filter projects">
          <div className="flex w-max gap-2">
            {FILTERS.map((f) => {
              const count = f === "All" ? profile.projects.length : profile.projects.filter((p) => p.categories.includes(f)).length;
              const on = filter === f;
              return (
                <button
                  key={f}
                  role="tab"
                  aria-selected={on}
                  onClick={() => setFilter(f)}
                  className={`relative rounded-full px-4 py-2 text-sm whitespace-nowrap transition-colors ${
                    on ? "text-bg" : "border border-line text-muted hover:text-fg"
                  }`}
                >
                  {on && (
                    <motion.span
                      layoutId="filter-pill"
                      className="absolute inset-0 -z-10 rounded-full bg-fg"
                      transition={{ type: "spring", stiffness: 400, damping: 32 }}
                    />
                  )}
                  {f} <span className="ml-1 font-mono text-[11px] opacity-60">{count}</span>
                </button>
              );
            })}
          </div>
        </div>

        <motion.div layout className="grid gap-5 md:grid-cols-2 lg:gap-6">
          <AnimatePresence mode="popLayout">
            {visible.map((p, i) => (
              <ProjectCard key={p.id} project={p} big={filter === "All" && i === 0} onOpen={() => setOpen(p)} />
            ))}
          </AnimatePresence>
        </motion.div>

        {filter === "All" && list.length > limit && (
          <div className="mt-10 flex justify-center">
            <button
              onClick={() => setShowAll((v) => !v)}
              className="glass rounded-2xl px-6 py-3 text-sm font-medium transition-colors hover:border-accent/50"
            >
              {showAll ? "Show fewer" : `Show all ${list.length} projects`}
            </button>
          </div>
        )}
      </div>

      <AnimatePresence>{open && <ProjectModal project={open} onClose={() => setOpen(null)} />}</AnimatePresence>
    </section>
  );
}

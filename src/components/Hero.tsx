import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { FiArrowDown, FiArrowUpRight, FiGithub, FiLinkedin, FiMail } from "react-icons/fi";
import { profile } from "../data/profile";
import { hasWebGL, useIsMobile, usePrefersReducedMotion, type Theme } from "../lib/hooks";
import { Magnetic, Typewriter } from "./ui";

const NeuralScene = lazy(() => import("./three/NeuralScene"));

function StaticFallback() {
  // Shown when WebGL is unavailable: a lightweight SVG "network".
  const nodes = Array.from({ length: 28 }, (_, i) => {
    const a = (i / 28) * Math.PI * 2;
    const r = 120 + ((i * 37) % 50);
    return [200 + Math.cos(a) * r, 200 + Math.sin(a) * r] as const;
  });
  return (
    <svg viewBox="0 0 400 400" className="absolute top-1/2 right-[6%] h-[70vmin] w-[70vmin] -translate-y-1/2 opacity-70" aria-hidden>
      <defs>
        <linearGradient id="fg" x1="0" x2="1">
          <stop offset="0" stopColor="var(--accent)" />
          <stop offset="1" stopColor="var(--accent-2)" />
        </linearGradient>
      </defs>
      {nodes.map(([x, y], i) => {
        const [x2, y2] = nodes[(i + 5) % nodes.length];
        return <line key={`l${i}`} x1={x} y1={y} x2={x2} y2={y2} stroke="url(#fg)" strokeOpacity="0.25" />;
      })}
      {nodes.map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r={3} fill="url(#fg)" />
      ))}
    </svg>
  );
}

export default function Hero({ theme, ready }: { theme: Theme; ready: boolean }) {
  const ref = useRef<HTMLElement>(null);
  const mobile = useIsMobile();
  const reduced = usePrefersReducedMotion();
  const [webgl] = useState(hasWebGL);
  const [inView, setInView] = useState(true);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const obs = new IntersectionObserver(([e]) => setInView(e.isIntersecting), { threshold: 0 });
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  const item = {
    hidden: { opacity: 0, y: 30 },
    show: (i: number) => ({
      opacity: 1,
      y: 0,
      transition: { delay: 0.15 + i * 0.1, duration: 0.8, ease: [0.22, 1, 0.36, 1] as const },
    }),
  };

  return (
    <section
      id="top"
      ref={ref}
      className="relative flex min-h-[100svh] items-end overflow-hidden pb-16 md:items-center md:pb-0"
      aria-label="Introduction"
    >
      {/* glow + grid backdrop */}
      <div className="pointer-events-none absolute inset-0 -z-10">
        <div className="bg-grid absolute inset-0 opacity-60" />
        <div className="absolute top-[18%] left-1/2 h-[60vmin] w-[60vmin] -translate-x-1/2 rounded-full bg-accent/20 blur-[100px] lg:top-1/2 lg:left-[70%] lg:-translate-y-1/2" />
        <div className="absolute top-[30%] left-[30%] h-[40vmin] w-[40vmin] rounded-full bg-accent-2/15 blur-[110px] lg:left-[62%]" />
      </div>

      {/* 3D scene */}
      <div className="absolute inset-0 -z-10">
        {webgl ? (
          <Suspense fallback={null}>
            {ready && (
              <motion.div
                className="h-full w-full"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 1.4 }}
              >
                <NeuralScene
                  theme={theme}
                  mobile={mobile}
                  reducedMotion={reduced}
                  active={inView}
                  eventSource={ref}
                />
              </motion.div>
            )}
          </Suspense>
        ) : (
          <StaticFallback />
        )}
      </div>
      {/* bottom fade so the text stays readable on phones */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 -z-10 h-2/3 bg-gradient-to-t from-bg via-bg/70 to-transparent md:hidden" />

      <div className="mx-auto w-full max-w-6xl px-5 md:px-8">
        <motion.div initial="hidden" animate={ready ? "show" : "hidden"} className="max-w-[46rem]">
          <motion.div
            variants={item}
            custom={0}
            className="glass mb-6 inline-flex items-center gap-2.5 rounded-full py-1.5 pr-4 pl-2 text-xs text-muted md:text-sm"
          >
            <span className="relative flex h-2.5 w-2.5">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-emerald-400" />
            </span>
            Open to AI roles · {profile.location.split(",")[0]}, India
          </motion.div>

          <motion.p variants={item} custom={1} className="mb-3 font-mono text-sm tracking-widest text-accent uppercase">
            Hi, I'm {profile.firstName} 👋
          </motion.p>

          <motion.h1
            variants={item}
            custom={2}
            className="font-display text-[clamp(2.5rem,9.5vw,4.75rem)] leading-[0.98] font-semibold tracking-tighter"
          >
            Building <span className="text-gradient">intelligent</span>{" "}
            <br className="hidden sm:block" />
            systems that ship.
          </motion.h1>

          <motion.p variants={item} custom={3} className="mt-6 font-mono text-base text-fg md:text-lg">
            <span className="text-faint">{">"} </span>
            <Typewriter words={profile.roles} />
          </motion.p>

          <motion.p variants={item} custom={4} className="mt-4 max-w-xl text-base text-muted md:text-lg">
            {profile.intro}
          </motion.p>

          <motion.div variants={item} custom={5} className="mt-9 flex flex-wrap items-center gap-3">
            <Magnetic>
              <a
                href="#projects"
                className="group flex items-center gap-2 rounded-2xl bg-gradient-to-r from-accent to-accent-2 px-6 py-3.5 font-medium text-white shadow-xl shadow-accent/25 transition-shadow hover:shadow-accent/40"
              >
                View my work
                <FiArrowUpRight className="transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </a>
            </Magnetic>
            <Magnetic>
              <a
                href="#contact"
                className="glass flex items-center gap-2 rounded-2xl px-6 py-3.5 font-medium transition-colors hover:border-accent/50"
              >
                Let's talk
              </a>
            </Magnetic>
            <div className="ml-1 flex items-center gap-1">
              {[
                { href: profile.social.github, icon: <FiGithub />, label: "GitHub" },
                { href: profile.social.linkedin, icon: <FiLinkedin />, label: "LinkedIn" },
                { href: `mailto:${profile.contact.email}`, icon: <FiMail />, label: "Email" },
              ].map((s) => (
                <a
                  key={s.label}
                  href={s.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={s.label}
                  className="grid h-11 w-11 place-items-center rounded-xl text-lg text-muted transition-colors hover:bg-fg/5 hover:text-fg"
                >
                  {s.icon}
                </a>
              ))}
            </div>
          </motion.div>
        </motion.div>
      </div>

      <motion.a
        href="#about"
        initial={{ opacity: 0 }}
        animate={ready ? { opacity: 1 } : {}}
        transition={{ delay: 1.4 }}
        className="absolute bottom-6 left-1/2 hidden -translate-x-1/2 flex-col items-center gap-2 font-mono text-[10px] tracking-[0.3em] text-faint uppercase md:flex"
        aria-label="Scroll to about"
      >
        <span>Scroll · click the network</span>
        <motion.span animate={{ y: [0, 6, 0] }} transition={{ repeat: Infinity, duration: 1.8 }}>
          <FiArrowDown />
        </motion.span>
      </motion.a>
    </section>
  );
}

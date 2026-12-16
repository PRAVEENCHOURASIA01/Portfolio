import { motion, useScroll, useSpring } from "framer-motion";
import { useRef } from "react";
import { FiAward, FiBookOpen, FiBriefcase, FiUsers } from "react-icons/fi";
import { profile } from "../data/profile";
import { Reveal, SectionHeading } from "./ui";

const ICONS = { work: <FiBriefcase />, lead: <FiUsers />, education: <FiBookOpen /> };

export default function Experience() {
  const ref = useRef<HTMLOListElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 75%", "end 60%"] });
  const scaleY = useSpring(scrollYProgress, { stiffness: 100, damping: 25 });

  return (
    <section id="experience" className="relative py-24 md:py-36">
      <div className="mx-auto max-w-6xl px-5 md:px-8">
        <SectionHeading
          index="04"
          kicker="Journey"
          title={
            <>
              Where I've <span className="text-gradient">shipped</span> & learned.
            </>
          }
        />

        <div className="grid gap-16 lg:grid-cols-[1.4fr_0.6fr]">
          <ol ref={ref} className="relative ml-3 md:ml-4">
            <div className="absolute top-2 bottom-2 left-0 w-px bg-line" />
            <motion.div
              style={{ scaleY }}
              className="absolute top-2 bottom-2 left-0 w-px origin-top bg-gradient-to-b from-accent via-accent-2 to-accent-3"
            />
            {profile.experience.map((e, i) => (
              <li key={e.role + e.org} className="relative pb-12 pl-10 last:pb-0 md:pl-12">
                <motion.span
                  initial={{ scale: 0 }}
                  whileInView={{ scale: 1 }}
                  viewport={{ once: true, margin: "-40% 0px" }}
                  transition={{ type: "spring", stiffness: 300, damping: 18 }}
                  className="absolute top-0.5 -left-[15px] grid h-[30px] w-[30px] place-items-center rounded-full border border-line bg-bg text-sm text-accent shadow-[0_0_0_6px_var(--bg)]"
                >
                  {ICONS[e.kind]}
                </motion.span>
                <Reveal delay={0.05 * i}>
                  <div className="glass rounded-2xl p-5 transition-colors hover:border-accent/40 md:p-6">
                    <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                      <h3 className="font-display text-lg font-semibold md:text-xl">{e.role}</h3>
                      <span className="font-mono text-xs text-faint">{e.period}</span>
                    </div>
                    <p className="mt-0.5 font-medium text-accent">{e.org}</p>
                    <ul className="mt-4 space-y-2 text-sm leading-relaxed text-muted">
                      {e.points.map((pt) => (
                        <li key={pt} className="flex gap-2.5">
                          <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-faint" />
                          {pt}
                        </li>
                      ))}
                    </ul>
                    <div className="mt-4 flex flex-wrap gap-1.5">
                      {e.tags.map((t) => (
                        <span key={t} className="rounded-md bg-fg/[0.06] px-2 py-0.5 font-mono text-[11px] text-muted">
                          {t}
                        </span>
                      ))}
                    </div>
                  </div>
                </Reveal>
              </li>
            ))}
          </ol>

          <aside>
            <Reveal>
              <h3 className="mb-5 flex items-center gap-2 font-mono text-xs tracking-widest text-faint uppercase">
                <FiAward className="text-accent" /> Awards & certifications
              </h3>
            </Reveal>
            <ul className="space-y-3">
              {profile.achievements.map((a, i) => (
                <Reveal key={a.title} delay={i * 0.06}>
                  <li className="glass rounded-2xl p-4">
                    <div className="flex items-start justify-between gap-3">
                      <p className="font-display font-semibold">{a.title}</p>
                      <span className="shrink-0 font-mono text-[10px] text-faint uppercase">{a.year}</span>
                    </div>
                    <p className="mt-0.5 text-sm text-muted">{a.org}</p>
                  </li>
                </Reveal>
              ))}
            </ul>
          </aside>
        </div>
      </div>
    </section>
  );
}

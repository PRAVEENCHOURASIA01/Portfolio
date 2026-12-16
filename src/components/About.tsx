import { motion, useMotionValue, useSpring, useTransform } from "framer-motion";
import { profile } from "../data/profile";
import { CountUp, Reveal, SectionHeading } from "./ui";

function PhotoCard() {
  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const rx = useSpring(useTransform(my, [-0.5, 0.5], [10, -10]), { stiffness: 150, damping: 15 });
  const ry = useSpring(useTransform(mx, [-0.5, 0.5], [-10, 10]), { stiffness: 150, damping: 15 });
  return (
    <div style={{ perspective: 1000 }} className="mx-auto w-full max-w-sm">
      <motion.div
        style={{ rotateX: rx, rotateY: ry, transformStyle: "preserve-3d" }}
        onPointerMove={(e) => {
          if (e.pointerType !== "mouse") return;
          const r = e.currentTarget.getBoundingClientRect();
          mx.set((e.clientX - r.left) / r.width - 0.5);
          my.set((e.clientY - r.top) / r.height - 0.5);
        }}
        onPointerLeave={() => {
          mx.set(0);
          my.set(0);
        }}
        className="border-anim relative aspect-[4/5] rounded-3xl bg-bg-2 p-2"
      >
        <img
          src={profile.photo}
          alt={`Portrait of ${profile.name}`}
          loading="lazy"
          className="h-full w-full rounded-[1.2rem] object-cover"
          style={{ transform: "translateZ(30px)" }}
        />
        <div
          className="glass absolute -bottom-5 -left-4 rounded-2xl px-4 py-3 md:-left-8"
          style={{ transform: "translateZ(60px)" }}
        >
          <div className="font-mono text-[10px] tracking-widest text-faint uppercase">Currently</div>
          <div className="font-display text-sm font-semibold">Building LLM systems</div>
        </div>
        <div
          className="glass absolute -top-4 -right-3 rounded-2xl px-3 py-2 font-mono text-xs md:-right-6"
          style={{ transform: "translateZ(50px)" }}
        >
          <span className="text-accent">robotics</span> → <span className="text-accent-2">AI</span>
        </div>
      </motion.div>
    </div>
  );
}

export default function About() {
  return (
    <section id="about" className="relative py-24 md:py-36">
      <div className="mx-auto max-w-6xl px-5 md:px-8">
        <SectionHeading
          index="01"
          kicker="About"
          title={
            <>
              From robots that <span className="text-gradient">see</span>
              <br className="hidden md:block" /> to models that <span className="text-gradient">reason</span>.
            </>
          }
        />

        <div className="grid items-start gap-14 md:grid-cols-[1.1fr_0.9fr] md:gap-20">
          <div className="space-y-5 text-base leading-relaxed text-muted md:text-lg">
            {profile.about.paragraphs.map((p, i) => (
              <Reveal key={i} delay={i * 0.08}>
                <p>{p}</p>
              </Reveal>
            ))}
            <Reveal delay={0.25}>
              <dl className="grid grid-cols-2 gap-3 pt-4">
                {profile.about.facts.map((f) => (
                  <div key={f.label} className="glass rounded-2xl p-4">
                    <dt className="font-mono text-[10px] tracking-widest text-faint uppercase">{f.label}</dt>
                    <dd className="mt-1 font-display text-sm font-semibold text-fg md:text-base">{f.value}</dd>
                  </div>
                ))}
              </dl>
            </Reveal>
          </div>
          <Reveal delay={0.1}>
            <PhotoCard />
          </Reveal>
        </div>

        <div className="mt-24 grid grid-cols-2 gap-px overflow-hidden rounded-3xl border border-line bg-line md:grid-cols-4">
          {profile.stats.map((s, i) => (
            <Reveal key={s.label} delay={i * 0.08} className="bg-bg p-6 md:p-8">
              <div className="font-display text-4xl font-semibold tracking-tight md:text-5xl">
                <span className="text-gradient">
                  <CountUp value={s.value} suffix={s.suffix} />
                </span>
              </div>
              <p className="mt-2 text-sm text-muted">{s.label}</p>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

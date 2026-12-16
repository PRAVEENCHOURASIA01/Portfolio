import { useEffect, useMemo, useRef, useState } from "react";
import { profile } from "../data/profile";
import { usePrefersReducedMotion } from "../lib/hooks";
import { Reveal, SectionHeading } from "./ui";

const CATEGORY_COLORS = ["var(--accent)", "var(--accent-2)", "var(--accent-3)", "#f59e0b", "#ec4899", "#94a3b8"];

/**
 * A draggable sphere of skill tags. Positions are computed every frame and written straight to
 * the DOM (no React re-renders), so it stays smooth on phones.
 */
function TagSphere({ highlight }: { highlight: string | null }) {
  const box = useRef<HTMLDivElement>(null);
  const tagEls = useRef<(HTMLSpanElement | null)[]>([]);
  const reduced = usePrefersReducedMotion();
  const categories = Object.keys(profile.skills);

  const tags = useMemo(() => {
    const list = Object.entries(profile.skills).flatMap(([cat, items], ci) =>
      items.map((label) => ({ label, cat, color: CATEGORY_COLORS[ci % CATEGORY_COLORS.length] })),
    );
    const n = list.length;
    const golden = Math.PI * (3 - Math.sqrt(5));
    // interleave categories so colours are spread around the sphere
    const order = list.map((_, i) => i).sort((a, b) => ((a * 7) % n) - ((b * 7) % n));
    return order.map((idx, i) => {
      const y = 1 - (i / (n - 1)) * 2;
      const r = Math.sqrt(1 - y * y);
      const th = golden * i;
      return { ...list[idx], x: Math.cos(th) * r, y, z: Math.sin(th) * r };
    });
  }, []);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    let raf = 0;
    let ax = 0.4;
    let ay = 0;
    let vx = 0.0015;
    let vy = 0.004;
    let dragging = false;
    let last = { x: 0, y: 0 };
    let visible = true;

    const render = () => {
      const R = el.clientWidth / (el.clientWidth < 420 ? 2.2 : 2.5);
      const cx = Math.cos(ax), sx = Math.sin(ax), cy = Math.cos(ay), sy = Math.sin(ay);
      tags.forEach((t, i) => {
        const node = tagEls.current[i];
        if (!node) return;
        // rotate around Y then X
        const x1 = t.x * cy + t.z * sy;
        const z1 = -t.x * sy + t.z * cy;
        const y2 = t.y * cx - z1 * sx;
        const z2 = t.y * sx + z1 * cx;
        const s = 0.55 + ((z2 + 1) / 2) * 0.65;
        node.style.transform = `translate(-50%, -50%) translate3d(${x1 * R}px, ${y2 * R}px, 0) scale(${s})`;
        node.style.zIndex = String(Math.round((z2 + 1) * 100));
        node.dataset.depth = ((z2 + 1) / 2).toFixed(2);
        const dim = node.dataset.dim === "1";
        node.style.opacity = String(dim ? 0.12 : 0.25 + ((z2 + 1) / 2) * 0.75);
      });
    };

    const tick = () => {
      if (!dragging && !reduced) {
        ay += vy;
        ax += vx;
        vy += (0.004 - vy) * 0.02;
        vx += (0.0015 - vx) * 0.02;
      }
      render();
      raf = visible ? requestAnimationFrame(tick) : 0;
    };

    const obs = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible && !raf) raf = requestAnimationFrame(tick);
    });
    obs.observe(el);

    const down = (e: PointerEvent) => {
      dragging = true;
      last = { x: e.clientX, y: e.clientY };
      el.setPointerCapture(e.pointerId);
    };
    const move = (e: PointerEvent) => {
      if (!dragging) return;
      const dx = e.clientX - last.x;
      const dy = e.clientY - last.y;
      last = { x: e.clientX, y: e.clientY };
      vy = dx * 0.005;
      vx = -dy * 0.005;
      ay += vy;
      ax += vx;
      if (reduced) render();
    };
    const up = () => (dragging = false);
    el.addEventListener("pointerdown", down);
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerup", up);
    el.addEventListener("pointercancel", up);
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      obs.disconnect();
      el.removeEventListener("pointerdown", down);
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerup", up);
      el.removeEventListener("pointercancel", up);
    };
  }, [tags, reduced]);

  useEffect(() => {
    tags.forEach((t, i) => {
      const n = tagEls.current[i];
      if (n) n.dataset.dim = highlight && t.cat !== highlight ? "1" : "0";
    });
  }, [highlight, tags]);

  return (
    <div
      ref={box}
      className="relative isolate mx-auto aspect-square w-full max-w-[520px] cursor-grab touch-none select-none active:cursor-grabbing"
      role="img"
      aria-label={`Skill cloud: ${categories.join(", ")}`}
    >
      <div className="absolute inset-[18%] rounded-full bg-accent/10 blur-3xl" />
      <div className="absolute inset-[8%] rounded-full border border-dashed border-line" />
      {tags.map((t, i) => (
        <span
          key={`${t.cat}-${t.label}`}
          ref={(n) => {
            tagEls.current[i] = n;
          }}
          className="absolute top-1/2 left-1/2 rounded-full border px-2 py-0.5 font-mono text-[10px] whitespace-nowrap transition-[opacity] duration-300 will-change-transform sm:px-3 sm:py-1 sm:text-xs md:text-sm"
          style={{
            color: t.color,
            borderColor: `color-mix(in srgb, ${t.color} 35%, transparent)`,
            background: `color-mix(in srgb, ${t.color} 9%, var(--bg))`,
          }}
          aria-hidden
        >
          {t.label}
        </span>
      ))}
    </div>
  );
}

export default function Skills() {
  const [open, setOpen] = useState<string | null>(null);
  const [hover, setHover] = useState<string | null>(null);
  const cats = Object.entries(profile.skills);
  return (
    <section id="skills" className="relative overflow-hidden py-24 md:py-36">
      <div className="mx-auto max-w-6xl px-5 md:px-8">
        <SectionHeading
          index="02"
          kicker="Toolkit"
          title={
            <>
              The <span className="text-gradient">stack</span> behind the work.
            </>
          }
          subtitle="Drag the sphere to spin it. Hover or tap a category to light up its skills."
        />
        <div className="grid items-center gap-12 lg:grid-cols-[1fr_1fr]">
          <Reveal>
            <TagSphere highlight={hover ?? open} />
          </Reveal>
          <div className="space-y-3">
            {cats.map(([cat, items], i) => {
              const on = open === cat;
              const lit = (hover ?? open) === cat;
              return (
                <Reveal key={cat} delay={i * 0.05}>
                  <button
                    onClick={() => setOpen(on ? null : cat)}
                    onPointerEnter={(e) => e.pointerType === "mouse" && setHover(cat)}
                    onPointerLeave={(e) => e.pointerType === "mouse" && setHover(null)}
                    aria-expanded={on}
                    className={`glass group w-full rounded-2xl p-4 text-left transition-colors duration-300 md:p-5 ${
                      lit ? "border-accent/50 bg-accent/5" : ""
                    }`}
                  >
                    <div className="flex items-center justify-between gap-4">
                      <div className="flex items-center gap-3">
                        <span
                          className="h-2.5 w-2.5 rounded-full"
                          style={{ background: CATEGORY_COLORS[i % CATEGORY_COLORS.length] }}
                        />
                        <h3 className="font-display text-base font-semibold md:text-lg">{cat}</h3>
                      </div>
                      <span className="font-mono text-xs text-faint">{String(items.length).padStart(2, "0")}</span>
                    </div>
                    {/* CSS grid-rows transition: animates to the content's height without JS measuring */}
                    <div
                      className={`grid transition-[grid-template-rows,opacity] duration-300 ease-out ${
                        on ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
                      }`}
                    >
                      <div className="overflow-hidden">
                        <ul className="flex flex-wrap gap-1.5 pt-3">
                          {items.map((s) => (
                            <li key={s} className="rounded-md bg-fg/[0.06] px-2 py-1 font-mono text-xs text-muted">
                              {s}
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  </button>
                </Reveal>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}

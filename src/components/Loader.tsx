import { motion } from "framer-motion";
import { useEffect, useState } from "react";

const STEPS = ["loading weights", "warming up attention", "indexing projects", "ready"];

/** Short intro animation; calls onDone after ~1.4s (instantly with reduced motion). */
export default function Loader({ onDone }: { onDone: () => void }) {
  const [step, setStep] = useState(0);
  const [pct, setPct] = useState(0);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      onDone();
      return;
    }
    const start = performance.now();
    const dur = 1400;
    let raf = 0;
    const tick = (t: number) => {
      const p = Math.min(1, (t - start) / dur);
      const eased = 1 - Math.pow(1 - p, 3);
      setPct(Math.round(eased * 100));
      setStep(Math.min(STEPS.length - 1, Math.floor(eased * STEPS.length)));
      if (p < 1) raf = requestAnimationFrame(tick);
      else setTimeout(onDone, 200);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [onDone]);

  return (
    <motion.div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-bg"
      exit={{ opacity: 0, transition: { duration: 0.6, ease: [0.22, 1, 0.36, 1] } }}
      aria-hidden
    >
      <div className="w-64">
        <div className="mb-3 flex items-end justify-between font-mono text-xs text-faint">
          <span>
            <span className="text-accent">$</span> {STEPS[step]}
            <span className="animate-blink">_</span>
          </span>
          <span className="tabular-nums text-fg">{pct}%</span>
        </div>
        <div className="h-px w-full overflow-hidden bg-line">
          <div className="h-full bg-gradient-to-r from-accent to-accent-2" style={{ width: `${pct}%` }} />
        </div>
        <p className="mt-6 text-center font-display text-2xl font-semibold tracking-tight">
          Praveen<span className="text-accent">.</span>ai
        </p>
      </div>
    </motion.div>
  );
}

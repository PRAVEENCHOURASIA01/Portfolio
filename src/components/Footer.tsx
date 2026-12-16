import { FiArrowUp, FiGithub, FiLinkedin, FiMail, FiTwitter } from "react-icons/fi";
import { profile } from "../data/profile";

export default function Footer() {
  return (
    <footer className="relative border-t border-line">
      <div className="overflow-hidden py-10 select-none" aria-hidden>
        <div className="flex w-max animate-marquee gap-10 font-display text-[clamp(3rem,10vw,8rem)] leading-none font-semibold tracking-tighter whitespace-nowrap text-fg/[0.06]">
          {Array.from({ length: 2 }).map((_, k) => (
            <span key={k} className="flex gap-10">
              {["LLMs", "✦", "RAG", "✦", "Agents", "✦", "MCP", "✦", "Edge AI", "✦", "Vision", "✦"].map((w, i) => (
                <span key={i}>{w}</span>
              ))}
            </span>
          ))}
        </div>
      </div>
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-6 px-5 pt-4 pb-24 md:flex-row md:px-8 md:pb-10">
        <div className="text-center md:text-left">
          <p className="font-display font-semibold">{profile.name}</p>
          <p className="font-mono text-xs text-faint">
            {profile.title} · {profile.location.split(",")[0]} · © {new Date().getFullYear()}
          </p>
        </div>
        <div className="flex items-center gap-1">
          {[
            { href: profile.social.github, icon: <FiGithub />, label: "GitHub" },
            { href: profile.social.linkedin, icon: <FiLinkedin />, label: "LinkedIn" },
            { href: profile.social.twitter, icon: <FiTwitter />, label: "X / Twitter" },
            { href: `mailto:${profile.contact.email}`, icon: <FiMail />, label: "Email" },
          ].map((s) => (
            <a
              key={s.label}
              href={s.href}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={s.label}
              className="grid h-10 w-10 place-items-center rounded-xl text-muted transition-colors hover:bg-fg/5 hover:text-fg"
            >
              {s.icon}
            </a>
          ))}
          <a
            href="#top"
            className="ml-2 grid h-10 w-10 place-items-center rounded-xl border border-line text-muted transition-colors hover:text-fg"
            aria-label="Back to top"
          >
            <FiArrowUp />
          </a>
        </div>
      </div>
    </footer>
  );
}

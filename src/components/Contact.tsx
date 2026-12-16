import { useState, type FormEvent } from "react";
import { motion } from "framer-motion";
import { FiCheck, FiCopy, FiGithub, FiInstagram, FiLinkedin, FiMail, FiMapPin, FiPhone, FiSend, FiTwitter } from "react-icons/fi";
import { SiLeetcode } from "react-icons/si";
import { profile } from "../data/profile";
import { Reveal, SectionHeading } from "./ui";

type Status = "idle" | "sending" | "sent" | "error";

export default function Contact() {
  const [form, setForm] = useState({ name: "", email: "", message: "" });
  const [status, setStatus] = useState<Status>("idle");
  const [copied, setCopied] = useState(false);
  const { email, phone, formspreeId } = profile.contact;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!formspreeId) {
      // No form backend configured: open the visitor's mail app with the message filled in.
      const subject = encodeURIComponent(`Hello from ${form.name}`);
      const body = encodeURIComponent(`${form.message}\n\n— ${form.name} (${form.email})`);
      window.location.href = `mailto:${email}?subject=${subject}&body=${body}`;
      setStatus("sent");
      return;
    }
    setStatus("sending");
    try {
      const res = await fetch(`https://formspree.io/f/${formspreeId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify(form),
      });
      if (!res.ok) throw new Error(String(res.status));
      setStatus("sent");
      setForm({ name: "", email: "", message: "" });
    } catch {
      setStatus("error");
    }
  };

  const copyEmail = async () => {
    try {
      await navigator.clipboard.writeText(email);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      window.location.href = `mailto:${email}`;
    }
  };

  const socials = [
    { href: profile.social.github, icon: <FiGithub />, label: "GitHub" },
    { href: profile.social.linkedin, icon: <FiLinkedin />, label: "LinkedIn" },
    { href: profile.social.twitter, icon: <FiTwitter />, label: "X / Twitter" },
    { href: profile.social.leetcode, icon: <SiLeetcode />, label: "LeetCode" },
    { href: profile.social.instagram, icon: <FiInstagram />, label: "Instagram" },
  ];

  const input =
    "w-full rounded-xl border border-line bg-bg/60 px-4 py-3.5 text-fg placeholder:text-faint outline-none transition-colors focus:border-accent focus-visible:outline-none";

  return (
    <section id="contact" className="relative overflow-hidden py-24 md:py-36">
      <div className="pointer-events-none absolute inset-x-0 bottom-0 -z-10 h-[70%]">
        <div className="absolute bottom-0 left-1/2 h-[50vmin] w-[80vmin] -translate-x-1/2 rounded-full bg-accent-2/15 blur-[120px]" />
      </div>
      <div className="mx-auto max-w-6xl px-5 md:px-8">
        <SectionHeading
          index="05"
          kicker="Contact"
          title={
            <>
              Let's build something <span className="text-gradient">intelligent</span>.
            </>
          }
          subtitle={profile.contact.message}
        />

        <div className="grid gap-10 lg:grid-cols-[1fr_1.1fr] lg:gap-16">
          <div className="space-y-4">
            <Reveal>
              <div className="glass group flex items-center gap-4 rounded-2xl p-5">
                <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-accent/15 text-xl text-accent">
                  <FiMail />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="font-mono text-[10px] tracking-widest text-faint uppercase">Email</p>
                  <a href={`mailto:${email}`} className="block truncate font-display text-base font-semibold hover:text-accent md:text-lg">
                    {email}
                  </a>
                </div>
                <button
                  onClick={copyEmail}
                  className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-line text-muted transition-colors hover:text-fg"
                  aria-label="Copy email address"
                >
                  {copied ? <FiCheck className="text-emerald-400" /> : <FiCopy />}
                </button>
              </div>
            </Reveal>
            {phone && (
              <Reveal delay={0.05}>
                <a href={`tel:${phone.replace(/\s/g, "")}`} className="glass flex items-center gap-4 rounded-2xl p-5 transition-colors hover:border-accent/40">
                  <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-accent-3/15 text-xl text-accent-3">
                    <FiPhone />
                  </span>
                  <div>
                    <p className="font-mono text-[10px] tracking-widest text-faint uppercase">Phone</p>
                    <p className="font-display text-base font-semibold md:text-lg">{phone}</p>
                  </div>
                </a>
              </Reveal>
            )}
            <Reveal delay={0.1}>
              <div className="glass flex items-center gap-4 rounded-2xl p-5">
                <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-accent-2/15 text-xl text-accent-2">
                  <FiMapPin />
                </span>
                <div>
                  <p className="font-mono text-[10px] tracking-widest text-faint uppercase">Location</p>
                  <p className="font-display text-base font-semibold md:text-lg">{profile.location}</p>
                  <p className="text-sm text-muted">{profile.availability}</p>
                </div>
              </div>
            </Reveal>
            <Reveal delay={0.15}>
              <div className="flex flex-wrap gap-2 pt-2">
                {socials.map((s) => (
                  <motion.a
                    key={s.label}
                    href={s.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    whileHover={{ y: -3 }}
                    className="glass flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm text-muted transition-colors hover:text-fg"
                  >
                    {s.icon} {s.label}
                  </motion.a>
                ))}
              </div>
            </Reveal>
          </div>

          <Reveal delay={0.1}>
            <form onSubmit={submit} className="glass space-y-4 rounded-3xl p-5 md:p-8">
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block">
                  <span className="mb-1.5 block text-sm text-muted">Name</span>
                  <input
                    required
                    name="name"
                    autoComplete="name"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    className={input}
                    placeholder="Ada Lovelace"
                  />
                </label>
                <label className="block">
                  <span className="mb-1.5 block text-sm text-muted">Email</span>
                  <input
                    required
                    type="email"
                    name="email"
                    autoComplete="email"
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    className={input}
                    placeholder="ada@company.com"
                  />
                </label>
              </div>
              <label className="block">
                <span className="mb-1.5 block text-sm text-muted">Message</span>
                <textarea
                  required
                  name="message"
                  rows={5}
                  value={form.message}
                  onChange={(e) => setForm({ ...form, message: e.target.value })}
                  className={`${input} resize-none`}
                  placeholder="Tell me about the role or project…"
                />
              </label>
              <button
                type="submit"
                disabled={status === "sending"}
                className="group flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-accent to-accent-2 py-4 font-medium text-white shadow-lg shadow-accent/25 transition-all hover:shadow-accent/40 disabled:opacity-60"
              >
                {status === "sending" ? "Sending…" : "Send message"}
                <FiSend className="transition-transform group-hover:translate-x-1 group-hover:-translate-y-0.5" />
              </button>
              <p aria-live="polite" className="min-h-5 text-center text-sm">
                {status === "sent" && <span className="text-emerald-500">Thanks! I'll get back to you soon.</span>}
                {status === "error" && (
                  <span className="text-rose-500">
                    Something went wrong. Please email me at{" "}
                    <a className="underline" href={`mailto:${email}`}>
                      {email}
                    </a>
                    .
                  </span>
                )}
              </p>
            </form>
          </Reveal>
        </div>
      </div>
    </section>
  );
}

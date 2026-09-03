import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  BookOpen,
  ChevronDown,
  FileQuestion,
  Layers,
  Medal,
  Network,
  Shield,
  Star,
  Trophy,
  Users,
  Wifi,
  Zap,
} from "lucide-react";
import { ThemeToggle } from "../components/common/ThemeToggle";

/* ─── animated counter hook ─── */
function useCounter(target: number, duration = 1800, start = false) {
  const [value, setValue] = useState(0);
  useEffect(() => {
    if (!start) return;
    let startTime: number | null = null;
    const step = (ts: number) => {
      if (!startTime) startTime = ts;
      const progress = Math.min((ts - startTime) / duration, 1);
      const ease = 1 - Math.pow(1 - progress, 3);
      setValue(Math.round(ease * target));
      if (progress < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }, [start, target, duration]);
  return value;
}

/* ─── intersection observer hook ─── */
function useInView(threshold = 0.2) {
  const ref = useRef<HTMLDivElement>(null);
  const [inView, setInView] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setInView(true);
          obs.disconnect();
        }
      },
      { threshold },
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [threshold]);
  return { ref, inView };
}

/* ─── Feature card ─── */
interface FeatureCardProps {
  icon: React.ElementType;
  title: string;
  desc: string;
  color: string;
  delay: number;
  inView: boolean;
}
function FeatureCard({
  icon: Icon,
  title,
  desc,
  color,
  delay,
  inView,
}: FeatureCardProps) {
  return (
    <div
      className="group relative overflow-hidden rounded-2xl border border-slate-800 bg-slate-900 p-6 transition-all duration-500 hover:-translate-y-1 hover:border-slate-700 hover:shadow-xl hover:shadow-slate-950/50"
      style={{
        opacity: inView ? 1 : 0,
        transform: inView ? "translateY(0)" : "translateY(32px)",
        transition: `opacity 0.6s ease ${delay}ms, transform 0.6s ease ${delay}ms, box-shadow 0.3s, border-color 0.3s`,
      }}
    >
      {/* Glow */}
      <div
        className={`absolute -right-6 -top-6 h-24 w-24 rounded-full opacity-0 blur-2xl transition-opacity duration-500 group-hover:opacity-30 ${color}`}
      />
      <div
        className={`mb-4 inline-flex h-12 w-12 items-center justify-center rounded-xl ${color} bg-opacity-10`}
      >
        <Icon className="h-6 w-6" />
      </div>
      <h3 className="mb-2 text-lg font-semibold text-white">{title}</h3>
      <p className="text-sm leading-relaxed text-slate-400">{desc}</p>
    </div>
  );
}

/* ─── Stat counter card ─── */
function StatItem({
  value,
  suffix,
  label,
  start,
}: {
  value: number;
  suffix: string;
  label: string;
  start: boolean;
}) {
  const count = useCounter(value, 2000, start);
  return (
    <div className="text-center">
      <p className="text-4xl font-extrabold tracking-tight text-white md:text-5xl">
        {count.toLocaleString()}
        <span className="text-cyan-400">{suffix}</span>
      </p>
      <p className="mt-2 text-sm text-slate-400">{label}</p>
    </div>
  );
}

/* ─── Main Landing ─── */
export default function Landing() {
  const featuresSection = useInView(0.1);
  const statsSection = useInView(0.3);
  const stepsSection = useInView(0.1);
  const ctaSection = useInView(0.3);

  return (
    <div className="min-h-screen overflow-x-hidden bg-slate-950 text-slate-100">
      {/* ── Navbar ── */}
      <nav className="fixed inset-x-0 top-0 z-50 border-b border-slate-800/60 bg-slate-950/80 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 md:px-8">
          {/* Logo */}
          <div className="flex items-center gap-2.5">
            <img
              src="/netlearn-logo.png"
              alt="NetLearn logo"
              className="h-9 w-9 rounded-xl object-cover"
            />
            <span className="text-lg font-bold tracking-tight text-white">
              Net<span className="text-cyan-400">Learn</span>
            </span>
          </div>
          {/* Links */}
          <div className="hidden items-center gap-6 md:flex">
            <a
              href="#features"
              className="text-sm text-slate-400 transition-colors hover:text-white"
            >
              Features
            </a>
            <a
              href="#how-it-works"
              className="text-sm text-slate-400 transition-colors hover:text-white"
            >
              How it works
            </a>
            <a
              href="#stats"
              className="text-sm text-slate-400 transition-colors hover:text-white"
            >
              Stats
            </a>
          </div>
          {/* CTA */}
          <div className="flex items-center gap-3">
            <ThemeToggle inline />
            <Link
              to="/login"
              className="hidden text-sm font-medium text-slate-300 transition-colors hover:text-white md:block"
            >
              Log in
            </Link>
            <Link to="/register" className="btn-primary px-4 py-2 text-sm">
              Get started
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </nav>

      {/* ── Hero ── */}
      <section className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden px-4 pt-20 text-center">
        {/* Animated background grid */}
        <div className="pointer-events-none absolute inset-0 [background-image:linear-gradient(rgba(6,182,212,0.03)_1px,transparent_1px),linear-gradient(90deg,rgba(6,182,212,0.03)_1px,transparent_1px)] [background-size:72px_72px]" />

        {/* Radial glow */}
        <div className="pointer-events-none absolute inset-0 [background:radial-gradient(ellipse_60%_50%_at_50%_-20%,rgba(6,182,212,0.18),transparent)]" />
        <div className="pointer-events-none absolute left-1/2 top-1/2 h-[600px] w-[600px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-cyan-500/5 blur-3xl" />

        {/* Badge */}
        <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-cyan-500/30 bg-cyan-500/5 px-4 py-1.5 text-xs font-semibold text-cyan-400">
          <Wifi className="h-3.5 w-3.5" />
          Networking Education Platform
        </div>

        {/* Headline */}
        <h1 className="max-w-4xl text-5xl font-extrabold leading-tight tracking-tight text-white md:text-7xl">
          Master{" "}
          <span className="relative">
            <span className="bg-gradient-to-r from-cyan-400 via-cyan-300 to-blue-400 bg-clip-text text-transparent">
              Computer Networking
            </span>
            <span className="pointer-events-none absolute -bottom-1 left-0 h-0.5 w-full bg-gradient-to-r from-cyan-400 to-blue-400 opacity-50" />
          </span>
          <br />
          One Lesson at a Time
        </h1>

        <p className="mx-auto mt-6 max-w-2xl text-lg leading-relaxed text-slate-400">
          NetLearn turns complex networking concepts into interactive lessons,
          quizzes, and achievements. Build real skills, earn XP, and climb the
          leaderboard.
        </p>

        {/* CTA Buttons */}
        <div className="mt-10 flex flex-col items-center gap-4 sm:flex-row">
          <Link
            to="/register"
            className="btn-primary px-8 py-3.5 text-base shadow-lg shadow-cyan-500/20"
          >
            Start learning for free
            <ArrowRight className="h-5 w-5" />
          </Link>
          <Link to="/login" className="btn-secondary px-8 py-3.5 text-base">
            Log in to continue
          </Link>
        </div>

        {/* Scroll hint */}
        <a
          href="#features"
          className="absolute bottom-8 left-1/2 -translate-x-1/2 animate-bounce text-slate-600 transition-colors hover:text-slate-400"
          aria-label="Scroll down"
        >
          <ChevronDown className="h-6 w-6" />
        </a>
      </section>

      {/* ── Features ── */}
      <section id="features" className="py-24">
        <div className="mx-auto max-w-7xl px-4 md:px-8">
          {/* Section header */}
          <div
            ref={featuresSection.ref}
            className="mb-14 text-center"
            style={{
              opacity: featuresSection.inView ? 1 : 0,
              transform: featuresSection.inView
                ? "translateY(0)"
                : "translateY(24px)",
              transition: "opacity 0.6s ease, transform 0.6s ease",
            }}
          >
            <p className="mb-3 text-sm font-semibold uppercase tracking-widest text-cyan-400">
              Everything you need
            </p>
            <h2 className="text-4xl font-bold text-white md:text-5xl">
              Built to make you a networking expert
            </h2>
            <p className="mx-auto mt-4 max-w-xl text-slate-400">
              From structured lessons to gamified quizzes, every feature is
              designed to accelerate your learning.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {[
              {
                icon: BookOpen,
                title: "Structured Lessons",
                desc: "Topic-by-topic curriculum designed for beginners and advanced learners alike. Learn OSI models, TCP/IP, subnetting, routing, and more.",
                color: "text-cyan-400 bg-cyan-500",
                delay: 0,
              },
              {
                icon: FileQuestion,
                title: "Interactive Quizzes",
                desc: "Battle-style quiz engine with real-time feedback, XP rewards, and score tracking. Challenge yourself after every topic.",
                color: "text-purple-400 bg-purple-500",
                delay: 100,
              },
              {
                icon: Trophy,
                title: "Leaderboard",
                desc: "Compete with fellow learners. Weekly XP rankings keep you motivated and push you to the top.",
                color: "text-amber-400 bg-amber-500",
                delay: 200,
              },
              {
                icon: Medal,
                title: "Achievements & Titles",
                desc: "Unlock exclusive badges and display earned titles on your profile. Show off your networking mastery.",
                color: "text-emerald-400 bg-emerald-500",
                delay: 300,
              },
              {
                icon: Layers,
                title: "Progress Tracking",
                desc: "Visual progress bars for every topic and lesson. See exactly how far you've come and what's next.",
                color: "text-blue-400 bg-blue-500",
                delay: 400,
              },
              {
                icon: Shield,
                title: "Admin Dashboard",
                desc: "Full content management for educators: manage users, publish topics, lessons and quizzes, and view analytics.",
                color: "text-rose-400 bg-rose-500",
                delay: 500,
              },
            ].map((f) => (
              <FeatureCard
                key={f.title}
                {...f}
                inView={featuresSection.inView}
              />
            ))}
          </div>
        </div>
      </section>

      {/* ── Stats ── */}
      <section id="stats" className="py-20">
        <div className="mx-auto max-w-7xl px-4 md:px-8">
          <div
            ref={statsSection.ref}
            className="relative overflow-hidden rounded-3xl border border-cyan-500/20 bg-gradient-to-br from-cyan-500/10 via-slate-900 to-purple-500/10 p-12"
          >
            {/* Decorative blobs */}
            <div className="pointer-events-none absolute -left-20 -top-20 h-64 w-64 rounded-full bg-cyan-500/10 blur-3xl" />
            <div className="pointer-events-none absolute -bottom-20 -right-20 h-64 w-64 rounded-full bg-purple-500/10 blur-3xl" />

            <div className="relative grid grid-cols-2 gap-8 md:grid-cols-4">
              <StatItem
                value={50}
                suffix="+"
                label="Topics & Lessons"
                start={statsSection.inView}
              />
              <StatItem
                value={200}
                suffix="+"
                label="Quiz Questions"
                start={statsSection.inView}
              />
              <StatItem
                value={30}
                suffix="+"
                label="Achievements"
                start={statsSection.inView}
              />
              <StatItem
                value={100}
                suffix="%"
                label="Free to Learn"
                start={statsSection.inView}
              />
            </div>
          </div>
        </div>
      </section>

      {/* ── How it works ── */}
      <section id="how-it-works" className="py-24">
        <div className="mx-auto max-w-7xl px-4 md:px-8">
          <div
            ref={stepsSection.ref}
            className="mb-14 text-center"
            style={{
              opacity: stepsSection.inView ? 1 : 0,
              transform: stepsSection.inView
                ? "translateY(0)"
                : "translateY(24px)",
              transition: "opacity 0.6s ease, transform 0.6s ease",
            }}
          >
            <p className="mb-3 text-sm font-semibold uppercase tracking-widest text-cyan-400">
              Simple process
            </p>
            <h2 className="text-4xl font-bold text-white md:text-5xl">
              Get started in minutes
            </h2>
          </div>

          <div className="relative grid grid-cols-1 gap-8 md:grid-cols-3">
            {/* Connector line */}
            <div
              className="absolute left-0 right-0 top-12 hidden border-t border-dashed border-slate-700 md:block"
              style={{ left: "16.67%", right: "16.67%" }}
            />

            {[
              {
                step: "01",
                icon: Users,
                title: "Create your account",
                desc: "Sign up for free in seconds. No credit card needed — just your email and a password.",
                color: "text-cyan-400",
                bg: "bg-cyan-500/10 border-cyan-500/30",
                delay: 0,
              },
              {
                step: "02",
                icon: BookOpen,
                title: "Pick a topic",
                desc: "Browse the curriculum. Start from the basics or jump into advanced networking topics.",
                color: "text-purple-400",
                bg: "bg-purple-500/10 border-purple-500/30",
                delay: 150,
              },
              {
                step: "03",
                icon: Zap,
                title: "Learn, quiz & rank up",
                desc: "Complete lessons, ace quizzes, earn XP and achievements. Watch your rank climb the leaderboard.",
                color: "text-amber-400",
                bg: "bg-amber-500/10 border-amber-500/30",
                delay: 300,
              },
            ].map(({ step, icon: Icon, title, desc, color, bg, delay }) => (
              <div
                key={step}
                className="relative flex flex-col items-center text-center"
                style={{
                  opacity: stepsSection.inView ? 1 : 0,
                  transform: stepsSection.inView
                    ? "translateY(0)"
                    : "translateY(32px)",
                  transition: `opacity 0.6s ease ${delay}ms, transform 0.6s ease ${delay}ms`,
                }}
              >
                <div
                  className={`relative z-10 mb-5 flex h-24 w-24 flex-col items-center justify-center rounded-2xl border ${bg}`}
                >
                  <span className={`text-xs font-bold ${color} mb-1`}>
                    {step}
                  </span>
                  <Icon className={`h-7 w-7 ${color}`} />
                </div>
                <h3 className="mb-2 text-xl font-semibold text-white">
                  {title}
                </h3>
                <p className="max-w-xs text-sm leading-relaxed text-slate-400">
                  {desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Topics preview ── */}
      <section className="py-16">
        <div className="mx-auto max-w-7xl px-4 md:px-8">
          <div className="mb-10 text-center">
            <p className="mb-3 text-sm font-semibold uppercase tracking-widest text-cyan-400">
              Curriculum highlights
            </p>
            <h2 className="text-3xl font-bold text-white">
              What you will learn
            </h2>
          </div>
          <div className="flex flex-wrap justify-center gap-3">
            {[
              "OSI Model",
              "TCP/IP Stack",
              "IP Addressing",
              "Subnetting",
              "VLAN & Trunking",
              "Routing Protocols",
              "OSPF & EIGRP",
              "NAT & PAT",
              "Firewall Concepts",
              "Network Security",
              "DNS & DHCP",
              "Wi-Fi Standards",
              "IPv6 Basics",
              "Network Troubleshooting",
              "Switching",
              "ACL Configuration",
            ].map((topic) => (
              <span
                key={topic}
                className="rounded-full border border-slate-700 bg-slate-900 px-4 py-2 text-sm text-slate-300 transition-colors hover:border-cyan-500/50 hover:text-cyan-300"
              >
                <Network className="mr-1.5 inline h-3.5 w-3.5 text-cyan-500/60" />
                {topic}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* ── CTA ── */}
      <section className="py-24">
        <div className="mx-auto max-w-7xl px-4 md:px-8">
          <div
            ref={ctaSection.ref}
            className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-cyan-600 via-cyan-500 to-blue-600 p-12 text-center shadow-2xl shadow-cyan-500/20"
            style={{
              opacity: ctaSection.inView ? 1 : 0,
              transform: ctaSection.inView ? "scale(1)" : "scale(0.96)",
              transition: "opacity 0.7s ease, transform 0.7s ease",
            }}
          >
            <div className="pointer-events-none absolute inset-0 [background-image:linear-gradient(rgba(255,255,255,0.04)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.04)_1px,transparent_1px)] [background-size:32px_32px]" />
            <div className="pointer-events-none absolute -left-16 -top-16 h-48 w-48 rounded-full bg-white/10 blur-2xl" />
            <div className="pointer-events-none absolute -bottom-16 -right-16 h-48 w-48 rounded-full bg-white/10 blur-2xl" />

            <div className="relative">
              <div className="mb-4 inline-flex items-center gap-2 rounded-full bg-white/20 px-4 py-1.5 text-xs font-semibold text-white">
                <Star className="h-3.5 w-3.5" />
                Free to start — no credit card required
              </div>
              <h2 className="text-4xl font-extrabold text-white md:text-5xl">
                Ready to level up your
                <br />
                networking skills?
              </h2>
              <p className="mx-auto mt-4 max-w-lg text-lg text-cyan-100">
                Join NetLearn today and start your journey from networking
                novice to certified expert.
              </p>
              <div className="mt-8 flex flex-col items-center justify-center gap-4 sm:flex-row">
                <Link
                  to="/register"
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-white px-8 py-3.5 text-base font-semibold text-cyan-700 shadow-lg transition-all hover:-translate-y-0.5 hover:bg-cyan-50 hover:shadow-xl"
                >
                  Create free account
                  <ArrowRight className="h-5 w-5" />
                </Link>
                <Link
                  to="/login"
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/30 bg-white/10 px-8 py-3.5 text-base font-semibold text-white transition-all hover:-translate-y-0.5 hover:bg-white/20"
                >
                  Already have an account?
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── Footer ── */}
      <footer className="border-t border-slate-800 py-10">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 text-sm text-slate-500 md:flex-row md:px-8">
          <div className="flex items-center gap-2">
            <img
              src="/netlearn-logo.png"
              alt="NetLearn"
              className="h-6 w-6 rounded-lg object-cover"
            />
            <span className="font-semibold text-slate-400">
              Net<span className="text-cyan-400">Learn</span>
            </span>
            <span>· Networking Education Platform</span>
          </div>
          <div className="flex items-center gap-6">
            <Link
              to="/login"
              className="hover:text-slate-300 transition-colors"
            >
              Log in
            </Link>
            <Link
              to="/register"
              className="hover:text-slate-300 transition-colors"
            >
              Register
            </Link>
          </div>
          <p>
            © {new Date().getFullYear()} NetLearn. Built for learners - Xenn
            Jan.
          </p>
        </div>
      </footer>
    </div>
  );
}

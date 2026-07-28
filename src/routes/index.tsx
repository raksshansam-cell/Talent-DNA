import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Sparkles, GitBranch, Trophy, Brain } from "lucide-react";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Project DNA — AI Talent Intelligence" },
      { name: "description", content: "Decode a student's full skill DNA from projects, GitHub, hackathons and certifications. Hire for proof, not paper." },
      { property: "og:title", content: "Project DNA — AI Talent Intelligence" },
      { property: "og:description", content: "Decode a student's full skill DNA from projects, GitHub, hackathons and certifications." },
    ],
  }),
  component: Landing,
});

function Landing() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="border-b border-border/60">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-5">
          <Link to="/" className="flex items-center gap-2">
            <div className="h-7 w-7 rounded-md bg-primary text-primary-foreground grid place-items-center text-xs font-bold font-mono">D</div>
            <span className="font-serif text-lg font-semibold tracking-tight">Project DNA</span>
          </Link>
          <nav className="flex items-center gap-6 text-sm">
            <a href="#how" className="text-muted-foreground hover:text-foreground transition">How it works</a>
            <a href="#scores" className="text-muted-foreground hover:text-foreground transition">Scores</a>
            <Link to="/auth" className="rounded-md bg-primary px-4 py-2 text-primary-foreground hover:bg-primary/90 transition">
              Sign in
            </Link>
          </nav>
        </div>
      </header>

      <main>
        <section className="mx-auto max-w-6xl px-6 pt-24 pb-20">
          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-3 py-1 text-xs text-muted-foreground mb-8">
              <Sparkles className="h-3 w-3" />
              AI-powered talent intelligence
            </div>
            <h1 className="font-serif text-6xl md:text-7xl font-medium leading-[1.02] tracking-tight">
              Hire for <em className="text-accent not-italic">proof</em>,<br />not paper.
            </h1>
            <p className="mt-8 text-lg text-muted-foreground max-w-2xl leading-relaxed">
              Project DNA reads a student's actual work — GitHub commits, hackathon wins,
              shipped projects, certifications — and synthesizes a verifiable Talent DNA score
              that resumes can't fake.
            </p>
            <div className="mt-10 flex flex-wrap gap-3">
              <Link
                to="/auth"
                className="inline-flex items-center gap-2 rounded-md bg-primary px-6 py-3 text-sm font-medium text-primary-foreground hover:bg-primary/90 transition"
              >
                Build your DNA
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/auth"
                className="inline-flex items-center gap-2 rounded-md border border-border px-6 py-3 text-sm font-medium hover:bg-secondary transition"
              >
                I'm a recruiter
              </Link>
            </div>
          </div>
        </section>

        <section id="scores" className="border-y border-border/60 bg-card/50">
          <div className="mx-auto grid max-w-6xl grid-cols-2 md:grid-cols-4 divide-x divide-border/60">
            {[
              { label: "Talent DNA", value: "94" },
              { label: "Employability", value: "88" },
              { label: "GitHub Signal", value: "76" },
              { label: "Authenticity", value: "97" },
            ].map((s) => (
              <div key={s.label} className="px-6 py-10 text-center">
                <div className="font-serif text-5xl font-medium text-primary">{s.value}</div>
                <div className="mt-2 text-xs uppercase tracking-widest text-muted-foreground">{s.label}</div>
              </div>
            ))}
          </div>
        </section>

        <section id="how" className="mx-auto max-w-6xl px-6 py-24">
          <h2 className="font-serif text-4xl md:text-5xl font-medium max-w-2xl">
            Four signals.<br />One verifiable score.
          </h2>
          <div className="mt-16 grid gap-10 md:grid-cols-2 lg:grid-cols-4">
            {[
              { icon: GitBranch, title: "GitHub Forensics", body: "Commit cadence, language depth, originality vs. forks, project complexity." },
              { icon: Trophy, title: "Hackathon Impact", body: "Team roles, awards earned, and innovation score across events." },
              { icon: Brain, title: "Skill Confidence", body: "Triangulated from projects, repos, and certifications — not self-claims." },
              { icon: Sparkles, title: "Career Match", body: "Personalized role-fit and a learning roadmap to close the gap." },
            ].map((f) => (
              <div key={f.title}>
                <f.icon className="h-5 w-5 text-accent" />
                <h3 className="font-serif text-xl mt-4 font-semibold">{f.title}</h3>
                <p className="mt-2 text-sm text-muted-foreground leading-relaxed">{f.body}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="border-t border-border/60">
          <div className="mx-auto max-w-6xl px-6 py-20 text-center">
            <h2 className="font-serif text-4xl md:text-5xl font-medium">Your work, decoded.</h2>
            <p className="mt-4 text-muted-foreground max-w-xl mx-auto">
              Sign up and connect your profile. We'll do the rest.
            </p>
            <Link
              to="/auth"
              className="mt-8 inline-flex items-center gap-2 rounded-md bg-primary px-6 py-3 text-sm font-medium text-primary-foreground hover:bg-primary/90 transition"
            >
              Get started <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </section>
      </main>

      <footer className="border-t border-border/60">
        <div className="mx-auto max-w-6xl px-6 py-8 text-xs text-muted-foreground flex justify-between">
          <span>© 2026 Project DNA</span>
          <span className="font-mono">v0.1 · hybrid stack</span>
        </div>
      </footer>
    </div>
  );
}

import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { GitBranch, Trophy, Award, FolderGit2, Sparkles } from "lucide-react";
import {
  RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar, ResponsiveContainer,
  BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid,
} from "recharts";

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => ({ meta: [{ title: "Dashboard — Project DNA" }] }),
  component: Dashboard,
});

function Dashboard() {
  const { data, isLoading } = useQuery({
    queryKey: ["dashboard"],
    queryFn: async () => {
      const { data: u } = await supabase.auth.getUser();
      if (!u.user) throw new Error("no user");
      const uid = u.user.id;
      const [profile, projects, skills, hackathons, certs] = await Promise.all([
        supabase.from("profiles").select("*").eq("id", uid).maybeSingle(),
        supabase.from("projects").select("*").eq("user_id", uid),
        supabase.from("skills").select("*").eq("user_id", uid),
        supabase.from("hackathons").select("*").eq("user_id", uid),
        supabase.from("certifications").select("*").eq("user_id", uid),
      ]);
      return {
        profile: profile.data,
        projects: projects.data ?? [],
        skills: skills.data ?? [],
        hackathons: hackathons.data ?? [],
        certs: certs.data ?? [],
      };
    },
  });

  if (isLoading || !data) {
    return <div className="p-10 text-muted-foreground">Loading your DNA…</div>;
  }

  const { profile, projects, skills, hackathons, certs } = data;

  // Compute simulated scores from data
  const projectScore = Math.min(100, projects.length * 12 + 30);
  const hackScore = Math.min(100, hackathons.length * 20 + (hackathons.filter((h) => h.award).length * 10));
  const skillScore = Math.min(100, skills.length * 8 + 20);
  const certScore = Math.min(100, certs.length * 15 + 25);
  const githubScore = profile?.github_score ?? Math.round((projectScore + skillScore) / 2);
  const dnaScore = Math.round((projectScore + hackScore + skillScore + certScore + githubScore) / 5);

  const radarData = [
    { dim: "Projects", v: projectScore },
    { dim: "Hackathons", v: hackScore },
    { dim: "Skills", v: skillScore },
    { dim: "GitHub", v: githubScore },
    { dim: "Certs", v: certScore },
    { dim: "Leadership", v: Math.min(100, hackathons.filter((h) => /lead|captain/i.test(h.team_role ?? "")).length * 30 + 40) },
  ];

  const topSkills = [...skills].sort((a, b) => b.confidence - a.confidence).slice(0, 8);

  return (
    <div className="p-10 max-w-7xl mx-auto">
      <header className="mb-10">
        <p className="text-xs uppercase tracking-widest text-muted-foreground">
          {profile?.headline || "Your talent intelligence"}
        </p>
        <h1 className="font-serif text-4xl font-medium mt-2">
          {profile?.full_name ? `${profile.full_name.split(" ")[0]}'s DNA` : "Your DNA"}
        </h1>
      </header>

      <div className="grid gap-4 md:grid-cols-4 mb-10">
        <ScoreCard label="Talent DNA" value={dnaScore} accent />
        <ScoreCard label="Employability" value={Math.round((githubScore + projectScore + skillScore) / 3)} />
        <ScoreCard label="GitHub Signal" value={githubScore} />
        <ScoreCard label="Authenticity" value={profile?.authenticity_score || 92} />
      </div>

      <div className="grid gap-6 lg:grid-cols-3 mb-10">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="font-serif text-xl">DNA Radar</CardTitle>
          </CardHeader>
          <CardContent className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart data={radarData}>
                <PolarGrid stroke="oklch(0.9 0.01 80)" />
                <PolarAngleAxis dataKey="dim" tick={{ fontSize: 12, fill: "oklch(0.4 0.02 70)" }} />
                <PolarRadiusAxis domain={[0, 100]} tick={false} axisLine={false} />
                <Radar dataKey="v" stroke="oklch(0.32 0.06 155)" fill="oklch(0.32 0.06 155)" fillOpacity={0.25} />
              </RadarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="font-serif text-xl">Top Skills</CardTitle>
          </CardHeader>
          <CardContent className="h-80">
            {topSkills.length === 0 ? (
              <p className="text-sm text-muted-foreground">Add skills from your Profile to see them here.</p>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={topSkills} layout="vertical" margin={{ left: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="oklch(0.93 0.01 80)" horizontal={false} />
                  <XAxis type="number" domain={[0, 100]} hide />
                  <YAxis type="category" dataKey="name" tick={{ fontSize: 12 }} width={80} axisLine={false} tickLine={false} />
                  <Tooltip cursor={{ fill: "oklch(0.95 0.01 80)" }} />
                  <Bar dataKey="confidence" fill="oklch(0.72 0.14 55)" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 md:grid-cols-4">
        <StatTile icon={FolderGit2} label="Projects" value={projects.length} />
        <StatTile icon={Trophy} label="Hackathons" value={hackathons.length} />
        <StatTile icon={Award} label="Certifications" value={certs.length} />
        <StatTile icon={GitBranch} label="Skills tracked" value={skills.length} />
      </div>

      <Card className="mt-10">
        <CardHeader>
          <CardTitle className="font-serif text-xl flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-accent" /> Career Roadmap
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground mb-4">
            Based on your DNA, here are recommended next moves.
          </p>
          <ol className="space-y-3 text-sm">
            {generateRoadmap(profile?.target_role, skillScore, projectScore).map((step, i) => (
              <li key={i} className="flex gap-3">
                <span className="font-mono text-xs text-accent mt-0.5">{String(i + 1).padStart(2, "0")}</span>
                <span>{step}</span>
              </li>
            ))}
          </ol>
        </CardContent>
      </Card>
    </div>
  );
}

function ScoreCard({ label, value, accent }: { label: string; value: number; accent?: boolean }) {
  return (
    <div className={`rounded-xl border p-6 ${accent ? "bg-primary text-primary-foreground border-primary" : "bg-card border-border"}`}>
      <div className="text-xs uppercase tracking-widest opacity-70">{label}</div>
      <div className="font-serif text-5xl font-medium mt-3">{value}</div>
      <div className="mt-3 h-1 rounded-full bg-foreground/10 overflow-hidden">
        <div className={`h-full ${accent ? "bg-accent" : "bg-primary"}`} style={{ width: `${value}%` }} />
      </div>
    </div>
  );
}

function StatTile({ icon: Icon, label, value }: { icon: typeof GitBranch; label: string; value: number }) {
  return (
    <div className="rounded-xl border border-border bg-card p-5 flex items-center gap-4">
      <div className="h-10 w-10 rounded-md bg-secondary grid place-items-center text-primary">
        <Icon className="h-5 w-5" />
      </div>
      <div>
        <div className="text-2xl font-serif">{value}</div>
        <div className="text-xs uppercase tracking-wider text-muted-foreground">{label}</div>
      </div>
    </div>
  );
}

function generateRoadmap(targetRole: string | null | undefined, skillScore: number, projectScore: number) {
  const role = targetRole || "Software Engineer";
  const steps: string[] = [];
  if (projectScore < 60) steps.push(`Ship 2 polished projects relevant to ${role} — focus on depth over breadth.`);
  if (skillScore < 70) steps.push("Add 3-5 verifiable skills with certifications or repo links.");
  steps.push(`Contribute to one open-source project tagged for ${role.toLowerCase()}.`);
  steps.push("Enter a hackathon this quarter and aim for a team-lead role.");
  steps.push("Refresh your GitHub README and pin your strongest 6 repos.");
  return steps;
}

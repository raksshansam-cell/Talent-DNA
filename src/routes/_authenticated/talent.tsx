import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/client";
import React, { useState, useMemo } from "react";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Search, MapPin, Github } from "lucide-react";

export const Route = createFileRoute("/_authenticated/talent")({
  head: () => ({ meta: [{ title: "Talent Search — Project DNA" }] }),
  component: TalentSearch,
});

function TalentSearch() {
  const [q, setQ] = useState("");
  const { data: profiles = [], isLoading } = useQuery({
    queryKey: ["all-profiles"],
    queryFn: async () => {
      const { data } = await supabase
        .from("profiles")
        .select("id, full_name, headline, location, github_username, target_role, talent_dna_score, employability_score, authenticity_score");
      const ids = (data ?? []).map((p) => p.id);
      if (ids.length === 0) return [];
      const [{ data: skills }, { data: projects }] = await Promise.all([
        supabase.from("skills").select("user_id, name, confidence").in("user_id", ids),
        supabase.from("projects").select("user_id, title").in("user_id", ids),
      ]);
      return (data ?? []).map((p) => ({
        ...p,
        skills: (skills ?? []).filter((s) => s.user_id === p.id),
        projects: (projects ?? []).filter((pr) => pr.user_id === p.id),
      }));
    },
  });

  const filtered = useMemo(() => {
    const needle = q.toLowerCase().trim();
    if (!needle) return profiles;
    return profiles.filter((p) => {
      const blob = [p.full_name, p.headline, p.target_role, p.location, ...(p.skills.map((s) => s.name))].join(" ").toLowerCase();
      return blob.includes(needle);
    });
  }, [profiles, q]);

  return (
    <div className="p-10 max-w-7xl mx-auto">
      <header className="mb-8">
        <h1 className="font-serif text-4xl font-medium">Talent Search</h1>
        <p className="text-muted-foreground mt-1">Find candidates by skill, role, or location — ranked by DNA score.</p>
      </header>

      <div className="relative mb-6">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          value={q}
          onChange={(e: React.ChangeEvent<HTMLInputElement>) => setQ(e.target.value)}
          placeholder="Search: React, Bangalore, ML Engineer…"
          className="pl-10 h-12"
        />
      </div>

      {isLoading && <p className="text-muted-foreground">Loading…</p>}

      <div className="grid gap-4">
        {filtered.map((p) => {
          const dna = p.talent_dna_score || Math.min(100, p.skills.length * 6 + p.projects.length * 10 + 30);
          return (
            <Card key={p.id} className="p-6 flex flex-col md:flex-row md:items-center gap-6">
              <div className="flex-1">
                <div className="font-serif text-xl font-medium">{p.full_name || "Anonymous"}</div>
                <div className="text-sm text-muted-foreground">{p.headline || p.target_role}</div>
                <div className="mt-2 flex flex-wrap gap-3 text-xs text-muted-foreground">
                  {p.location && <span className="flex items-center gap-1"><MapPin className="h-3 w-3" /> {p.location}</span>}
                  {p.github_username && <span className="flex items-center gap-1"><Github className="h-3 w-3" /> {p.github_username}</span>}
                  <span>{p.projects.length} projects</span>
                </div>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {p.skills.slice(0, 6).map((s) => (
                    <span key={s.name} className="rounded-full bg-secondary px-2.5 py-0.5 text-xs">{s.name}</span>
                  ))}
                </div>
              </div>
              <div className="flex gap-6 md:border-l md:border-border md:pl-6">
                <ScoreMini label="DNA" value={dna} highlight />
                <ScoreMini label="Employ." value={p.employability_score || Math.round(dna * 0.9)} />
                <ScoreMini label="Auth." value={p.authenticity_score || 90} />
              </div>
            </Card>
          );
        })}
        {!isLoading && filtered.length === 0 && (
          <p className="text-muted-foreground text-center py-12">No talents match. Try a different query.</p>
        )}
      </div>
    </div>
  );
}

function ScoreMini({ label, value, highlight }: { label: string; value: number; highlight?: boolean }) {
  return (
    <div className="text-center">
      <div className={`font-serif text-3xl ${highlight ? "text-primary" : ""}`}>{value}</div>
      <div className="text-[10px] uppercase tracking-widest text-muted-foreground mt-1">{label}</div>
    </div>
  );
}

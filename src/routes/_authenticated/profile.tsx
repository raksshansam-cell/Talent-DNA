import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/client";
import React, { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { Plus, Trash2 } from "lucide-react";

export const Route = createFileRoute("/_authenticated/profile")({
  head: () => ({ meta: [{ title: "Profile — Project DNA" }] }),
  component: ProfilePage,
});

function ProfilePage() {
  const qc = useQueryClient();
  const { data: uid } = useQuery({
    queryKey: ["uid"],
    queryFn: async () => (await supabase.auth.getUser()).data.user?.id ?? null,
  });

  const { data: profile } = useQuery({
    queryKey: ["profile", uid],
    enabled: !!uid,
    queryFn: async () => {
      const { data } = await supabase.from("profiles").select("*").eq("id", uid!).maybeSingle();
      return data;
    },
  });

  const [form, setForm] = useState({
    full_name: "", headline: "", bio: "", github_username: "", linkedin_url: "", location: "", target_role: "",
  });
  useEffect(() => {
    if (profile) {
      setForm({
        full_name: profile.full_name ?? "",
        headline: profile.headline ?? "",
        bio: profile.bio ?? "",
        github_username: profile.github_username ?? "",
        linkedin_url: profile.linkedin_url ?? "",
        location: profile.location ?? "",
        target_role: profile.target_role ?? "",
      });
    }
  }, [profile]);

  const saveProfile = useMutation({
    mutationFn: async () => {
      if (!uid) return;
      const { error } = await supabase.from("profiles").upsert({ id: uid, ...form });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Profile saved");
      qc.invalidateQueries({ queryKey: ["profile"] });
      qc.invalidateQueries({ queryKey: ["dashboard"] });
    },
    onError: (e) => toast.error((e as Error).message),
  });

  return (
    <div className="p-10 max-w-5xl mx-auto space-y-8">
      <header>
        <h1 className="font-serif text-4xl font-medium">Your Profile</h1>
        <p className="text-muted-foreground text-sm mt-1">The signals that compose your DNA.</p>
      </header>

      <Card>
        <CardHeader><CardTitle className="font-serif">Basics</CardTitle></CardHeader>
        <CardContent className="grid gap-4 md:grid-cols-2">
          <Field label="Full name"><Input value={form.full_name} onChange={(e: React.ChangeEvent<HTMLInputElement>) => setForm({ ...form, full_name: e.target.value })} /></Field>
          <Field label="Location"><Input value={form.location} onChange={(e: React.ChangeEvent<HTMLInputElement>) => setForm({ ...form, location: e.target.value })} /></Field>
          <Field label="Headline" className="md:col-span-2"><Input placeholder="ML student · open-source contributor" value={form.headline} onChange={(e: React.ChangeEvent<HTMLInputElement>) => setForm({ ...form, headline: e.target.value })} /></Field>
          <Field label="Target role"><Input placeholder="Frontend Engineer" value={form.target_role} onChange={(e: React.ChangeEvent<HTMLInputElement>) => setForm({ ...form, target_role: e.target.value })} /></Field>
          <Field label="GitHub username"><Input value={form.github_username} onChange={(e: React.ChangeEvent<HTMLInputElement>) => setForm({ ...form, github_username: e.target.value })} /></Field>
          <Field label="LinkedIn URL" className="md:col-span-2"><Input value={form.linkedin_url} onChange={(e: React.ChangeEvent<HTMLInputElement>) => setForm({ ...form, linkedin_url: e.target.value })} /></Field>
          <Field label="Bio" className="md:col-span-2"><Textarea rows={4} value={form.bio} onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => setForm({ ...form, bio: e.target.value })} /></Field>
          <div className="md:col-span-2">
            <Button onClick={() => saveProfile.mutate()} disabled={saveProfile.isPending}>
              {saveProfile.isPending ? "Saving…" : "Save profile"}
            </Button>
          </div>
        </CardContent>
      </Card>

      {uid && <ProjectsSection uid={uid} />}
      {uid && <SkillsSection uid={uid} />}
      {uid && <HackathonsSection uid={uid} />}
      {uid && <CertsSection uid={uid} />}
    </div>
  );
}

function Field({ label, children, className }: { label: string; children: React.ReactNode; className?: string }) {
  return (
    <div className={className}>
      <Label className="text-xs uppercase tracking-wider text-muted-foreground">{label}</Label>
      <div className="mt-1.5">{children}</div>
    </div>
  );
}

function ProjectsSection({ uid }: { uid: string }) {
  const qc = useQueryClient();
  const { data: items = [] } = useQuery({
    queryKey: ["projects", uid],
    queryFn: async () => (await supabase.from("projects").select("*").eq("user_id", uid).order("created_at", { ascending: false })).data ?? [],
  });
  const [f, setF] = useState({ title: "", description: "", repo_url: "", live_url: "", tech_stack: "" });
  const add = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("projects").insert({
        user_id: uid, title: f.title, description: f.description, repo_url: f.repo_url || null,
        live_url: f.live_url || null, tech_stack: f.tech_stack.split(",").map((s) => s.trim()).filter(Boolean),
      });
      if (error) throw error;
    },
    onSuccess: () => {
      setF({ title: "", description: "", repo_url: "", live_url: "", tech_stack: "" });
      qc.invalidateQueries({ queryKey: ["projects"] });
      qc.invalidateQueries({ queryKey: ["dashboard"] });
      toast.success("Project added");
    },
  });
  const remove = useMutation({
    mutationFn: async (id: string) => { await supabase.from("projects").delete().eq("id", id); },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["projects"] }); qc.invalidateQueries({ queryKey: ["dashboard"] }); },
  });

  return (
    <Card>
      <CardHeader><CardTitle className="font-serif">Projects</CardTitle></CardHeader>
      <CardContent className="space-y-3">
        {items.map((p) => (
          <div key={p.id} className="flex items-start justify-between gap-4 border-b border-border/60 pb-3">
            <div>
              <div className="font-medium">{p.title}</div>
              <div className="text-sm text-muted-foreground">{p.description}</div>
              <div className="mt-1 text-xs font-mono text-accent">{p.tech_stack?.join(" · ")}</div>
            </div>
            <button onClick={() => remove.mutate(p.id)} className="text-muted-foreground hover:text-destructive"><Trash2 className="h-4 w-4" /></button>
          </div>
        ))}
        <div className="grid gap-2 md:grid-cols-2 pt-2">
          <Input placeholder="Title" value={f.title} onChange={(e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, title: e.target.value })} />
          <Input placeholder="Tech (comma-separated)" value={f.tech_stack} onChange={(e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, tech_stack: e.target.value })} />
          <Input placeholder="Repo URL" value={f.repo_url} onChange={(e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, repo_url: e.target.value })} />
          <Input placeholder="Live URL" value={f.live_url} onChange={(e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, live_url: e.target.value })} />
          <Textarea placeholder="Description" rows={2} className="md:col-span-2" value={f.description} onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => setF({ ...f, description: e.target.value })} />
          <Button onClick={() => add.mutate()} disabled={!f.title || add.isPending} variant="secondary" className="md:col-span-2">
            <Plus className="h-4 w-4" /> Add project
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

function SkillsSection({ uid }: { uid: string }) {
  const qc = useQueryClient();
  const { data: items = [] } = useQuery({
    queryKey: ["skills", uid],
    queryFn: async () => (await supabase.from("skills").select("*").eq("user_id", uid)).data ?? [],
  });
  const [f, setF] = useState({ name: "", category: "language", confidence: 70 });
  const add = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("skills").insert({ user_id: uid, ...f });
      if (error) throw error;
    },
    onSuccess: () => { setF({ name: "", category: "language", confidence: 70 }); qc.invalidateQueries({ queryKey: ["skills"] }); qc.invalidateQueries({ queryKey: ["dashboard"] }); },
  });
  const remove = useMutation({
    mutationFn: async (id: string) => { await supabase.from("skills").delete().eq("id", id); },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["skills"] }); qc.invalidateQueries({ queryKey: ["dashboard"] }); },
  });

  return (
    <Card>
      <CardHeader><CardTitle className="font-serif">Skills</CardTitle></CardHeader>
      <CardContent>
        <div className="flex flex-wrap gap-2 mb-4">
          {items.map((s) => (
            <span key={s.id} className="group inline-flex items-center gap-2 rounded-full bg-secondary px-3 py-1 text-sm">
              {s.name} <span className="text-xs text-muted-foreground">{s.confidence}</span>
              <button onClick={() => remove.mutate(s.id)} className="opacity-0 group-hover:opacity-100"><Trash2 className="h-3 w-3" /></button>
            </span>
          ))}
          {items.length === 0 && <p className="text-sm text-muted-foreground">No skills yet.</p>}
        </div>
        <div className="grid gap-2 md:grid-cols-4">
          <Input placeholder="Skill name" value={f.name} onChange={(e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, name: e.target.value })} />
          <Input placeholder="Category" value={f.category} onChange={(e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, category: e.target.value })} />
          <Input type="number" min={0} max={100} value={f.confidence} onChange={(e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, confidence: Number(e.target.value) })} />
          <Button onClick={() => add.mutate()} disabled={!f.name} variant="secondary"><Plus className="h-4 w-4" /> Add</Button>
        </div>
      </CardContent>
    </Card>
  );
}

function HackathonsSection({ uid }: { uid: string }) {
  const qc = useQueryClient();
  const { data: items = [] } = useQuery({
    queryKey: ["hackathons", uid],
    queryFn: async () => (await supabase.from("hackathons").select("*").eq("user_id", uid)).data ?? [],
  });
  const [f, setF] = useState({ name: "", year: 2025, team_role: "", award: "" });
  const add = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("hackathons").insert({ user_id: uid, ...f });
      if (error) throw error;
    },
    onSuccess: () => { setF({ name: "", year: 2025, team_role: "", award: "" }); qc.invalidateQueries({ queryKey: ["hackathons"] }); qc.invalidateQueries({ queryKey: ["dashboard"] }); },
  });
  const remove = useMutation({
    mutationFn: async (id: string) => { await supabase.from("hackathons").delete().eq("id", id); },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["hackathons"] }); qc.invalidateQueries({ queryKey: ["dashboard"] }); },
  });

  return (
    <Card>
      <CardHeader><CardTitle className="font-serif">Hackathons</CardTitle></CardHeader>
      <CardContent className="space-y-2">
        {items.map((h) => (
          <div key={h.id} className="flex items-center justify-between border-b border-border/60 py-2">
            <div className="text-sm">
              <span className="font-medium">{h.name}</span>
              <span className="text-muted-foreground"> · {h.year} · {h.team_role}</span>
              {h.award && <span className="ml-2 text-accent font-mono text-xs">{h.award}</span>}
            </div>
            <button onClick={() => remove.mutate(h.id)} className="text-muted-foreground hover:text-destructive"><Trash2 className="h-4 w-4" /></button>
          </div>
        ))}
        <div className="grid gap-2 md:grid-cols-5 pt-2">
          <Input placeholder="Name" value={f.name} onChange={(e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, name: e.target.value })} className="md:col-span-2" />
          <Input type="number" placeholder="Year" value={f.year} onChange={(e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, year: Number(e.target.value) })} />
          <Input placeholder="Role" value={f.team_role} onChange={(e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, team_role: e.target.value })} />
          <Input placeholder="Award (optional)" value={f.award} onChange={(e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, award: e.target.value })} />
          <Button onClick={() => add.mutate()} disabled={!f.name} variant="secondary" className="md:col-span-5"><Plus className="h-4 w-4" /> Add hackathon</Button>
        </div>
      </CardContent>
    </Card>
  );
}

function CertsSection({ uid }: { uid: string }) {
  const qc = useQueryClient();
  const { data: items = [] } = useQuery({
    queryKey: ["certs", uid],
    queryFn: async () => (await supabase.from("certifications").select("*").eq("user_id", uid)).data ?? [],
  });
  const [f, setF] = useState({ name: "", issuer: "", credential_url: "" });
  const add = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("certifications").insert({ user_id: uid, ...f });
      if (error) throw error;
    },
    onSuccess: () => { setF({ name: "", issuer: "", credential_url: "" }); qc.invalidateQueries({ queryKey: ["certs"] }); qc.invalidateQueries({ queryKey: ["dashboard"] }); },
  });
  const remove = useMutation({
    mutationFn: async (id: string) => { await supabase.from("certifications").delete().eq("id", id); },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["certs"] }); qc.invalidateQueries({ queryKey: ["dashboard"] }); },
  });

  return (
    <Card>
      <CardHeader><CardTitle className="font-serif">Certifications</CardTitle></CardHeader>
      <CardContent className="space-y-2">
        {items.map((c) => (
          <div key={c.id} className="flex items-center justify-between border-b border-border/60 py-2 text-sm">
            <div>
              <span className="font-medium">{c.name}</span>
              <span className="text-muted-foreground"> · {c.issuer}</span>
            </div>
            <button onClick={() => remove.mutate(c.id)} className="text-muted-foreground hover:text-destructive"><Trash2 className="h-4 w-4" /></button>
          </div>
        ))}
        <div className="grid gap-2 md:grid-cols-4 pt-2">
          <Input placeholder="Name" value={f.name} onChange={(e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, name: e.target.value })} />
          <Input placeholder="Issuer" value={f.issuer} onChange={(e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, issuer: e.target.value })} />
          <Input placeholder="Credential URL" value={f.credential_url} onChange={(e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, credential_url: e.target.value })} />
          <Button onClick={() => add.mutate()} disabled={!f.name} variant="secondary"><Plus className="h-4 w-4" /> Add</Button>
        </div>
      </CardContent>
    </Card>
  );
}

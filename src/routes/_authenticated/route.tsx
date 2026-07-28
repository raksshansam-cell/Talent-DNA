import { createFileRoute, Outlet, redirect, Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { supabase } from "@/integrations/client";
import { useEffect, useState } from "react";
import { LayoutDashboard, User, Search, LogOut } from "lucide-react";

export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async () => {
    const { data, error } = await supabase.auth.getUser();
    if (error || !data.user) throw redirect({ to: "/auth" });
    return { user: data.user };
  },
  component: AuthedShell,
});

function AuthedShell() {
  const navigate = useNavigate();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const [role, setRole] = useState<string | null>(null);
  const [name, setName] = useState<string>("");

  useEffect(() => {
    (async () => {
      const { data: u } = await supabase.auth.getUser();
      if (!u.user) return;
      const [{ data: roles }, { data: prof }] = await Promise.all([
        supabase.from("user_roles").select("role").eq("user_id", u.user.id).limit(1).maybeSingle(),
        supabase.from("profiles").select("full_name").eq("id", u.user.id).maybeSingle(),
      ]);
      setRole(roles?.role ?? "student");
      setName(prof?.full_name ?? u.user.email ?? "");
    })();
  }, []);

  async function signOut() {
    await supabase.auth.signOut();
    navigate({ to: "/auth", replace: true });
  }

  const nav = [
    { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
    { to: "/profile", label: "Profile", icon: User },
    { to: "/talent", label: "Talent search", icon: Search },
  ];

  return (
    <div className="min-h-screen bg-background flex">
      <aside className="w-60 border-r border-border/60 bg-sidebar p-5 flex flex-col">
        <Link to="/" className="flex items-center gap-2 mb-10">
          <div className="h-7 w-7 rounded-md bg-primary text-primary-foreground grid place-items-center text-xs font-bold font-mono">D</div>
          <span className="font-serif text-lg font-semibold">Project DNA</span>
        </Link>
        <nav className="flex-1 space-y-1">
          {nav.map((n) => {
            const active = pathname === n.to;
            return (
              <Link
                key={n.to}
                to={n.to}
                className={`flex items-center gap-3 rounded-md px-3 py-2 text-sm transition ${active ? "bg-primary/10 text-primary font-medium" : "text-muted-foreground hover:bg-secondary hover:text-foreground"
                  }`}
              >
                <n.icon className="h-4 w-4" />
                {n.label}
              </Link>
            );
          })}
        </nav>
        <div className="border-t border-border/60 pt-4 mt-4">
          <div className="px-3 py-2">
            <div className="text-sm font-medium truncate">{name}</div>
            <div className="text-xs text-muted-foreground uppercase tracking-wider mt-0.5">{role}</div>
          </div>
          <button
            onClick={signOut}
            className="w-full flex items-center gap-3 rounded-md px-3 py-2 text-sm text-muted-foreground hover:bg-secondary hover:text-foreground transition"
          >
            <LogOut className="h-4 w-4" /> Sign out
          </button>
        </div>
      </aside>
      <main className="flex-1 overflow-y-auto">
        <Outlet />
      </main>
    </div>
  );
}

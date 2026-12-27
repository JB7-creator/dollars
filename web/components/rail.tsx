"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard, Target, MessageSquare, Activity, Brain, Users, NotebookPen, GraduationCap, UserCog,
  FolderKanban, Swords, Compass, LogOut, Landmark, Mic,
} from "lucide-react";
import { useEffect, useState } from "react";
import { Avatar } from "@/components/avatar";
import { cn } from "@/lib/utils";

const NAV = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard },
  { href: "/goals", label: "Goals", icon: Target },
  { href: "/skills", label: "Skills & URLs", icon: Compass, badge: "10H" },
  { href: "/board", label: "Intelligence Board", icon: Landmark },
  { href: "/chat", label: "Board Room", icon: MessageSquare },
  { href: "/chat?mode=war-room", label: "Scenario War Room", icon: Swords, badge: "1%" },
  { href: "/vault", label: "The Vault", icon: Mic },
  { href: "/study", label: "Study & Focus", icon: GraduationCap },
  { href: "/projects", label: "Projects", icon: FolderKanban },
  { href: "/pipeline", label: "Pipeline", icon: Activity },
  { href: "/memory", label: "Memory", icon: Brain },
  { href: "/people", label: "Advisors", icon: Users },
  { href: "/journal", label: "Journal", icon: NotebookPen },
  { href: "/profile", label: "Profile", icon: UserCog },
];

export function Rail() {
  const pathname = usePathname();
  const router = useRouter();
  const [me, setMe] = useState<{ name: string; avatar_url: string } | null>(null);

  useEffect(() => {
    fetch("/api/profile", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => {
        const p = d.profile ?? {};
        setMe({ name: p.name ?? "", avatar_url: p.avatar_url ?? "" });
      })
      .catch(() => {});
  }, [pathname]);

  async function signOut() {
    await fetch("/auth/signout", { method: "POST" }).catch(() => {});
    router.replace("/login");
    router.refresh();
  }

  return (
    <aside className="flex w-[220px] shrink-0 flex-col border-r border-white/10 bg-ink">
      <div className="flex items-center gap-2.5 px-5 py-5">
        <Avatar url={me?.avatar_url || undefined} name={me?.name || "B"} size={34} />
        <div className="min-w-0">
          <div className="truncate font-display text-sm font-semibold tracking-wide text-white">
            {me?.name || "DOLAS"}
          </div>
          <div className="flex items-center gap-1.5 text-[9px] uppercase tracking-[.16em] text-deepblue-soft">
            <span>1% OS</span>
            <span className="h-1 w-1 rounded-full bg-gold" />
            <span className="text-white/35">Board</span>
          </div>
        </div>
      </div>
      <div className="gold-deepblue-rule mx-5" />
      <nav className="mt-4 flex-1 space-y-1 px-3 overflow-y-auto">
        {NAV.map((item) => {
          const active = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href.split("?")[0]) && (item.href.includes("?") ? pathname === "/chat" : true);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex items-center justify-between rounded-xl px-3 py-2 text-[13px] transition",
                active && !item.badge
                  ? "bg-gold/12 font-medium text-gold"
                  : active && item.badge
                  ? "border border-deepblue/40 bg-deepblue/20 font-medium text-deepblue-soft"
                  : "text-white/55 hover:bg-white/[.04] hover:text-white/85",
              )}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <Icon className={cn("h-4 w-4 shrink-0", item.badge ? "text-deepblue-soft" : "")} />
                <span className="truncate">{item.label}</span>
              </div>
              {item.badge ? (
                <span className="rounded bg-deepblue/40 px-1.5 py-0.5 text-[9px] font-bold text-deepblue-soft">
                  {item.badge}
                </span>
              ) : null}
            </Link>
          );
        })}
      </nav>
      <div className="px-5 pb-2 pt-1">
        <button
          onClick={signOut}
          className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-[12px] text-white/40 transition hover:bg-white/[.04] hover:text-white/75"
        >
          <LogOut className="h-3.5 w-3.5" />
          Sign out
        </button>
      </div>
      <div className="px-5 py-4 text-[10px] leading-relaxed text-white/25">
        One brain. Seven lenses.
        <br />
        Every answer names its method.
      </div>
    </aside>
  );
}

export function TopBar({
  title,
  kicker,
  right,
}: {
  title: string;
  kicker?: string;
  right?: React.ReactNode;
}) {
  return (
    <header className="flex items-center justify-between border-b border-white/10 bg-ink/80 px-6 py-4 backdrop-blur">
      <div>
        {kicker ? <div className="kicker">{kicker}</div> : null}
        <h1 className="headline text-lg">{title}</h1>
      </div>
      {right}
    </header>
  );
}

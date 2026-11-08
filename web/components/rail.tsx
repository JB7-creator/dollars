"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard, MessageSquare, Activity, Brain, Users, NotebookPen, GraduationCap, UserCog,
  FolderKanban,
} from "lucide-react";
import { useEffect, useState } from "react";
import { Avatar } from "@/components/avatar";
import { cn } from "@/lib/utils";

const NAV = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard },
  { href: "/chat", label: "Board Room", icon: MessageSquare },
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

  return (
    <aside className="flex w-[220px] shrink-0 flex-col border-r border-white/10 bg-ink">
      <div className="flex items-center gap-2.5 px-5 py-5">
        <Avatar url={me?.avatar_url || undefined} name={me?.name || "B"} size={34} />
        <div className="min-w-0">
          <div className="truncate font-display text-sm font-semibold tracking-wide text-white">
            {me?.name || "BOSS"}
          </div>
          <div className="text-[10px] uppercase tracking-[.16em] text-white/35">Board Room</div>
        </div>
      </div>
      <div className="gold-rule mx-5" />
      <nav className="mt-4 flex-1 space-y-1 px-3 overflow-y-auto">
        {NAV.map((item) => {
          const active = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex items-center gap-2.5 rounded-xl px-3 py-2 text-[13px] transition",
                active
                  ? "bg-gold/12 font-medium text-gold"
                  : "text-white/55 hover:bg-white/[.04] hover:text-white/85",
              )}
            >
              <Icon className="h-4 w-4" />
              {item.label}
            </Link>
          );
        })}
      </nav>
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

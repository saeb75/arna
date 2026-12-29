"use client";

import { Activity, AudioLines, Bell, FileAudio, Filter, BookOpen, CalendarCheck, Drama, GraduationCap, LayoutDashboard, MessagesSquare, PersonStanding, Users } from "lucide-react";
import { BrandMark } from "@/components/shared/BrandMark";
import { SidebarNavItem } from "@/components/shared/SidebarNavItem";
import { ThemeSwitcher } from "@/components/shared/ThemeSwitcher";
import { UserMenu } from "@/components/shared/UserMenu";

/** Overview kökte ("/") — yalnız TAM eşleşmede aktif, yoksa her sayfada yanardı */
const NAV = [
  { href: "/", label: "Overview", icon: LayoutDashboard, exact: true },
  { href: "/lessons", label: "Lessons", icon: BookOpen },
  { href: "/roleplays", label: "Roleplays", icon: Drama },
  { href: "/tutors", label: "Tutors", icon: GraduationCap },
  { href: "/users", label: "Users", icon: Users },
  { href: "/sessions", label: "Sessions", icon: MessagesSquare },
  { href: "/push", label: "Push", icon: Bell },
  { href: "/audio-cache", label: "Audio cache", icon: FileAudio },
];

/** Kullanıcı yolculuğu: nerede kaybediyoruz, geri geliyorlar mı, ne oldu */
const ANALYTICS_NAV = [
  { href: "/funnel", label: "Funnel", icon: Filter },
  { href: "/retention", label: "Retention", icon: CalendarCheck },
  { href: "/events", label: "Events", icon: Activity },
];

/** Ayarlar ayrı grup: avatar ve ses BİRER sayfa (tek karışık ayar sayfası yerine) */
const SETTINGS_NAV = [
  { href: "/settings/avatar", label: "Avatar", icon: PersonStanding },
  { href: "/settings/voice", label: "Voice", icon: AudioLines },
];

export function Sidebar() {
  return (
    <aside className="sticky top-0 flex h-dvh w-60 shrink-0 flex-col border-r border-border/60 bg-sidebar px-3 py-4">
      <div className="px-2 pb-6">
        <BrandMark />
      </div>
      <nav className="flex min-h-0 flex-1 flex-col gap-0.5 overflow-y-auto">
        {NAV.map((item) => (
          <SidebarNavItem key={item.href} {...item} />
        ))}
        <p className="mt-5 mb-1 px-3 text-[11px] font-medium tracking-wide text-muted-foreground uppercase">Analytics</p>
        {ANALYTICS_NAV.map((item) => (
          <SidebarNavItem key={item.href} {...item} />
        ))}
        <p className="mt-5 mb-1 px-3 text-[11px] font-medium tracking-wide text-muted-foreground uppercase">Settings</p>
        {SETTINGS_NAV.map((item) => (
          <SidebarNavItem key={item.href} {...item} />
        ))}
      </nav>
      <ThemeSwitcher />
      <UserMenu />
    </aside>
  );
}

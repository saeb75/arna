"use client";

import { StatCard } from "@/components/shared/StatCard";
import { usePushStore } from "@/stores/usePushStore";

/** Etkin cihaz/kullanıcı sayısı — "DeviceNotRegistered" ile kapananlar sayılmaz */
export function PushStatsRow() {
  const stats = usePushStore((s) => s.stats);
  return (
    <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
      <StatCard label="Active devices" value={stats?.devices ?? 0} />
      <StatCard label="Users with a device" value={stats?.users ?? 0} />
      <StatCard label="iOS" value={stats?.ios ?? 0} />
      <StatCard label="Android" value={stats?.android ?? 0} />
    </div>
  );
}

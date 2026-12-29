"use client";

import { Search } from "lucide-react";
import { FilterSelect } from "@/components/analytics/FilterSelect";
import { Input } from "@/components/ui/input";
import { EventsController } from "@/controllers/EventsController";
import { eventName } from "@/lib/eventCopy";
import { useEventsStore } from "@/stores/useEventsStore";

const DAYS = [
  { value: "7", label: "Last 7 days" },
  { value: "30", label: "Last 30 days" },
  { value: "90", label: "Last 90 days" },
  { value: "0", label: "All time" },
];

export function EventsToolbar() {
  const query = useEventsStore((s) => s.query);
  const names = useEventsStore((s) => s.data?.names);
  const picked = names?.find((n) => n.name === query.name);

  return (
    <div className="flex flex-wrap items-center gap-2">
      <div className="relative min-w-56 flex-1">
        <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input value={query.q} onChange={(e) => EventsController.setSearch(e.target.value)} placeholder="Search by name, email or user id…" className="h-7 pl-8" />
      </div>
      <FilterSelect
        label="Event"
        value={query.name}
        items={[
          { value: "all", label: "All events" },
          ...(names ?? []).map((n) => ({ value: n.name, label: `${eventName(n.name)} (${n.count})` })),
          // Aralıkta hiç olmayan ama seçili ad listeden düşmesin
          ...(query.name !== "all" && names && !picked ? [{ value: query.name, label: `${eventName(query.name)} (0)` }] : []),
        ]}
        onChange={(name) => EventsController.setQuery({ name })}
        className="w-64"
      />
      <FilterSelect label="Range" value={String(query.days)} items={DAYS} onChange={(v) => EventsController.setQuery({ days: Number(v) })} className="w-36" />
      {picked && <span className="text-xs tabular-nums text-muted-foreground">by {picked.users} {picked.users === 1 ? "person" : "people"}</span>}
    </div>
  );
}

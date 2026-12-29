"use client";

import { X } from "lucide-react";
import { FilterSelect, type FilterItem } from "@/components/analytics/FilterSelect";
import { Button } from "@/components/ui/button";
import { AnalyticsController } from "@/controllers/AnalyticsController";
import { countryLabel, sourceLabel } from "@/lib/analytics";
import { useAnalyticsStore } from "@/stores/useAnalyticsStore";

const DAYS: FilterItem[] = [
  { value: "7", label: "Last 7 days" },
  { value: "30", label: "Last 30 days" },
  { value: "90", label: "Last 90 days" },
  { value: "0", label: "All time" },
];
const PLATFORMS: FilterItem[] = [
  { value: "all", label: "All platforms" },
  { value: "ios", label: "iOS" },
  { value: "android", label: "Android" },
];

/** Tek süzgeç satırı — Funnel ve Retention aynı seçimi paylaşır. Aralık = ne zaman GELDİKLERİ. */
export function AnalyticsToolbar({ children }: { children?: React.ReactNode }) {
  const filter = useAnalyticsStore((s) => s.filter);
  const facets = useAnalyticsStore((s) => s.facets);
  const options = (all: string, rows: { value: string; users: number }[] | undefined, label: (v: string) => string): FilterItem[] => [
    { value: "all", label: all },
    ...(rows ?? []).map((r) => ({ value: r.value, label: label(r.value) })),
  ];
  const narrowed = [filter.platform, filter.source, filter.country, filter.appVersion].some((v) => v !== "all");

  return (
    <div className="flex flex-wrap items-center gap-2">
      <FilterSelect
        label="Installed"
        value={String(filter.days)}
        items={DAYS}
        onChange={(v) => AnalyticsController.setFilter({ days: Number(v) })}
        className="w-36"
      />
      <FilterSelect
        label="Source"
        value={filter.source}
        items={options("All sources", facets?.sources, sourceLabel)}
        onChange={(source) => AnalyticsController.setFilter({ source })}
      />
      <FilterSelect
        label="Platform"
        value={filter.platform}
        items={PLATFORMS}
        onChange={(v) => AnalyticsController.setFilter({ platform: v as typeof filter.platform })}
        className="w-36"
      />
      <FilterSelect
        label="Country"
        value={filter.country}
        items={options("All countries", facets?.countries, countryLabel)}
        onChange={(country) => AnalyticsController.setFilter({ country })}
      />
      <FilterSelect
        label="App version"
        value={filter.appVersion}
        items={options("All versions", facets?.appVersions, (v) => v)}
        onChange={(appVersion) => AnalyticsController.setFilter({ appVersion })}
        className="w-36"
      />
      {narrowed && (
        <Button variant="ghost" size="sm" onClick={() => AnalyticsController.resetFilter()}>
          <X data-icon="inline-start" />
          Clear
        </Button>
      )}
      {children && <div className="ml-auto flex items-center gap-2">{children}</div>}
    </div>
  );
}

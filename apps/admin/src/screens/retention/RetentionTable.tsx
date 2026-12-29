"use client";

import { RETENTION_DAYS, type AnalyticsRetention } from "@glotmate/contracts";
import { TablePagination } from "@/components/shared/TablePagination";
import { formatDay } from "@/lib/labels";
import { nextPageState, paginate } from "@/lib/paginate";
import { RetentionCell } from "@/screens/retention/RetentionCell";
import { useAnalyticsStore } from "@/stores/useAnalyticsStore";

export function RetentionTable({ data, by }: { data: AnalyticsRetention; by: "day" | "week" }) {
  const page = useAnalyticsStore((s) => s.retentionPage);
  const set = useAnalyticsStore((s) => s.set);
  const paged = paginate(data.cohorts, page.page, page.pageSize);
  const people = data.cohorts.reduce((sum, c) => sum + c.users, 0);
  const move = (p: Partial<typeof page>) => set({ retentionPage: nextPageState(page, p) });

  return (
    <>
      <div className="overflow-x-auto">
        <table className="w-full min-w-xl table-fixed border-separate border-spacing-0.5 text-sm">
          <thead className="text-xs text-muted-foreground">
            <tr>
              <th className="w-44 pb-1.5 text-left font-medium">{by === "week" ? "Installed in the week of" : "Installed on"}</th>
              <th className="w-20 pr-3 pb-1.5 text-right font-medium">People</th>
              {RETENTION_DAYS.map((d) => (
                <th key={d} className="pb-1.5 text-center font-medium">
                  Day {d}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            <tr className="font-semibold">
              <td className="py-1.5">Everyone</td>
              <td className="py-1.5 pr-3 text-right tabular-nums">{people}</td>
              {data.overall.map((c) => (
                <RetentionCell key={c.day} cell={c} />
              ))}
            </tr>
            {paged.items.map((c) => (
              <tr key={c.start}>
                <td className="py-1.5 text-muted-foreground">{formatDay(c.start, true)}</td>
                <td className="py-1.5 pr-3 text-right tabular-nums">{c.users}</td>
                {c.cells.map((cell) => (
                  <RetentionCell key={cell.day} cell={cell} />
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <TablePagination
        paged={paged}
        onPage={(p) => move({ page: p })}
        onPageSize={(pageSize) => move({ pageSize })}
        noun={by === "week" ? "weeks" : "days"}
      />
    </>
  );
}

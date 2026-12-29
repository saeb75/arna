"use client";

import Link from "next/link";
import { TablePagination } from "@/components/shared/TablePagination";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { AnalyticsController } from "@/controllers/AnalyticsController";
import { countryLabel, platformLabel, sourceLabel } from "@/lib/analytics";
import { formatDateTime, formatRelative } from "@/lib/labels";
import { pagedFromServer } from "@/lib/paginate";
import { cn } from "@/lib/utils";
import { CardListState } from "@/screens/user-detail/CardListState";
import { useAnalyticsStore } from "@/stores/useAnalyticsStore";

/** "Kim bunlar?" — huninin saydığı kişiler; satır, kullanıcının zaman çizelgesine gider */
export function PeopleDialog() {
  const target = useAnalyticsStore((s) => s.target);
  const { data, loading, error } = useAnalyticsStore((s) => s.people);

  return (
    <Dialog open={target !== null} onOpenChange={(open) => !open && AnalyticsController.closePeople()}>
      <DialogContent className="sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>{target?.title}</DialogTitle>
          <DialogDescription>{data ? `${data.total} ${data.total === 1 ? "person" : "people"}. Open one to see everything they did.` : "Loading…"}</DialogDescription>
        </DialogHeader>
        {error || !data ? (
          <CardListState error={error} onRetry={() => void AnalyticsController.loadPeople()} />
        ) : (
          <>
            <div className={cn("max-h-[60vh] overflow-auto transition-opacity", loading && "opacity-60")}>
              <table className="w-full text-sm">
                <thead className="sticky top-0 bg-popover text-xs text-muted-foreground">
                  <tr>
                    <th className="pb-2 text-left font-medium">Person</th>
                    <th className="pb-2 text-left font-medium">Installed</th>
                    <th className="pb-2 text-left font-medium">Last seen</th>
                    <th className="pb-2 text-left font-medium">Source</th>
                    <th className="pb-2 text-left font-medium">Device</th>
                  </tr>
                </thead>
                <tbody>
                  {data.items.map((p) => (
                    <tr key={p.userId} className="border-t border-border/60">
                      <td className="max-w-52 py-2 pr-3">
                        <Link href={`/users/${p.userId}?tab=journey`} className="block truncate font-medium hover:underline">
                          {p.name ?? p.email ?? `Guest ${p.userId.slice(0, 8)}`}
                        </Link>
                        <span className="block truncate text-xs text-muted-foreground">
                          {[p.name ? p.email : null, p.isAnonymous ? "Guest" : null, p.level].filter(Boolean).join(" · ")}
                        </span>
                      </td>
                      <td className="py-2 pr-3 text-xs text-muted-foreground">{formatDateTime(p.installedAt)}</td>
                      <td className="py-2 pr-3 text-xs text-muted-foreground">{formatRelative(p.lastSeenAt)}</td>
                      <td className="max-w-36 truncate py-2 pr-3 text-xs">{sourceLabel(p.source)}</td>
                      <td className="py-2 text-xs text-muted-foreground">
                        {[p.platform && platformLabel(p.platform), p.country && countryLabel(p.country)].filter(Boolean).join(" · ") || "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <TablePagination
              paged={pagedFromServer(data.items, data.page, data.pageSize, data.total)}
              onPage={(page) => AnalyticsController.setPeoplePage({ page })}
              onPageSize={(pageSize) => AnalyticsController.setPeoplePage({ pageSize })}
              noun="people"
            />
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}

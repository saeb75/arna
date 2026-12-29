import type { AnalyticsEvents } from "@glotmate/contracts";
import Link from "next/link";
import { EventLine } from "@/components/analytics/EventLine";
import { EmptyState } from "@/components/shared/EmptyState";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatDateTime } from "@/lib/labels";

export function EventsTable({ events }: { events: AnalyticsEvents["items"] }) {
  if (events.length === 0) return <EmptyState title="No events match" hint="Try a longer range, another event or a different search." />;
  return (
    <div className="overflow-hidden rounded-xl border border-border/60 bg-card shadow-xs">
      <Table>
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            <TableHead className="w-44 pl-4">When</TableHead>
            <TableHead className="w-64">Person</TableHead>
            <TableHead className="pr-4">What happened</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {events.map((e) => (
            <TableRow key={e.id}>
              <TableCell className="pl-4 text-xs text-muted-foreground tabular-nums">{formatDateTime(e.at)}</TableCell>
              <TableCell className="max-w-64">
                <Link href={`/users/${e.userId}?tab=journey`} className="block truncate hover:underline">
                  {e.userName ?? e.email ?? <span className="text-muted-foreground">Guest {e.userId.slice(0, 8)}</span>}
                </Link>
              </TableCell>
              <TableCell className="pr-4 whitespace-normal">
                <EventLine name={e.name} props={e.props} />
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

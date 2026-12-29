"use client";

import { RefreshCw } from "lucide-react";
import { useEffect } from "react";
import { ErrorState } from "@/components/shared/ErrorState";
import { PageHeader } from "@/components/shared/PageHeader";
import { TablePagination } from "@/components/shared/TablePagination";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { EventsController } from "@/controllers/EventsController";
import { pagedFromServer } from "@/lib/paginate";
import { cn } from "@/lib/utils";
import { EventsTable } from "@/screens/events/EventsTable";
import { EventsToolbar } from "@/screens/events/EventsToolbar";
import { useEventsStore } from "@/stores/useEventsStore";

/** Ham olay günlüğü — "bir hata kaç kişide oldu", "bu kişi az önce ne yaptı" */
export function EventsScreen() {
  const { data, loading, error } = useEventsStore();

  useEffect(() => {
    void EventsController.load();
  }, []);

  return (
    <>
      <PageHeader
        title="Events"
        description="Everything the app reported, newest first"
        actions={
          <Button variant="outline" size="sm" onClick={() => void EventsController.load()} disabled={loading}>
            <RefreshCw data-icon="inline-start" className={loading ? "animate-spin" : undefined} />
            Refresh
          </Button>
        }
      />
      <div className="flex flex-col gap-4">
        <EventsToolbar />
        {error ? (
          <ErrorState code={error} onRetry={() => void EventsController.load()} />
        ) : !data ? (
          <Skeleton className="h-96 rounded-xl" />
        ) : (
          <div className={cn("flex flex-col gap-4 transition-opacity", loading && "opacity-60")}>
            <EventsTable events={data.items} />
            <TablePagination
              paged={pagedFromServer(data.items, data.page, data.pageSize, data.total)}
              onPage={(page) => EventsController.setPage(page)}
              onPageSize={(pageSize) => EventsController.setQuery({ pageSize })}
              noun="events"
            />
          </div>
        )}
      </div>
    </>
  );
}

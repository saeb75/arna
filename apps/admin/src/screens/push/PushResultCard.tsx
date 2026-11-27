"use client";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { formatDateTime } from "@/lib/labels";
import { usePushStore } from "@/stores/usePushStore";

/**
 * Son gönderimin sonucu (bu sekmede). "Accepted" = Expo bileti aldı; teslim sonucu
 * sunucuda ~15 dk sonra okunur, silinmiş uygulamanın token'ı orada kapanır.
 */
export function PushResultCard() {
  const r = usePushStore((s) => s.lastResult);
  if (!r) return null;
  const rows: [string, string][] = [
    ["Audience", r.audience],
    ["Active devices targeted", String(r.targeted)],
    ["Accepted by Expo", String(r.accepted)],
    ["Rejected", r.failed ? `${r.failed} (${r.firstError ?? "unknown"})` : "0"],
    ["Tokens disabled", String(r.disabled)],
  ];
  return (
    <Card>
      <CardHeader>
        <CardTitle>Last send</CardTitle>
        <CardDescription>
          {formatDateTime(r.at)} · Delivery receipts are checked on the server about 15 minutes later.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <dl className="grid grid-cols-[max-content_1fr] gap-x-6 gap-y-1.5 text-sm">
          {rows.map(([k, v]) => (
            <div key={k} className="contents">
              <dt className="text-muted-foreground">{k}</dt>
              <dd className="font-mono break-all">{v}</dd>
            </div>
          ))}
        </dl>
      </CardContent>
    </Card>
  );
}

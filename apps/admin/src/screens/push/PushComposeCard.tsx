"use client";

import { Send } from "lucide-react";
import { ConfirmAction } from "@/components/shared/ConfirmAction";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { PushController } from "@/controllers/PushController";
import { pushBodyOf } from "@/lib/pushDraft";
import { usePushStore, type PushDraft } from "@/stores/usePushStore";

const TARGETS = [
  { value: "user", label: "One user (test)" },
  { value: "all", label: "All devices" },
];

/**
 * Mesaj formu. Hedef varsayılanı TEK KULLANICI — yanlışlıkla herkese gitmesin.
 * Gönderim her zaman onaylıdır; "All devices" onayı cihaz sayısını söyler.
 */
export function PushComposeCard() {
  const draft = usePushStore((s) => s.draft);
  const sending = usePushStore((s) => s.sending);
  const devices = usePushStore((s) => s.stats?.devices ?? 0);
  const body = pushBodyOf(draft);

  const confirmDescription =
    draft.target === "all"
      ? `This sends "${draft.title.trim()}" to every active device (${devices}). It cannot be recalled.`
      : `This sends "${draft.title.trim()}" to every active device of user ${draft.userId.trim()}.`;

  return (
    <Card>
      <CardHeader>
        <CardTitle>New notification</CardTitle>
        <CardDescription>
          Text is sent as written — there is no per-language version yet. iOS truncates long titles on the lock screen.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <div className="flex flex-wrap items-end gap-3">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="push-target">Audience</Label>
            <Select
              value={draft.target}
              onValueChange={(v) => PushController.edit({ target: v as PushDraft["target"] })}
              items={TARGETS}
            >
              <SelectTrigger id="push-target" className="w-48">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {TARGETS.map((t) => (
                  <SelectItem key={t.value} value={t.value}>
                    {t.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          {draft.target === "user" && (
            <div className="flex min-w-80 flex-1 flex-col gap-1.5">
              <Label htmlFor="push-user">User ID</Label>
              <Input
                id="push-user"
                placeholder="00000000-0000-0000-0000-000000000000"
                value={draft.userId}
                onChange={(e) => PushController.edit({ userId: e.target.value })}
                className="font-mono"
              />
            </div>
          )}
        </div>

        <div className="flex flex-col gap-1.5">
          <div className="flex items-baseline justify-between">
            <Label htmlFor="push-title">Title</Label>
            <span className="text-[11px] text-muted-foreground tabular-nums">{draft.title.length}/80</span>
          </div>
          <Input
            id="push-title"
            maxLength={80}
            value={draft.title}
            onChange={(e) => PushController.edit({ title: e.target.value })}
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <div className="flex items-baseline justify-between">
            <Label htmlFor="push-body">Message</Label>
            <span className="text-[11px] text-muted-foreground tabular-nums">{draft.body.length}/240</span>
          </div>
          <Textarea
            id="push-body"
            rows={3}
            maxLength={240}
            value={draft.body}
            onChange={(e) => PushController.edit({ body: e.target.value })}
          />
        </div>

        <div className="flex justify-end">
          <ConfirmAction
            trigger={
              <Button size="sm" disabled={!body || sending}>
                <Send data-icon="inline-start" className={sending ? "animate-pulse" : undefined} />
                {sending ? "Sending…" : "Send"}
              </Button>
            }
            title={draft.target === "all" ? "Send to all devices?" : "Send to this user?"}
            description={confirmDescription}
            confirmLabel="Send"
            destructive={draft.target === "all"}
            onConfirm={() => void PushController.send()}
          />
        </div>
      </CardContent>
    </Card>
  );
}

import { CloudOff } from "lucide-react";

/** R2 yapılandırılmamış: kayıt kapalı, ses her seferinde üretilir */
export function AudioCacheDisabled() {
  return (
    <div className="flex items-start gap-3 rounded-xl border border-dashed border-border/70 px-4 py-3 text-sm">
      <CloudOff className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
      <div>
        <p className="font-medium">Audio cache is off</p>
        <p className="text-xs text-muted-foreground">
          Cloudflare R2 is not configured on the server (R2_* variables), so every line is synthesized on each play. Existing rows
          below cannot be played or regenerated until it is.
        </p>
      </div>
    </div>
  );
}

"use client";

import { audioVoiceKey, type AdminAudioVoice } from "@glotmate/contracts";
import { Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ConfirmAction } from "@/components/shared/ConfirmAction";
import { AudioCacheController } from "@/controllers/AudioCacheController";
import { formatBytes } from "@/lib/labels";
import { useAudioCacheStore } from "@/stores/useAudioCacheStore";

/**
 * Bir sesin kayıtları. Hiçbir öğretmen bu sesle konuşmuyorsa (ses değişti) kayıtlar yetimdir —
 * hiç okunmaz, yalnız yer tutar; toplu silinir. Kullanılan sesi silmek de serbest: kayıtlar
 * bir sonraki dinleyişte yeniden üretilir (onay metni bunu söyler).
 */
export function AudioVoiceCard({ voice }: { voice: AdminAudioVoice }) {
  const key = audioVoiceKey(voice);
  const deleting = useAudioCacheStore((s) => s.deletingVoice === key);
  const filtered = useAudioCacheStore((s) => s.query.voice === key);
  return (
    <div className={`flex flex-col gap-2 rounded-xl border bg-card px-4 py-3 shadow-xs ${filtered ? "border-foreground/40" : "border-border/60"}`}>
      <div className="flex items-start justify-between gap-2">
        <button
          type="button"
          className="min-w-0 text-left"
          onClick={() => AudioCacheController.setQuery({ voice: filtered ? "all" : key })}
          title={filtered ? "Show all voices" : "Show only this voice"}
        >
          <p className="truncate text-sm font-medium">{voice.voiceId}</p>
          <p className="truncate font-mono text-[11px] text-muted-foreground">
            {voice.provider} · {voice.modelId}
          </p>
        </button>
        {voice.inUse ? (
          <Badge variant="secondary" className="shrink-0 font-normal">
            In use
          </Badge>
        ) : (
          <Badge variant="outline" className="shrink-0 border-dashed font-normal">
            Unused
          </Badge>
        )}
      </div>
      <p className="text-xs text-muted-foreground">{voice.inUse ? voice.tutorNames.join(", ") : "No tutor speaks with this voice — these clips are never played."}</p>
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs tabular-nums text-muted-foreground">
          {voice.clips} clips · {formatBytes(voice.bytes)} · {voice.hits} plays
        </p>
        <ConfirmAction
          trigger={
            <Button variant={voice.inUse ? "ghost" : "destructive"} size="xs" disabled={deleting}>
              <Trash2 data-icon="inline-start" />
              {deleting ? "Deleting…" : "Delete all"}
            </Button>
          }
          title={`Delete all ${voice.clips} clips of ${voice.voiceId}?`}
          description={
            voice.inUse
              ? `${voice.tutorNames.join(", ")} still use${voice.tutorNames.length === 1 ? "s" : ""} this voice. Every clip will be generated again (and billed) the next time a student hears it.`
              : "No tutor uses this voice any more, so these clips are never played. The audio files are removed from storage."
          }
          confirmLabel="Delete clips"
          destructive
          onConfirm={() => void AudioCacheController.deleteVoice(voice)}
        />
      </div>
    </div>
  );
}

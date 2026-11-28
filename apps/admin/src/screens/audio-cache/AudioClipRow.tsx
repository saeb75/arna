"use client";

import type { AdminAudioClip } from "@glotmate/contracts";
import { Pause, Play, RefreshCw, Trash2 } from "lucide-react";
import { motion } from "motion/react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { TableCell } from "@/components/ui/table";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { ConfirmAction } from "@/components/shared/ConfirmAction";
import { AudioCacheController } from "@/controllers/AudioCacheController";
import { formatDateTime, formatRelative, languageName } from "@/lib/labels";
import { ease, rowDelay } from "@/lib/motion";
import { useAudioCacheStore } from "@/stores/useAudioCacheStore";

const ORIGIN_LABEL: Record<AdminAudioClip["origin"], string> = {
  content: "Lesson content",
  short: "Short phrase",
  english: "English",
};

/** Kayıt satırı: dinle · metin + ders · ses · dinlenme · yeniden üret / sil (onaylı) */
export function AudioClipRow({ clip: c, index }: { clip: AdminAudioClip; index: number }) {
  const playing = useAudioCacheStore((s) => s.playing?.id === c.id);
  const busy = useAudioCacheStore((s) => s.busy[c.id]);
  const seconds = (c.durationMs / 1000).toFixed(1);

  return (
    <motion.tr
      initial={{ opacity: 0, y: 4 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ ...ease, delay: rowDelay(index) }}
      className="border-b transition-colors last:border-0 hover:bg-muted/30"
    >
      <TableCell className="w-12 pl-4 align-top">
        <Button
          variant="outline"
          size="icon-sm"
          disabled={!c.url || Boolean(busy)}
          onClick={() => AudioCacheController.togglePlay(c.id, c.url)}
          aria-label={playing ? "Stop" : "Play"}
        >
          {playing ? <Pause /> : <Play />}
        </Button>
      </TableCell>
      <TableCell className="max-w-xl align-top text-xs whitespace-normal">
        <p className="line-clamp-3 leading-relaxed">{c.text}</p>
        <p className="mt-1 text-muted-foreground">
          {c.lessonTitle ?? c.catalogLessonId ?? "No lesson"}
          {c.language && <span> · {languageName(c.language)}</span>}
          <span> · {seconds}s</span>
        </p>
      </TableCell>
      <TableCell className="align-top text-xs">
        <p className="font-medium">{c.voiceId}</p>
        <p className="text-muted-foreground">{c.tutorNames.length ? c.tutorNames.join(", ") : "unused voice"}</p>
      </TableCell>
      <TableCell className="align-top text-xs">
        <Badge variant="outline" className="font-normal">
          {ORIGIN_LABEL[c.origin]}
        </Badge>
      </TableCell>
      <TableCell className="align-top text-xs tabular-nums">
        <p className="font-medium">{c.hits} plays</p>
        <p className="text-muted-foreground">{c.lastHitAt ? `last ${formatRelative(c.lastHitAt)}` : "not replayed yet"}</p>
      </TableCell>
      <TableCell className="align-top text-xs">
        <Tooltip>
          <TooltipTrigger className="text-left">
            <p>{formatRelative(c.createdAt)}</p>
            {c.regeneratedAt && <p className="text-muted-foreground">regenerated {formatRelative(c.regeneratedAt)}</p>}
          </TooltipTrigger>
          <TooltipContent>{formatDateTime(c.regeneratedAt ?? c.createdAt)}</TooltipContent>
        </Tooltip>
      </TableCell>
      <TableCell className="pr-4 align-top">
        <div className="flex justify-end gap-1.5">
          <ConfirmAction
            trigger={
              <Button variant="outline" size="xs" disabled={Boolean(busy)}>
                <RefreshCw data-icon="inline-start" className={busy === "regenerate" ? "animate-spin" : undefined} />
                {busy === "regenerate" ? "Regenerating…" : "Regenerate"}
              </Button>
            }
            title="Regenerate this clip?"
            description={`The text is synthesized again with the same voice (${c.voiceId}). Students hear the new audio from their next play; the new clip plays here when it is ready.`}
            confirmLabel="Regenerate"
            onConfirm={() => void AudioCacheController.regenerate(c.id)}
          />
          <ConfirmAction
            trigger={
              <Button variant="ghost" size="icon-xs" disabled={Boolean(busy)} aria-label="Delete">
                <Trash2 />
              </Button>
            }
            title="Delete this clip?"
            description="The audio file is removed. It is generated and stored again the next time a student hears this text."
            confirmLabel="Delete"
            destructive
            onConfirm={() => void AudioCacheController.remove(c.id)}
          />
        </div>
      </TableCell>
    </motion.tr>
  );
}

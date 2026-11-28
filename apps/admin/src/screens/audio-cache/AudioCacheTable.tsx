"use client";

import type { AdminAudioClip } from "@glotmate/contracts";
import { EmptyState } from "@/components/shared/EmptyState";
import { Table, TableBody, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { AudioClipRow } from "@/screens/audio-cache/AudioClipRow";

export function AudioCacheTable({ clips }: { clips: AdminAudioClip[] }) {
  if (clips.length === 0) {
    return <EmptyState title="No stored clips match" hint="Clips appear after a student hears a lesson line for the first time." />;
  }
  return (
    <div className="overflow-hidden rounded-xl border border-border/60 bg-card shadow-xs">
      <Table>
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            <TableHead className="w-12 pl-4" />
            <TableHead>Spoken text</TableHead>
            <TableHead className="w-36">Voice</TableHead>
            <TableHead className="w-32">Source</TableHead>
            <TableHead className="w-32">Plays</TableHead>
            <TableHead className="w-32">Created</TableHead>
            <TableHead className="w-48 pr-4 text-right">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {clips.map((c, i) => (
            <AudioClipRow key={c.id} clip={c} index={i} />
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

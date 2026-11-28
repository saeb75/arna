"use client";

import { audioVoiceKey, type AdminAudioVoice } from "@glotmate/contracts";
import { AudioVoiceCard } from "@/screens/audio-cache/AudioVoiceCard";

/** Ses başına kayıtlar — karta dokunmak listeyi o sese süzer */
export function AudioCacheVoices({ voices }: { voices: AdminAudioVoice[] }) {
  if (voices.length === 0) return null;
  return (
    <section className="flex flex-col gap-2">
      <h2 className="text-sm font-medium">Voices</h2>
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
        {voices.map((v) => (
          <AudioVoiceCard key={audioVoiceKey(v)} voice={v} />
        ))}
      </div>
    </section>
  );
}

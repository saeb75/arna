import AsyncStorage from "@react-native-async-storage/async-storage";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { MAX_QUEUED_EVENTS, type QueuedEvent } from "../domain/journey";

/** Sunucuya gitmeyi bekleyen ölçüm olayları, eskiden yeniye. Cihazda kalıcı: çevrimdışıyken kaybolmaz. */
interface EventQueueState {
  queue: QueuedEvent[];
  push: (event: QueuedEvent) => void;
  drop: (ids: readonly string[]) => void;
}

export const useEventQueueStore = create<EventQueueState>()(
  persist(
    (set) => ({
      queue: [],
      push: (event) => set((s) => ({ queue: [...s.queue, event].slice(-MAX_QUEUED_EVENTS) })),
      drop: (ids) => {
        if (!ids.length) return;
        const sent = new Set(ids);
        set((s) => ({ queue: s.queue.filter((e) => !sent.has(e.id)) }));
      },
    }),
    {
      name: "glotmate-events",
      storage: createJSONStorage(() => AsyncStorage),
      partialize: ({ queue }) => ({ queue }),
      // Depo geç okunur: o ana kadar kuyruğa giren açılış olayları kayıtlıların ARKASINA eklenir, ezilmez
      merge: (saved, now) => {
        const old = (saved as { queue?: QueuedEvent[] } | undefined)?.queue ?? [];
        const fresh = new Set(now.queue.map((e) => e.id));
        return { ...now, queue: [...old.filter((e) => !fresh.has(e.id)), ...now.queue].slice(-MAX_QUEUED_EVENTS) };
      },
    },
  ),
);

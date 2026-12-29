import AsyncStorage from "@react-native-async-storage/async-storage";
import type { AttributionBody } from "@glotmate/contracts";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

/** Bu KURULUMUN kaynağı (Airbridge) ve sunucuya yazıldı mı — kurulum başına bir kez */
interface AttributionState {
  attribution: AttributionBody | null;
  sent: boolean;
  hydrated: boolean;
  set: (p: Partial<Pick<AttributionState, "attribution" | "sent">>) => void;
}

export const useAttributionStore = create<AttributionState>()(
  persist(
    (set) => ({ attribution: null, sent: false, hydrated: false, set: (p) => set(p) }),
    {
      name: "glotmate-attribution",
      storage: createJSONStorage(() => AsyncStorage),
      partialize: ({ attribution, sent }) => ({ attribution, sent }),
      onRehydrateStorage: () => () => useAttributionStore.setState({ hydrated: true }),
    },
  ),
);

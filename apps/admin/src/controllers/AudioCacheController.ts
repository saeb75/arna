import { audioVoiceKey, type AdminAudioCacheQuery, type AdminAudioVoice } from "@glotmate/contracts";
import { toast } from "sonner";
import { errorCode } from "@/api";
import { errorLabel } from "@/lib/labels";
import { AdminAudioCacheService } from "@/services/AdminAudioCacheService";
import { useAudioCacheStore } from "@/stores/useAudioCacheStore";

const SEARCH_DEBOUNCE_MS = 300;
let searchTimer: ReturnType<typeof setTimeout> | null = null;
let requestSeq = 0;

/**
 * Kayıtlı ses: Screen → AudioCacheController → AdminAudioCacheService → useAudioCacheStore.
 * Liste sorgusu Sessions deseninde (sıra numarası bayat cevabı eler). Mutasyonlardan sonra
 * liste tazelenir; sonuç bildirimi (toast) yalnız burada.
 */
export class AudioCacheController {
  static async load(): Promise<void> {
    const store = useAudioCacheStore.getState();
    const seq = ++requestSeq;
    store.setLoading(true);
    try {
      const data = await AdminAudioCacheService.fetchPage(store.query);
      if (seq !== requestSeq) return;
      store.setData(data);
    } catch (err) {
      if (seq === requestSeq) store.setError(errorCode(err));
    } finally {
      if (seq === requestSeq) store.setLoading(false);
    }
  }

  static setQuery(patch: Partial<Omit<AdminAudioCacheQuery, "page" | "q">>): void {
    useAudioCacheStore.getState().setQuery({ ...patch, page: 1 });
    void this.load();
  }

  static setPage(page: number): void {
    useAudioCacheStore.getState().setQuery({ page });
    void this.load();
  }

  static setSearch(q: string): void {
    useAudioCacheStore.getState().setQuery({ q, page: 1 });
    if (searchTimer) clearTimeout(searchTimer);
    searchTimer = setTimeout(() => void this.load(), SEARCH_DEBOUNCE_MS);
  }

  /** Çalanı durdurur, değilse çalar */
  static togglePlay(id: string, url: string): void {
    const store = useAudioCacheStore.getState();
    store.setPlaying(store.playing?.id === id ? null : { id, url });
  }

  static stopPlaying(): void {
    useAudioCacheStore.getState().setPlaying(null);
  }

  /** Aynı sesle yeniden üret → liste tazelenir → yeni ses çalınır (kulakla doğrulama) */
  static async regenerate(id: string): Promise<void> {
    const store = useAudioCacheStore.getState();
    store.setBusy(id, "regenerate");
    if (store.playing?.id === id) store.setPlaying(null);
    try {
      await AdminAudioCacheService.regenerate(id);
      await this.load();
      const clip = useAudioCacheStore.getState().data?.clips.find((c) => c.id === id);
      if (clip?.url) useAudioCacheStore.getState().setPlaying({ id, url: clip.url });
      toast.success("Regenerated — students get the new audio from their next play");
    } catch (err) {
      toast.error(errorLabel(errorCode(err)));
    } finally {
      useAudioCacheStore.getState().setBusy(id, null);
    }
  }

  static async remove(id: string): Promise<void> {
    const store = useAudioCacheStore.getState();
    store.setBusy(id, "delete");
    if (store.playing?.id === id) store.setPlaying(null);
    try {
      await AdminAudioCacheService.remove(id);
      toast.success("Deleted — it will be generated again on the next play");
      await this.load();
    } catch (err) {
      toast.error(errorLabel(errorCode(err)));
    } finally {
      useAudioCacheStore.getState().setBusy(id, null);
    }
  }

  static async deleteVoice(voice: AdminAudioVoice): Promise<void> {
    const store = useAudioCacheStore.getState();
    const key = audioVoiceKey(voice);
    store.setDeletingVoice(key);
    store.setPlaying(null);
    try {
      const n = await AdminAudioCacheService.deleteVoice({ provider: voice.provider, voiceId: voice.voiceId, modelId: voice.modelId });
      toast.success(`Deleted ${n} clip${n === 1 ? "" : "s"} of ${voice.voiceId}`);
      // Silinen ses süzgeçteyse süzgeç kalkar (boş sayfada kalınmasın)
      if (useAudioCacheStore.getState().query.voice === key) store.setQuery({ voice: "all", page: 1 });
      await this.load();
    } catch (err) {
      toast.error(errorLabel(errorCode(err)));
    } finally {
      useAudioCacheStore.getState().setDeletingVoice(null);
    }
  }
}

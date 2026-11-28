import {
  adminAudioCacheResponseSchema,
  type AdminAudioCacheQuery,
  type AdminAudioCacheResponse,
  type AdminAudioVoiceDeleteBody,
} from "@glotmate/contracts";
import { z } from "zod";
import { api } from "@/api";

/** `/v1/admin/audio-cache*` — kayıtlı ses listesi + yeniden üret/sil; cevaplar şemadan geçer */
export class AdminAudioCacheService {
  static async fetchPage(query: AdminAudioCacheQuery): Promise<AdminAudioCacheResponse> {
    const res = await api.get("/v1/admin/audio-cache", { params: query });
    return adminAudioCacheResponseSchema.parse(res.data);
  }

  /** AYNI sesle yeniden üretir (senkron, birkaç saniye) */
  static async regenerate(id: string): Promise<void> {
    await api.post(`/v1/admin/audio-cache/${id}/regenerate`);
  }

  static async remove(id: string): Promise<void> {
    await api.delete(`/v1/admin/audio-cache/${id}`);
  }

  static async deleteVoice(body: AdminAudioVoiceDeleteBody): Promise<number> {
    const res = await api.post("/v1/admin/audio-cache/delete-voice", body);
    return z.object({ deleted: z.number().int() }).parse(res.data).deleted;
  }
}

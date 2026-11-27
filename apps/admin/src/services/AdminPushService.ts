import {
  adminPushSendResponseSchema,
  adminPushStatsSchema,
  type AdminPushSendBody,
  type AdminPushSendResponse,
  type AdminPushStats,
} from "@glotmate/contracts";
import { api } from "@/api";

/** `/v1/admin/push/*` — elle push duyurusu. Cevaplar contracts şemasından geçer. */
export class AdminPushService {
  static async fetchStats(): Promise<AdminPushStats> {
    const res = await api.get("/v1/admin/push/stats");
    return adminPushStatsSchema.parse(res.data);
  }

  static async send(body: AdminPushSendBody): Promise<AdminPushSendResponse> {
    const res = await api.post("/v1/admin/push/send", body);
    return adminPushSendResponseSchema.parse(res.data);
  }
}

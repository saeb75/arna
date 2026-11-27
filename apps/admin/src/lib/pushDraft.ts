import { adminPushSendBodySchema, type AdminPushSendBody } from "@glotmate/contracts";
import type { PushDraft } from "@/stores/usePushStore";

/** Taslak → gönderim gövdesi; geçersizse null (buton kapalı kalır) */
export function pushBodyOf(draft: PushDraft): AdminPushSendBody | null {
  const parsed = adminPushSendBodySchema.safeParse({
    title: draft.title,
    body: draft.body,
    target: draft.target === "all" ? { kind: "all" } : { kind: "user", userId: draft.userId.trim() },
  });
  return parsed.success ? parsed.data : null;
}

import { toast } from "sonner";
import { errorCode } from "@/api";
import { errorLabel } from "@/lib/labels";
import { pushBodyOf } from "@/lib/pushDraft";
import { AdminPushService } from "@/services/AdminPushService";
import { usePushStore, type PushDraft } from "@/stores/usePushStore";

/**
 * Elle push duyurusu: Screen → PushController → AdminPushService → usePushStore.
 * Gönderim onaylıdır (ConfirmAction); sonuç hem toast hem sonuç kartı.
 */
export class PushController {
  static async load(): Promise<void> {
    const store = usePushStore.getState();
    store.setLoading(true);
    try {
      store.setStats(await AdminPushService.fetchStats());
    } catch (err) {
      store.setError(errorCode(err));
    } finally {
      store.setLoading(false);
    }
  }

  static edit(d: Partial<PushDraft>): void {
    usePushStore.getState().setDraft(d);
  }

  static async send(): Promise<void> {
    const store = usePushStore.getState();
    const body = pushBodyOf(store.draft);
    if (!body) return;
    store.setSending(true);
    try {
      const result = await AdminPushService.send(body);
      const audience = body.target.kind === "all" ? "All devices" : `User ${body.target.userId}`;
      store.setLastResult({ ...result, audience, at: new Date().toISOString() });
      if (result.targeted === 0) toast.warning("No active devices for this target.");
      else if (result.failed === 0) toast.success(`Sent · ${result.accepted} accepted by Expo`);
      else toast.error(`${result.failed} of ${result.targeted} rejected (${result.firstError ?? "unknown"})`);
      if (result.accepted > 0) store.resetMessage();
      void PushController.load();
    } catch (err) {
      toast.error(errorLabel(errorCode(err)));
    } finally {
      store.setSending(false);
    }
  }
}

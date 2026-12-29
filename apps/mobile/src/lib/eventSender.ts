import { EVENTS_BATCH, type QueuedEvent } from "../domain/journey";

interface SenderDeps {
  queue: () => QueuedEvent[];
  drop: (ids: readonly string[]) => void;
  userId: () => string | null;
  /** `asUser`: bu belirteçle (hesap değiştirmiş misafir); yoksa o anki oturumla */
  post: (events: QueuedEvent[], asUser?: string) => Promise<void>;
  /** Yeniden denemek boşuna mı: gövde geçersiz ya da ayrılınan hesabın belirteci artık kabul edilmiyor */
  isFinal: (err: unknown, asUser?: string) => boolean;
}

/**
 * OLAY POSTACISI — kuyruğu parti parti yollar; ağ/durum bağımlılıkları dışarıdan gelir ki kuralları
 * cihazsız sınanabilsin (`scripts/test-journey.ts`).
 *
 * · Olay ancak sunucu aldığında kuyruktan düşer (iki kez giden parti sunucuda tek satırdır).
 * · Olay, OLDUĞU ANDAKİ kullanıcıya yazılır. Hesap değiştiyse eski kullanıcının kalanları onun
 *   belirteciyle gider (`remember`); belirteç yoksa düşer — başkasının hesabına ASLA yazılmaz.
 */
export class EventSender {
  private sending: Promise<void> | null = null;
  private readonly tokens = new Map<string, string>();

  constructor(private readonly deps: SenderDeps) {}

  /** Bu kullanıcıdan ayrılıyoruz: kalan olayları bu belirteçle gönderilebilir */
  remember(userId: string, accessToken: string): void {
    this.tokens.set(userId, accessToken);
  }

  /** Hesap silindi: olayları da gitmeli */
  forget(userId: string): void {
    this.tokens.delete(userId);
    this.deps.drop(this.deps.queue().filter((e) => e.userId === userId).map((e) => e.id));
  }

  /** Bekleyenleri yolla. Süren gönderim varsa ona katılır; hiçbir zaman reddetmez. */
  flush(): Promise<void> {
    if (this.sending) return this.sending;
    // `finally` HER ZAMAN atamadan sonra koşar: kuyruk boşken içeride temizlenseydi bitmiş söz
    // burada kalır ve uygulama yeniden açılana dek hiçbir şey gitmezdi (GlotCast'te yaşandı).
    const run: Promise<void> = this.send()
      .catch(() => undefined)
      .finally(() => {
        if (this.sending === run) this.sending = null;
      });
    this.sending = run;
    return run;
  }

  private async send(): Promise<void> {
    const current = this.deps.userId();
    if (!current) return;
    const others = new Set(this.deps.queue().flatMap((e) => (e.userId && e.userId !== current ? [e.userId] : [])));
    for (const other of others) {
      const token = this.tokens.get(other);
      const mine = (e: QueuedEvent) => e.userId === other;
      if (token) await this.drain(mine, token).catch(() => undefined);
      else this.deps.drop(this.deps.queue().filter(mine).map((e) => e.id));
    }
    await this.drain((e) => e.userId === null || e.userId === current);
  }

  private async drain(mine: (e: QueuedEvent) => boolean, asUser?: string): Promise<void> {
    for (;;) {
      const batch = this.deps.queue().filter(mine).slice(0, EVENTS_BATCH);
      if (!batch.length) return;
      try {
        await this.deps.post(batch, asUser);
      } catch (err) {
        if (!this.deps.isFinal(err, asUser)) throw err;
      }
      this.deps.drop(batch.map((e) => e.id));
    }
  }
}

/**
 * Yolculuk ölçümünün kuralları — saf, cihazsız.
 *   cd apps/mobile && npx tsx scripts/test-journey.ts
 */
import { attributionBodySchema, journeyBatchSchema } from "@glotmate/contracts";
import { cleanProps, EVENTS_BATCH, type QueuedEvent, regionOf, screenOf, toAttribution } from "../src/domain/journey";
import { EventSender } from "../src/lib/eventSender";

// Node tipleri mobil tsconfig'inde yok — küçük yardımcılar
let seq = 0;
const randomUUID = () => `00000000-0000-4000-8000-${String(++seq).padStart(12, "0")}`;
const same = (a: unknown, b: unknown) => {
  if (JSON.stringify(a) !== JSON.stringify(b)) throw new Error(`beklenen ${JSON.stringify(b)}, gelen ${JSON.stringify(a)}`);
};
const assert = {
  deepEqual: same,
  equal: (a: unknown, b: unknown) => {
    if (a !== b) same(a, b === a ? b : { beklenen: b });
  },
};

let ok = 0;
const test = async (name: string, fn: () => void | Promise<void>) => {
  await fn();
  ok++;
  console.log(`✅ ${name}`);
};

function rig(userId: string | null = "u1") {
  const s = {
    queue: [] as QueuedEvent[],
    user: userId,
    sent: [] as { ids: string[]; asUser?: string }[],
    fail: null as null | "offline" | "invalid" | "unauthorized",
    gate: null as Promise<void> | null,
  };
  const sender = new EventSender({
    queue: () => s.queue,
    drop: (ids) => { s.queue = s.queue.filter((e) => !ids.includes(e.id)); },
    userId: () => s.user,
    post: async (events, asUser) => {
      if (s.gate) await s.gate;
      if (s.fail) throw new Error(s.fail);
      s.sent.push({ ids: events.map((e) => e.id), asUser });
    },
    isFinal: (err, asUser) => (err as Error).message === "invalid" || (!!asUser && (err as Error).message === "unauthorized"),
  });
  const push = (user: string | null, n = 1) => {
    for (let i = 0; i < n; i++)
      s.queue = [...s.queue, { id: randomUUID(), name: "screen_view", at: new Date().toISOString(), sessionId: randomUUID(), userId: user, props: {} }];
  };
  return { s, sender, push };
}

async function main() {
  await test("boş kuyrukla flush'tan sonra gönderim takılmaz", async () => {
    const { s, sender, push } = rig();
    await sender.flush();
    push("u1");
    await sender.flush();
    assert.equal(s.sent.length, 1);
    assert.equal(s.queue.length, 0);
  });
  await test("üst üste flush tek gönderimi paylaşır; bu sırada gelen olay da gider", async () => {
    const { s, sender, push } = rig();
    let open = () => {};
    s.gate = new Promise((r) => (open = r));
    push("u1");
    const a = sender.flush();
    assert.equal(sender.flush(), a);
    push("u1");
    open();
    await a;
    assert.equal(s.queue.length, 0);
    assert.equal(new Set(s.sent.flatMap((x) => x.ids)).size, 2);
  });
  await test("çevrimdışı: kuyruk durur, sonra gider", async () => {
    const { s, sender, push } = rig();
    s.fail = "offline";
    push("u1", 3);
    await sender.flush();
    assert.equal(s.queue.length, 3);
    s.fail = null;
    await sender.flush();
    assert.equal(s.queue.length, 0);
  });
  await test("geçersiz parti atılır, arkasındakini tıkamaz", async () => {
    const { s, sender, push } = rig();
    s.fail = "invalid";
    push("u1", 2);
    await sender.flush();
    assert.equal(s.queue.length, 0);
  });
  await test("oturum yokken bekler; ilk gelen kullanıcıya yazılır; partilere bölünür", async () => {
    const { s, sender, push } = rig(null);
    push(null, EVENTS_BATCH + 5);
    await sender.flush();
    assert.equal(s.sent.length, 0);
    s.user = "guest";
    await sender.flush();
    assert.deepEqual(s.sent.map((x) => x.ids.length), [EVENTS_BATCH, 5]);
  });
  await test("hesap değişince misafirin kalanları KENDİ belirteciyle gider", async () => {
    const { s, sender, push } = rig("guest");
    push("guest", 2);
    sender.remember("guest", "guest-token");
    s.user = "account";
    push("account");
    await sender.flush();
    assert.deepEqual(s.sent.map((x) => [x.ids.length, x.asUser]), [[2, "guest-token"], [1, undefined]]);
  });
  await test("belirteci bilinmeyen eski kullanıcının olayı başkasına yazılmaz, düşer", async () => {
    const { s, sender, push } = rig("new");
    push("old", 2);
    push("new");
    await sender.flush();
    assert.equal(s.sent.length, 1);
    assert.equal(s.sent[0]!.ids.length, 1);
    assert.equal(s.queue.length, 0);
  });
  await test("eski belirteç reddedilirse düşer; ağ hatasında bekler ve yeni kullanıcıyı tutmaz", async () => {
    const { s, sender, push } = rig("new");
    push("old");
    sender.remember("old", "t");
    s.fail = "offline";
    await sender.flush();
    assert.equal(s.queue.length, 1);
    s.fail = "unauthorized";
    await sender.flush();
    assert.equal(s.queue.length, 0);
  });
  await test("hesap silinince bekleyen olayları gitmez", async () => {
    const { s, sender, push } = rig("gone");
    push("gone", 2);
    push(null);
    sender.forget("gone");
    assert.equal(s.queue.length, 1);
  });
  await test("ekran adı: grup düşer, kimlik :id olur, sekme ile sahne ayrılır", () => {
    assert.equal(screenOf(["(tabs)", "lessons"]), "lessons");
    assert.equal(screenOf(["(tabs)", "roleplay"]), "roleplay");
    assert.equal(screenOf(["roleplay", "[slug]"]), "roleplay/:id");
    assert.equal(screenOf(["roleplay", "[slug]", "play"]), "roleplay/:id/play");
    assert.equal(screenOf([]), "");
  });
  await test("bölge: telefonun bölge ayarı dilin bölgesinden önce", () => {
    assert.equal(regionOf(["en-US", "tr-TR", "en-TR"]), "TR");
    assert.equal(regionOf(["en", "en-TR@rg=trzzzz"]), "TR");
    assert.equal(regionOf(["zh-Hans-CN"]), "CN");
    assert.equal(regionOf(["en"]), null);
    assert.equal(regionOf([]), null);
  });
  await test("prop temizliği + sözleşme", () => {
    const props = cleanProps({ a: undefined, b: "x".repeat(300), c: NaN, d: null, e: true });
    assert.deepEqual(Object.keys(props), ["b", "d", "e"]);
    assert.equal(Object.keys(cleanProps(Object.fromEntries(Array.from({ length: 50 }, (_, i) => [`k${i}`, i])))).length, 30);
    journeyBatchSchema.parse({
      device: { platform: "ios", appVersion: "1.0.3", country: "TR", locale: "tr-TR" },
      events: [{ id: randomUUID(), name: "app_launch", at: new Date().toISOString(), sessionId: randomUUID(), props }],
    });
  });
  await test("Airbridge atfı", () => {
    const organic = toAttribution({ attributedChannel: "unattributed" });
    assert.equal(organic.status, "organic");
    assert.equal(toAttribution({}).status, "organic");
    const paid = toAttribution({ attributedChannel: "facebook.business", attributedCampaign: " TR ", attributedAdGroup: "null" });
    assert.deepEqual(paid, { status: "paid", source: "facebook.business", campaign: "TR", adGroup: null, creative: null });
    attributionBodySchema.parse(organic);
    attributionBodySchema.parse(paid);
  });
  console.log(`\n✅ ${ok} geçti`);
}
void main();

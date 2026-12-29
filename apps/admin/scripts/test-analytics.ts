/** Yolculuk panosunun saf kuralları.  npx tsx scripts/test-analytics.ts */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { biggestDrop, countryLabel, percentText, screenLabel, share, spanText } from "../src/lib/analytics";
import { describeEvent, hasCopy, visitsOf } from "../src/lib/eventCopy";

assert.equal(share(1, 0), null);
assert.equal(percentText(null), "—");
assert.equal(percentText(0), "0%");
assert.equal(percentText(0.004), "<1%", "az ama sıfır değil");
assert.equal(percentText(0.998), ">99%");
assert.equal(percentText(1), "100%");
assert.deepEqual([null, 8.4, 89, 90, 3540, 3600, 7500, 3 * 86400].map(spanText), ["—", "8s", "89s", "2m", "59m", "1h", "2h 5m", "3d"]);
assert.equal(countryLabel("TR"), "Türkiye");
assert.equal(screenLabel("yeni/ekran"), "yeni/ekran", "tanınmayan ekran kaybolmaz");

const row = (step: string, reached: number, stopped: number) => ({ step, label: step, reached, stopped });
assert.equal(biggestDrop([]), null);
assert.equal(biggestDrop([row("a", 4, 4)]), null, "az veriyle hüküm verilmez");
assert.equal(biggestDrop([row("a", 100, 10), row("b", 90, 30), row("c", 60, 30)])!.step, "c", "eşitlikte oranı yüksek olan");
assert.equal(biggestDrop([row("a", 100, 0)]), null);

// Mobilin yolladığı HER ad burada bir cümleye sahip — yeni olay eklenip burası unutulursa düşer
const names = [...readFileSync(new URL("../../mobile/src/domain/journey.ts", import.meta.url), "utf8").split("export type RawProps")[0]!.matchAll(/\| "([a-z_]+)"/g)].map((m) => m[1]!);
assert.ok(names.length > 35);
for (const n of names) {
  assert.ok(hasCopy(n), `${n} için cümle yok`);
  assert.ok(!/undefined|null|NaN/.test(JSON.stringify(describeEvent(n, {}))), `${n}: eksik alan sızdı`);
}
assert.equal(describeEvent("brand_new", {}).title, "Brand new");
assert.deepEqual(describeEvent("lesson_left", { lesson: "a1-x", phase: "drills", seconds: 200 }), {
  title: "Left the lesson during exercises", detail: "a1-x · 3m", tone: "bad",
});
assert.equal(describeEvent("purchase_completed", { trial: true, product: "yearly" }).title, "Started a free trial");

const ev = (id: number, sessionId: string, at: string) => ({ id, sessionId, at, name: "x", props: {} });
const visits = visitsOf([ev(4, "B", "2026-12-29T10:05:00Z"), ev(3, "B", "2026-12-29T10:00:00Z"), ev(2, "A", "2026-12-28T09:00:00Z")]);
assert.deepEqual(visits.map((v) => [v.sessionId, v.events.length, v.seconds]), [["B", 2, 300], ["A", 1, 0]]);
console.log("✔ analytics");

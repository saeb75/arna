import type { ProPlan } from "../../domain/pro";
import { strings } from "../../i18n";

/** Planın adı ("Yıllık"; özel pakette ürünün kendi adı) */
export const planTitle = (plan: ProPlan): string =>
  plan.kind === "custom" ? plan.title || strings.paywall.package.custom! : strings.paywall.package[plan.kind]!;

/** Adın altındaki satır: deneme ya da nasıl faturalandığı */
export const planNote = (plan: ProPlan): string =>
  plan.trial ? strings.paywall.trial(plan.trial.count, plan.trial.unit) : strings.paywall.billing[plan.kind]!;

/** Eylemin sözü: deneme varsa "Ücretsiz dene" */
export function ctaLabel(plan: ProPlan | undefined): string {
  if (plan?.trial) return strings.paywall.ctaTrial;
  if (plan?.kind === "lifetime") return strings.paywall.ctaLifetime;
  return strings.paywall.ctaSubscribe;
}

/** Mağazanın şartı: neyin ne zaman alınacağı ve iptal edilene kadar yenilendiği */
export function termsLine(plan: ProPlan): string {
  if (plan.kind === "lifetime" || plan.kind === "custom") return strings.paywall.termsLifetime(plan.price);
  const period = strings.paywall.period[plan.kind] ?? "";
  if (plan.trial) return strings.paywall.termsTrial(strings.paywall.trial(plan.trial.count, plan.trial.unit), plan.price, period);
  return strings.paywall.termsRenews(plan.price, period);
}

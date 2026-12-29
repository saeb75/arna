import {
  ONBOARDING_FUNNEL_STEPS,
  RETENTION_DAYS,
  type AnalyticsEvents,
  type AnalyticsEventsQuery,
  type AnalyticsFacets,
  type AnalyticsFilter,
  type AnalyticsFunnel,
  type AnalyticsPeople,
  type AnalyticsPeopleQuery,
  type AnalyticsRetention,
  type AnalyticsRetentionQuery,
  type CefrLevel,
} from "@glotmate/contracts";
import { sql } from "../../../db/client.js";
import { activity, baseUsers, loadFacts, toDate } from "./facts.js";
import { peopleAt, summarize } from "./summary.js";

/** Bu kadar açık kalan sayfa "düşünme" değil ayrılmadır — süreye katılmaz */
const PAGE_TIME_CAP_SEC = 1800;
const num = (v: unknown) => (v === null || v === undefined ? null : Number(v));

export async function getFacets(): Promise<AnalyticsFacets> {
  const all: AnalyticsFilter = { days: 0, platform: "all", source: "all", country: "all", appVersion: "all" };
  const rows = await sql<{ kind: string; value: string; users: number }[]>`
    with ${baseUsers(all)}, v as (
      select 'source' as kind, source as value from base
      union all select 'country', country from base
      union all select 'version', i.app_version from base b join user_installs i on i.user_id = b.id
    )
    select kind, value, count(*)::int as users from v where value is not null group by kind, value order by users desc, value`;
  const of = (kind: string) => rows.filter((r) => r.kind === kind).map((r) => ({ value: r.value, users: r.users }));
  return { sources: of("source"), countries: of("country"), appVersions: of("version") };
}

export async function getFunnel(f: AnalyticsFilter): Promise<AnalyticsFunnel> {
  const [facts, pageTimes, answers, paywall] = await Promise.all([
    loadFacts(f),
    // Sayfada geçen süre = bir sonraki onboarding olayına kadar, aynı ziyarette
    sql<{ step: string; sec: string }[]>`
      with ${baseUsers(f)}, steps as (
        select e.props->>'step' as step, e.name,
          extract(epoch from lead(e.at) over (partition by e.user_id, e.session_id order by e.at, e.id) - e.at) as sec
        from user_events e join base b on b.id = e.user_id
        where e.name in ('onboarding_step', 'onboarding_done')
      )
      select step, percentile_cont(0.5) within group (order by sec) as sec
      from steps where name = 'onboarding_step' and sec <= ${PAGE_TIME_CAP_SEC} group by step`,
    // Kişi başına SON cevap; çoklu seçim virgülle gelir
    sql<{ step: string; value: string; users: number }[]>`
      with ${baseUsers(f)}, last as (
        select distinct on (e.user_id, e.props->>'step') e.props->>'step' as step, e.props->>'value' as value
        from user_events e join base b on b.id = e.user_id
        where e.name = 'onboarding_answer' and e.props->>'value' is not null
        order by e.user_id, e.props->>'step', e.at desc, e.id desc
      )
      select step, v as value, count(*)::int as users
      from last, unnest(string_to_array(last.value, ',')) v
      where v <> '' group by step, v order by users desc, v`,
    sql<
      { source: string; shown: number; started: number; purchased: number; trials: number; cancelled: number; failed: number; sec: string | null }[]
    >`
      with ${baseUsers(f)}
      select e.props->>'source' as source,
        count(distinct e.user_id) filter (where e.name = 'paywall_shown')::int as shown,
        count(distinct e.user_id) filter (where e.name = 'purchase_started')::int as started,
        count(distinct e.user_id) filter (where e.name = 'purchase_completed')::int as purchased,
        count(distinct e.user_id) filter (where e.name = 'purchase_completed' and e.props->>'trial' = 'true')::int as trials,
        count(distinct e.user_id) filter (where e.name = 'purchase_cancelled')::int as cancelled,
        count(distinct e.user_id) filter (where e.name = 'purchase_failed')::int as failed,
        percentile_cont(0.5) within group (order by (e.props->>'seconds')::numeric)
          filter (where e.name = 'paywall_closed' and jsonb_typeof(e.props->'seconds') = 'number') as sec
      from user_events e join base b on b.id = e.user_id
      where e.name in ('paywall_shown', 'paywall_closed', 'purchase_started', 'purchase_completed', 'purchase_cancelled', 'purchase_failed')
        and e.props->>'source' is not null
      group by 1 order by shown desc, source`,
  ]);

  const { onboarding, ...summary } = summarize(facts, Date.now());
  const secOf = new Map(pageTimes.map((r) => [r.step, num(r.sec)]));
  return {
    ...summary,
    onboarding: {
      ...onboarding,
      steps: onboarding.steps.map((s) => ({ ...s, medianSec: secOf.get(s.step) ?? null })),
      answers: answers.filter((a) => (ONBOARDING_FUNNEL_STEPS as readonly string[]).includes(a.step)),
    },
    paywall: paywall.map(({ sec, ...p }) => ({ ...p, medianSec: num(sec) })),
    generatedAt: new Date().toISOString(),
  };
}

export async function getPeople(q: AnalyticsPeopleQuery): Promise<AnalyticsPeople> {
  let people = peopleAt(await loadFacts(q), q.group, q.step, Date.now());
  if (q.group === "paywall") {
    const seen = await sql<{ user_id: string }[]>`
      select user_id from user_events where name in ('paywall_shown', 'purchase_completed') and props->>'source' = ${q.step}
      group by user_id having bool_or(name = 'paywall_shown') and not bool_or(name = 'purchase_completed')`;
    const ids = new Set(seen.map((r) => r.user_id));
    people = people.filter((u) => ids.has(u.userId));
  }
  return {
    items: people.slice((q.page - 1) * q.pageSize, q.page * q.pageSize).map((u) => ({
      userId: u.userId,
      name: u.name,
      email: u.email,
      isAnonymous: u.isAnonymous,
      installedAt: u.installedAt.toISOString(),
      lastSeenAt: u.lastSeenAt.toISOString(),
      platform: u.platform,
      country: u.country,
      source: u.source,
      level: u.level as CefrLevel | null,
    })),
    page: q.page,
    pageSize: q.pageSize,
    total: people.length,
  };
}

/**
 * GERİ DÖNÜŞ — tam N. günde (UTC takvim günü) yeniden açanlar. Payda, o günü YAŞAMIŞ olanlardır:
 * dün gelen kullanıcı 7. gün oranını düşürmez. Bugün henüz bitmediği için sayılmaz.
 */
export async function getRetention(q: AnalyticsRetentionQuery): Promise<AnalyticsRetention> {
  const rows = await sql<{ start: string | null; users: number; day: number; eligible: number; active: number }[]>`
    with ${baseUsers(q)}, ${activity()},
    u as (select id, (created_at at time zone 'UTC')::date as born from base),
    days as (select distinct user_id, (at at time zone 'UTC')::date as day from activity),
    marks as (select unnest(string_to_array(${RETENTION_DAYS.join(",")}, ',')::int[]) as n),
    cells as (
      select u.id, u.born, date_trunc(${q.by}, u.born::timestamp)::date as start, m.n,
        u.born + m.n < (now() at time zone 'UTC')::date as eligible,
        d.day is not null as active
      from u cross join marks m left join days d on d.user_id = u.id and d.day = u.born + m.n
    )
    select to_char(start, 'YYYY-MM-DD') as start, n as day, count(*)::int as users,
      count(*) filter (where eligible)::int as eligible,
      count(*) filter (where eligible and active)::int as active
    from cells group by grouping sets ((start, n), (n)) order by start desc nulls first, n`;

  const cell = ({ day, eligible, active }: (typeof rows)[number]) => ({ day, eligible, active });
  const cohorts = new Map<string, AnalyticsRetention["cohorts"][number]>();
  for (const r of rows) {
    if (r.start === null) continue;
    const c = cohorts.get(r.start) ?? { start: r.start, users: r.users, cells: [] };
    c.cells.push(cell(r));
    cohorts.set(r.start, c);
  }
  return { overall: rows.filter((r) => r.start === null).map(cell), cohorts: [...cohorts.values()] };
}

export async function getEvents(q: AnalyticsEventsQuery): Promise<AnalyticsEvents> {
  const like = `%${q.q.replace(/[\\%_]/g, "\\$&")}%`;
  const from = sql`
    from user_events e
    left join auth.users u on u.id = e.user_id
    left join user_profiles p on p.user_id = e.user_id
    where true
      ${q.days > 0 ? sql`and e.at > now() - make_interval(days => ${q.days})` : sql``}
      ${q.q ? sql`and (p.display_name ilike ${like} or u.email ilike ${like} or e.user_id::text ilike ${like})` : sql``}`;
  const named = q.name === "all" ? sql`` : sql`and e.name = ${q.name}`;
  const [names, items] = await Promise.all([
    sql<{ name: string; count: number; users: number }[]>`
      select e.name, count(*)::int as count, count(distinct e.user_id)::int as users ${from} group by e.name order by count desc, e.name`,
    sql<EventRow[]>`
      select e.id, e.name, e.at, e.session_id, e.props, e.user_id, p.display_name, u.email ${from} ${named}
      order by e.at desc, e.id desc limit ${q.pageSize} offset ${(q.page - 1) * q.pageSize}`,
  ]);
  return {
    names,
    items: items.map((r) => ({ ...eventView(r), userId: r.user_id, userName: r.display_name, email: r.email || null })),
    page: q.page,
    pageSize: q.pageSize,
    total: names.reduce((sum, x) => (q.name === "all" || q.name === x.name ? sum + x.count : sum), 0),
  };
}

interface EventRow {
  id: string | number;
  name: string;
  at: string;
  session_id: string;
  props: Record<string, unknown>;
  user_id: string;
  display_name: string | null;
  email: string | null;
}

/** bigserial postgres-js'te metin gelir */
export const eventView = (r: Pick<EventRow, "id" | "name" | "at" | "session_id" | "props">) => ({
  id: Number(r.id),
  name: r.name,
  at: toDate(r.at).toISOString(),
  sessionId: r.session_id,
  props: r.props,
});

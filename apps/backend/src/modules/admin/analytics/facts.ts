import {
  FIRST_LESSON_STEPS,
  ONBOARDING_FUNNEL_STEPS,
  SOURCE_ORGANIC,
  SOURCE_UNKNOWN,
  type AnalyticsFilter,
} from "@glotmate/contracts";
import { sql } from "../../../db/client.js";

/**
 * KULLANICI BAŞINA TEK SATIR — huninin, "burada kalanlar" listesinin ve kaynak tablosunun ortak
 * girdisi. Sayılar ve liste AYNI satırlardan türediği için birbirini tutar; hesap saf kodda
 * (`summary.ts`) durur ve DB'siz sınanır.
 *
 * Kim sayılır: süzgece uyan kullanıcılar; operatör (admin) hesapları HARİÇ. Mevcut hesabına
 * giriş yapan kişinin geçici misafiri (`account_switched`) de hariç — o kayıp bir kullanıcı değil.
 * Olay göndermeyen eski sürümler profil/oturum/ilerleme tablolarından sayılır.
 */
export interface UserFacts {
  userId: string;
  email: string | null;
  name: string | null;
  level: string | null;
  isAnonymous: boolean;
  installedAt: Date;
  lastSeenAt: Date;
  platform: string | null;
  country: string | null;
  source: string;
  campaign: string | null;
  onboardedAt: Date | null;
  startedAt: Date | null;
  spokeAt: Date | null;
  completedAt: Date | null;
  /** Onboarding'de en ileri sayfanın sırası; adım bildirmeyen sürümde null */
  onboardingIndex: number | null;
  onboardingFinished: boolean;
  /** İlk dersinde en ileri vardığı basamağın sırası; hiç ders açmadıysa null */
  firstLessonIndex: number | null;
  lastScreen: string | null;
  returned: boolean;
  paywallSeen: boolean;
  purchasedAt: Date | null;
}

const step = (s: (typeof FIRST_LESSON_STEPS)[number]) => FIRST_LESSON_STEPS.indexOf(s);

/** Süzgece uyan kullanıcılar — bütün analiz sorguları bu CTE'nin üstüne kurulur */
export function baseUsers(f: AnalyticsFilter) {
  const eq = (value: string, column: ReturnType<typeof sql>) =>
    value === "all" ? sql`` : value === SOURCE_UNKNOWN ? sql`and ${column} is null` : sql`and ${column} = ${value}`;
  return sql`
    base as (
      select u.id, u.email, u.created_at, coalesce(u.is_anonymous, false) as is_anonymous,
        p.display_name, p.cefr_level, p.created_at as onboarded_at,
        i.platform, i.country, i.acq_campaign,
        case when i.acq_status is null then ${SOURCE_UNKNOWN} when i.acq_status = 'organic' then ${SOURCE_ORGANIC} else i.acq_source end as source
      from auth.users u
      left join user_profiles p on p.user_id = u.id
      left join user_installs i on i.user_id = u.id
      where coalesce(u.raw_app_meta_data->>'role', '') <> 'admin'
        and not exists (select 1 from user_events e where e.user_id = u.id and e.name = 'account_switched')
        ${f.days > 0 ? sql`and u.created_at > now() - make_interval(days => ${f.days})` : sql``}
        ${f.platform === "all" ? sql`` : sql`and i.platform = ${f.platform}`}
        ${eq(f.country, sql`i.country`)}
        ${eq(f.appVersion, sql`i.app_version`)}
        ${
          f.source === "all"
            ? sql``
            : f.source === SOURCE_UNKNOWN
              ? sql`and i.acq_status is null`
              : f.source === SOURCE_ORGANIC
                ? sql`and i.acq_status = 'organic'`
                : sql`and i.acq_status = 'paid' and i.acq_source = ${f.source}`
        }
    )`;
}

/** Kullanıcının uygulamada GÖRÜNDÜĞÜ anlar: olaylar + oturum açılışları + öğrenci sözleri */
export const activity = () => sql`
    activity as (
      select e.user_id, e.at from user_events e join base b on b.id = e.user_id
      union all
      select s.user_id, s.started_at from sessions s join base b on b.id = s.user_id
      union all
      select s.user_id, t.created_at from transcript_turns t join sessions s on s.id = t.session_id join base b on b.id = s.user_id
        where t.role = 'user'
    )`;

/** Drizzle sürücünün tarih çeviricisini kapatır: ham `sql` satırlarında zaman METİN gelir */
export function toDate(v: string): Date;
export function toDate(v: string | null): Date | null;
export function toDate(v: string | null): Date | null {
  return v === null ? null : new Date(v);
}

interface FactsRow {
  id: string;
  email: string | null;
  display_name: string | null;
  cefr_level: string | null;
  is_anonymous: boolean;
  created_at: string;
  last_seen: string | null;
  returned: boolean | null;
  platform: string | null;
  country: string | null;
  source: string;
  acq_campaign: string | null;
  onboarded_at: string | null;
  started_at: string | null;
  spoke_at: string | null;
  completed_at: string | null;
  onboarding_index: number | null;
  onboarding_finished: boolean | null;
  first_lesson_index: number | null;
  last_screen: string | null;
  paywall_seen: boolean | null;
  purchased_at: string | null;
}

export async function loadFacts(f: AnalyticsFilter): Promise<UserFacts[]> {
  const rows = await sql<FactsRow[]>`
    with ${baseUsers(f)}, ${activity()},
    seen as (
      select a.user_id, max(a.at) as last_seen,
        bool_or((a.at at time zone 'UTC')::date > (b.created_at at time zone 'UTC')::date) as returned
      from activity a join base b on b.id = a.user_id group by a.user_id
    ),
    ev as (
      select e.user_id,
        max(array_position(string_to_array(${ONBOARDING_FUNNEL_STEPS.join(",")}, ','), e.props->>'step') - 1)
          filter (where e.name = 'onboarding_step') as onboarding_index,
        bool_or(e.name = 'onboarding_done') as onboarding_finished,
        (array_agg(e.props->>'screen' order by e.at desc, e.id desc) filter (where e.name = 'screen_view'))[1] as last_screen,
        bool_or(e.name = 'paywall_shown') as paywall_seen,
        bool_or(e.name = 'lesson_opened') as lesson_opened,
        min(e.at) filter (where e.name = 'purchase_completed') as purchased_at
      from user_events e join base b on b.id = e.user_id group by e.user_id
    ),
    sess as (
      select s.id, s.user_id, s.catalog_lesson_id, s.started_at, s.position,
        first_value(s.catalog_lesson_id) over (
          partition by s.user_id order by (s.catalog_lesson_id is null), s.started_at
        ) as first_lesson
      from sessions s join base b on b.id = s.user_id
    ),
    turn as (
      select t.session_id, min(t.created_at) as spoke_at, bool_or(t.source = 'drill') as drilled
      from transcript_turns t join sess on sess.id = t.session_id
      where t.role = 'user' group by t.session_id
    ),
    used as (
      select sess.user_id, min(sess.started_at) as started_at, min(turn.spoke_at) as spoke_at,
        min(sess.first_lesson) as first_lesson,
        max(case
          when sess.position->>'phase' = 'wrapup' then ${step("wrapup")}::int
          when sess.position->>'phase' = 'practice' then ${step("roleplay")}::int
          when sess.position->>'awaiting' = 'drills' or sess.position ? 'drill' or turn.drilled then ${step("drills")}::int
          when turn.spoke_at is not null then ${step("spoke")}::int
          else ${step("started")}::int
        end) filter (where sess.catalog_lesson_id = sess.first_lesson) as lesson_index
      from sess left join turn on turn.session_id = sess.id group by sess.user_id
    ),
    done as (
      select lp.user_id, min(lp.completed_at) as completed_at, array_agg(lp.catalog_lesson_id) as lessons
      from lesson_progress lp join base b on b.id = lp.user_id
      where lp.status = 'completed' group by lp.user_id
    )
    select b.*, seen.last_seen, seen.returned, ev.onboarding_index, ev.onboarding_finished, ev.last_screen, ev.paywall_seen,
      used.started_at, used.spoke_at, done.completed_at,
      case
        when used.first_lesson = any(done.lessons) then ${step("completed")}::int
        when used.lesson_index is not null then used.lesson_index
        when ev.lesson_opened then ${step("opened")}::int
      end as first_lesson_index,
      -- Mağazadan alınmış Pro (operatörün verdiği tanıma SAYILMAZ)
      coalesce(ev.purchased_at, case when ent.rc_active or ent.rc_product_id is not null then ent.updated_at end) as purchased_at
    from base b
    left join seen on seen.user_id = b.id
    left join ev on ev.user_id = b.id
    left join used on used.user_id = b.id
    left join done on done.user_id = b.id
    left join user_entitlements ent on ent.user_id = b.id
    order by b.created_at desc, b.id`;

  return rows.map((r) => {
    const installedAt = toDate(r.created_at);
    const lastSeen = toDate(r.last_seen);
    return {
      userId: r.id,
      email: r.email || null,
      name: r.display_name,
      level: r.cefr_level,
      isAnonymous: r.is_anonymous,
      installedAt,
      lastSeenAt: lastSeen && lastSeen > installedAt ? lastSeen : installedAt,
      platform: r.platform,
      country: r.country,
      source: r.source,
      campaign: r.acq_campaign,
      onboardedAt: toDate(r.onboarded_at),
      startedAt: toDate(r.started_at),
      spokeAt: toDate(r.spoke_at),
      completedAt: toDate(r.completed_at),
      onboardingIndex: r.onboarding_index,
      onboardingFinished: r.onboarding_finished === true,
      firstLessonIndex: r.first_lesson_index,
      lastScreen: r.last_screen,
      returned: r.returned === true,
      paywallSeen: r.paywall_seen === true,
      purchasedAt: toDate(r.purchased_at),
    };
  });
}

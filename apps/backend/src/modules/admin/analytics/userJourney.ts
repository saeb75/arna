import {
  JOURNEY_STAGES,
  ONBOARDING_FUNNEL_STEPS,
  SOURCE_ORGANIC,
  SOURCE_UNKNOWN,
  type UserJourney,
} from "@glotmate/contracts";
import { eq } from "drizzle-orm";
import { db, sql } from "../../../db/client.js";
import { userInstalls } from "../../../db/schema.js";
import { AdminError } from "../queries.js";
import { toDate } from "./facts.js";
import { eventView } from "./index.js";

const PAGE = 200;
const iso = (d: string | null | undefined) => (d ? toDate(d).toISOString() : null);

/** Tek kullanıcının yolculuğu — kullanıcı ayrıntısındaki "Journey" sekmesi */
export async function getUserJourney(userId: string, before?: number): Promise<UserJourney> {
  const [[at], [install], events] = await Promise.all([
    sql<
      {
        installed: string;
        onboarded: string | null;
        started: string | null;
        spoke: string | null;
        completed: string | null;
        purchased: string | null;
        last_seen: string | null;
        step: number | null;
        finished: boolean | null;
      }[]
    >`
      select u.created_at as installed,
        (select created_at from user_profiles where user_id = u.id) as onboarded,
        (select min(started_at) from sessions where user_id = u.id) as started,
        (select min(t.created_at) from transcript_turns t join sessions s on s.id = t.session_id where s.user_id = u.id and t.role = 'user') as spoke,
        (select min(completed_at) from lesson_progress where user_id = u.id and status = 'completed') as completed,
        coalesce(
          (select min(e.at) from user_events e where e.user_id = u.id and e.name = 'purchase_completed'),
          (select updated_at from user_entitlements where user_id = u.id and (rc_active or rc_product_id is not null))
        ) as purchased,
        greatest(
          (select max(e.at) from user_events e where e.user_id = u.id),
          (select max(started_at) from sessions where user_id = u.id),
          (select max(t.created_at) from transcript_turns t join sessions s on s.id = t.session_id where s.user_id = u.id)
        ) as last_seen,
        (select max(array_position(string_to_array(${ONBOARDING_FUNNEL_STEPS.join(",")}, ','), e.props->>'step') - 1)
          from user_events e where e.user_id = u.id and e.name = 'onboarding_step') as step,
        exists (select 1 from user_events e where e.user_id = u.id and e.name = 'onboarding_done') as finished
      from auth.users u where u.id = ${userId}::uuid`,
    db.select().from(userInstalls).where(eq(userInstalls.userId, userId)).limit(1),
    // İmleç (at, id): olaylar toplu ve geç gelebilir — id sırası zaman sırası değildir
    sql<{ id: string; name: string; at: string; session_id: string; props: Record<string, unknown> }[]>`
      select id, name, at, session_id, props from user_events
      where user_id = ${userId}::uuid
        ${before ? sql`and (at, id) < (select at, id from user_events where id = ${before} and user_id = ${userId}::uuid)` : sql``}
      order by at desc, id desc limit ${PAGE + 1}`,
  ]);
  if (!at) throw new AdminError("not_found");

  const times = [at.installed, at.onboarded, at.started, at.spoke, at.completed];
  const furthest = times.reduce((far, t, i) => (t ? i : far), 0);
  const page = events.slice(0, PAGE);
  return {
    stages: JOURNEY_STAGES.map((stage, i) => ({ stage, reached: i <= furthest, at: iso(times[i]) })),
    onboardingStep: at.step === null ? null : ONBOARDING_FUNNEL_STEPS[at.step]!,
    onboardingFinished: at.finished === true,
    purchasedAt: iso(at.purchased),
    lastSeenAt: iso(at.last_seen),
    install: install
      ? {
          platform: install.platform,
          appVersion: install.appVersion,
          firstAppVersion: install.firstAppVersion,
          country: install.country,
          locale: install.locale,
          source:
            install.acqStatus === null ? SOURCE_UNKNOWN : install.acqStatus === "organic" ? SOURCE_ORGANIC : install.acqSource!,
          campaign: install.acqCampaign,
          adGroup: install.acqAdGroup,
          creative: install.acqCreative,
        }
      : null,
    events: page.map(eventView),
    nextBefore: events.length > PAGE ? Number(page.at(-1)!.id) : null,
  };
}

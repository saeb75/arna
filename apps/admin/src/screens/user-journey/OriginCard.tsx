import type { UserJourney } from "@glotmate/contracts";
import { Panel } from "@/components/analytics/Panel";
import { countryLabel, platformLabel, sourceLabel } from "@/lib/analytics";
import { formatRelative } from "@/lib/labels";

/** Nereden geldi + cihaz. Boş alan satır açmaz. */
export function OriginCard({ journey }: { journey: UserJourney }) {
  const i = journey.install;
  const version = i?.appVersion && i.firstAppVersion && i.firstAppVersion !== i.appVersion ? `${i.appVersion} (first ${i.firstAppVersion})` : i?.appVersion;
  const rows: [string, string | null | undefined][] = [
    ["Source", sourceLabel(i?.source ?? "unknown")],
    ["Campaign", i?.campaign],
    ["Ad group", i?.adGroup],
    ["Creative", i?.creative],
    ["Platform", i?.platform && platformLabel(i.platform)],
    ["App version", version],
    ["Country", i?.country && countryLabel(i.country)],
    ["Phone language", i?.locale],
    ["Last seen", journey.lastSeenAt && formatRelative(journey.lastSeenAt)],
  ];
  return (
    <Panel title="Where they came from">
      <dl className="grid grid-cols-[8rem_1fr] gap-x-4 gap-y-2.5 text-sm">
        {rows
          .filter(([, value]) => value)
          .map(([label, value]) => (
            <div key={label} className="contents">
              <dt className="text-muted-foreground">{label}</dt>
              <dd className="min-w-0 break-words">{value}</dd>
            </div>
          ))}
      </dl>
    </Panel>
  );
}

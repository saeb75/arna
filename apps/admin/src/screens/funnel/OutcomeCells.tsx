import { percentText, share } from "@/lib/analytics";

interface Outcome {
  users: number;
  onboarded: number;
  completed: number;
  returned: number;
  purchased: number;
}

/** Kaynak ve kampanya satırlarının ortak sayı hücreleri: kişi + o satırın içindeki payı */
export function OutcomeCells({ row }: { row: Outcome }) {
  return (
    <>
      <td className="py-1.5 text-right tabular-nums">{row.users}</td>
      {([row.onboarded, row.completed, row.returned, row.purchased] as const).map((n, i) => (
        <td key={i} className="py-1.5 text-right tabular-nums">
          {n} <span className="inline-block w-10 text-xs text-muted-foreground">{percentText(share(n, row.users))}</span>
        </td>
      ))}
    </>
  );
}

import { formatDate } from "@/lib/labels";
import { describeSeats, formatCount, type SeatSummary } from "@/lib/seats";
import { cx } from "./ui";

/** Compact seat summary for table cells. */
export function SeatSummaryCell({ summary, confirmedAt }: { summary: SeatSummary; confirmedAt: Date | null }) {
  const { headline, detail } = describeSeats(summary);
  const over = summary.model === "SEAT_BASED" && (summary.overCapacity ?? 0) > 0;
  return (
    <div className="min-w-[11rem]">
      <div className={cx("font-medium", over ? "text-red-800" : "text-slate-900")}>
        {over && (
          <span aria-hidden className="mr-1">
            ⚠
          </span>
        )}
        {headline}
      </div>
      {detail && <div className="text-xs text-slate-600">{detail}</div>}
      {summary.model === "SEAT_BASED" && (
        <div className="text-xs text-slate-500">Confirmed: {confirmedAt ? formatDate(confirmedAt) : "Never"}</div>
      )}
    </div>
  );
}

function Stat({ label, value, tone }: { label: string; value: string; tone?: "danger" | "muted" }) {
  return (
    <div className="rounded-md border border-slate-200 bg-slate-50 px-4 py-3">
      <dt className="text-xs font-medium uppercase tracking-wide text-slate-600">{label}</dt>
      <dd
        className={cx(
          "mt-1 text-2xl font-semibold tabular-nums",
          tone === "danger" ? "text-red-800" : tone === "muted" ? "text-slate-500" : "text-slate-900",
        )}
      >
        {value}
      </dd>
    </div>
  );
}

/** Full seat breakdown for the detail page, adapted to the license model. */
export function SeatBreakdown({
  summary,
  confirmedAt,
  confirmedBy,
}: {
  summary: SeatSummary;
  confirmedAt: Date | null;
  confirmedBy: string | null;
}) {
  if (summary.model === "UNLIMITED") {
    return (
      <dl className="grid gap-3 sm:grid-cols-3">
        <Stat label="Capacity" value="Unlimited" />
      </dl>
    );
  }
  if (summary.model === "UNKNOWN") {
    return (
      <p className="text-sm text-slate-700">
        The license model is <strong>Unknown</strong>, so seat figures are not tracked. An editor can set the license
        model to Seat-based to record purchased and assigned seats.
      </p>
    );
  }
  const over = summary.overCapacity ?? 0;
  return (
    <div className="space-y-3">
      <dl className="grid gap-3 sm:grid-cols-3">
        <Stat label="Purchased" value={formatCount(summary.purchased)} tone={summary.purchased === null ? "muted" : undefined} />
        <Stat label="Assigned" value={formatCount(summary.assigned)} tone={summary.assigned === null ? "muted" : undefined} />
        <Stat label="Available" value={formatCount(summary.available)} tone={summary.available === null ? "muted" : undefined} />
      </dl>
      {over > 0 && (
        <p role="note" className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm font-medium text-red-900">
          <span aria-hidden>⚠ </span>
          {formatCount(over)} {over === 1 ? "seat" : "seats"} over capacity: more seats are assigned than purchased.
        </p>
      )}
      {summary.available === null && (
        <p className="text-sm text-slate-600">
          Available seats are unknown until both purchased and assigned figures are recorded.
        </p>
      )}
      <p className="text-sm text-slate-700">
        <span className="font-medium">Last confirmed:</span> {confirmedAt ? formatDate(confirmedAt) : "Never confirmed"}
        {confirmedAt && confirmedBy && <span className="text-slate-500"> by {confirmedBy}</span>}
      </p>
    </div>
  );
}

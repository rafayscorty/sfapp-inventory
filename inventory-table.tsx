import Link from "next/link";
import { inventoryHref, type InventoryFilters, type SortKey } from "@/lib/inventory-filters";
import type { InventoryRow } from "@/server/applications";
import { SeatSummaryCell } from "../seat-display";
import { StatusBadge, Tag } from "../ui";

const MAX_DEPARTMENT_TAGS = 3;

function SortHeader({ label, sortKey, filters }: { label: string; sortKey: SortKey; filters: InventoryFilters }) {
  const active = filters.sort === sortKey;
  const nextDir = active && filters.dir === "asc" ? "desc" : "asc";
  return (
    <th
      scope="col"
      aria-sort={active ? (filters.dir === "asc" ? "ascending" : "descending") : "none"}
      className="px-3 py-2.5 text-left font-semibold"
    >
      <Link
        href={inventoryHref(filters, { sort: sortKey, dir: nextDir })}
        scroll={false}
        className="inline-flex items-center gap-1 rounded hover:text-blue-800 hover:underline"
      >
        {label}
        <span aria-hidden className={active ? "text-blue-700" : "text-slate-400"}>
          {active ? (filters.dir === "asc" ? "▲" : "▼") : "↕"}
        </span>
        <span className="sr-only">
          {active ? `, sorted ${filters.dir === "asc" ? "ascending" : "descending"}. ` : ". "}
          Sort {nextDir === "asc" ? "ascending" : "descending"}
        </span>
      </Link>
    </th>
  );
}

export function InventoryTable({ rows, filters }: { rows: InventoryRow[]; filters: InventoryFilters }) {
  return (
    <div
      role="region"
      aria-labelledby="inventory-caption"
      tabIndex={0}
      className="overflow-x-auto rounded-lg border border-slate-200 bg-white shadow-sm"
    >
      <table className="min-w-[60rem] w-full border-collapse text-sm">
        <caption id="inventory-caption" className="sr-only">
          Applications. Seat figures are company-wide totals per application.
        </caption>
        <thead className="border-b border-slate-200 bg-slate-50 text-slate-700">
          <tr>
            <SortHeader label="Application" sortKey="name" filters={filters} />
            <SortHeader label="Category" sortKey="category" filters={filters} />
            <SortHeader label="Owner" sortKey="owner" filters={filters} />
            <th scope="col" className="px-3 py-2.5 text-left font-semibold">
              Used by
            </th>
            <SortHeader label="Status" sortKey="status" filters={filters} />
            <SortHeader label="Seats (company-wide)" sortKey="seats" filters={filters} />
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {rows.map((row) => {
            const extra = row.departments.length - MAX_DEPARTMENT_TAGS;
            return (
              <tr key={row.id} className="align-top hover:bg-slate-50">
                <td className="px-3 py-3">
                  <Link href={`/applications/${row.id}`} className="font-medium text-blue-800 hover:underline">
                    {row.name}
                  </Link>
                  <div className="text-xs text-slate-600">{row.vendor}</div>
                </td>
                <td className="px-3 py-3 text-slate-800">{row.category.name}</td>
                <td className="px-3 py-3 text-slate-800">{row.owningDepartment.name}</td>
                <td className="px-3 py-3">
                  <ul className="flex max-w-[16rem] flex-wrap gap-1" aria-label={`Departments using ${row.name}`}>
                    {row.departments.slice(0, MAX_DEPARTMENT_TAGS).map((d) => (
                      <li key={d.id}>
                        <Tag tone={d.id === row.owningDepartment.id ? "blue" : "slate"}>
                          {d.name}
                          {d.id === row.owningDepartment.id && <span className="sr-only"> (owner)</span>}
                        </Tag>
                      </li>
                    ))}
                    {extra > 0 && (
                      <li>
                        <Tag>
                          +{extra} more
                        </Tag>
                      </li>
                    )}
                  </ul>
                </td>
                <td className="px-3 py-3">
                  <StatusBadge status={row.status} />
                </td>
                <td className="px-3 py-3">
                  <SeatSummaryCell summary={row.seats} confirmedAt={row.seatsConfirmedAt} />
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

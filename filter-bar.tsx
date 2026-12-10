import Form from "next/form";
import Link from "next/link";
import { hasActiveFilters, type InventoryFilters } from "@/lib/inventory-filters";
import { LICENSE_LABELS, LICENSE_MODELS, LIFECYCLE_STATUSES, STATUS_LABELS } from "@/lib/labels";

type Option = { id: string; name: string };

const inputCls =
  "mt-1 block w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 shadow-sm";

/**
 * Filters are plain GET parameters, so filtered views are shareable URLs and
 * the form works before JavaScript loads. next/form adds client navigation.
 */
export function FilterBar({
  filters,
  departments,
  categories,
}: {
  filters: InventoryFilters;
  departments: Option[];
  categories: Option[];
}) {
  return (
    <Form
      action="/"
      // Remount when the URL changes so inputs reflect the active filters.
      key={JSON.stringify(filters)}
      role="search"
      aria-label="Filter applications"
      className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm"
    >
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-6">
        <div className="col-span-2">
          <label htmlFor="f-q" className="text-sm font-medium text-slate-800">
            Search
          </label>
          <input
            id="f-q"
            name="q"
            type="search"
            defaultValue={filters.q}
            placeholder="Name, vendor or description"
            className={inputCls}
          />
        </div>
        <SelectFilter id="f-department" name="department" label="Department" value={filters.departmentId} options={departments} />
        <SelectFilter id="f-category" name="category" label="Category" value={filters.categoryId} options={categories} />
        <SelectFilter
          id="f-status"
          name="status"
          label="Status"
          value={filters.status}
          options={LIFECYCLE_STATUSES.map((s) => ({ id: s, name: STATUS_LABELS[s] }))}
        />
        <SelectFilter
          id="f-license"
          name="license"
          label="License model"
          value={filters.license}
          options={LICENSE_MODELS.map((m) => ({ id: m, name: LICENSE_LABELS[m] }))}
        />
      </div>
      {filters.sort !== "name" && <input type="hidden" name="sort" value={filters.sort} />}
      {filters.dir !== "asc" && <input type="hidden" name="dir" value={filters.dir} />}
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <button
          type="submit"
          className="rounded-md bg-blue-700 px-3.5 py-2 text-sm font-medium text-white hover:bg-blue-800"
        >
          Apply filters
        </button>
        {hasActiveFilters(filters) && (
          <Link href="/" className="rounded-md px-3 py-2 text-sm font-medium text-blue-700 hover:bg-blue-50 hover:underline">
            Clear all filters
          </Link>
        )}
        <p className="ml-auto text-xs text-slate-500">Department matches any department that uses the application.</p>
      </div>
    </Form>
  );
}

function SelectFilter({
  id,
  name,
  label,
  value,
  options,
}: {
  id: string;
  name: string;
  label: string;
  value: string;
  options: Option[];
}) {
  return (
    <div>
      <label htmlFor={id} className="text-sm font-medium text-slate-800">
        {label}
      </label>
      <select id={id} name={name} defaultValue={value} className={inputCls}>
        <option value="">All</option>
        {options.map((o) => (
          <option key={o.id} value={o.id}>
            {o.name}
          </option>
        ))}
      </select>
    </div>
  );
}

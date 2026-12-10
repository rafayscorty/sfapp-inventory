"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState, useTransition, type ReactNode } from "react";
import { LICENSE_LABELS, LICENSE_MODELS, LIFECYCLE_STATUSES, STATUS_LABELS, formatDate } from "@/lib/labels";
import { describeSeats, formatCount, parseSeatInput, summarizeSeats } from "@/lib/seats";
import { applicationInputSchema, toFieldErrors, type FieldErrors } from "@/lib/validation";
import { saveApplicationAction } from "@/server/actions";
import type { DuplicateMatch } from "@/server/result";
import { Alert, Button, ButtonLink, Card, cx } from "./ui";

type Option = { id: string; name: string };

export type ApplicationFormValues = {
  name: string;
  vendor: string;
  description: string;
  websiteUrl: string;
  categoryId: string;
  owningDepartmentId: string;
  additionalDepartmentIds: string[];
  status: (typeof LIFECYCLE_STATUSES)[number];
  licenseModel: (typeof LICENSE_MODELS)[number];
  purchasedSeats: string;
  assignedSeats: string;
};

export type ExistingApplication = {
  id: string;
  updatedAt: string;
  licenseModel: (typeof LICENSE_MODELS)[number];
  purchasedSeats: number | null;
  assignedSeats: number | null;
  seatsConfirmedAt: string | null;
};

export const EMPTY_VALUES: ApplicationFormValues = {
  name: "",
  vendor: "",
  description: "",
  websiteUrl: "",
  categoryId: "",
  owningDepartmentId: "",
  additionalDepartmentIds: [],
  status: "ACTIVE",
  licenseModel: "SEAT_BASED",
  purchasedSeats: "",
  assignedSeats: "",
};

// Order used to focus the first invalid field and to list errors in the summary.
const FIELD_ORDER = [
  "name",
  "vendor",
  "description",
  "websiteUrl",
  "categoryId",
  "owningDepartmentId",
  "additionalDepartmentIds",
  "status",
  "licenseModel",
  "purchasedSeats",
  "assignedSeats",
] as const;

const FIELD_LABELS: Record<string, string> = {
  name: "Name",
  vendor: "Vendor",
  description: "Description",
  websiteUrl: "Website",
  categoryId: "Category",
  owningDepartmentId: "Owning department",
  additionalDepartmentIds: "Also used by",
  status: "Lifecycle status",
  licenseModel: "License model",
  purchasedSeats: "Purchased seats",
  assignedSeats: "Assigned seats",
};

const inputCls = (invalid: boolean) =>
  cx(
    "mt-1 block w-full rounded-md border bg-white px-3 py-2 text-sm text-slate-900 shadow-sm",
    invalid ? "border-red-600 ring-1 ring-red-600" : "border-slate-300",
  );

export function ApplicationForm({
  initialValues,
  existing,
  departments,
  categories,
}: {
  initialValues: ApplicationFormValues;
  existing: ExistingApplication | null;
  departments: Option[];
  categories: Option[];
}) {
  const router = useRouter();
  const [values, setValues] = useState(initialValues);
  // Errors appear after the first submit attempt, then update live as the user edits.
  // (Validating on blur would insert messages that shift the submit button mid-click.)
  const [submitted, setSubmitted] = useState(false);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [duplicates, setDuplicates] = useState<DuplicateMatch[] | null>(null);
  const [confirmSeats, setConfirmSeats] = useState(false);
  const [pending, startTransition] = useTransition();
  const summaryRef = useRef<HTMLDivElement>(null);
  const duplicatesRef = useRef<HTMLDivElement>(null);

  const isEdit = existing !== null;
  const seatBased = values.licenseModel === "SEAT_BASED";
  const fieldId = (name: string) => `app-${name}`;

  function payload(acknowledgedDuplicateIds: string[] = []) {
    return {
      ...values,
      id: existing?.id,
      expectedUpdatedAt: existing?.updatedAt,
      confirmSeats: seatBased && confirmSeats,
      acknowledgedDuplicateIds,
    };
  }

  function validate(next: ApplicationFormValues): FieldErrors {
    const parsed = applicationInputSchema.safeParse({ ...next, confirmSeats: false });
    return parsed.success ? {} : toFieldErrors(parsed.error);
  }

  function update<K extends keyof ApplicationFormValues>(key: K, value: ApplicationFormValues[K]) {
    const next = { ...values, [key]: value };
    // The owner is always a using department; don't list it twice.
    if (key === "owningDepartmentId") {
      next.additionalDepartmentIds = values.additionalDepartmentIds.filter((id) => id !== value);
    }
    setValues(next);
    if (submitted) setErrors(validate(next));
    if (key === "name" || key === "vendor") setDuplicates(null);
  }

  function focusSummary() {
    requestAnimationFrame(() => summaryRef.current?.focus());
  }

  function submit(acknowledgedDuplicateIds: string[] = []) {
    setFormError(null);
    setSubmitted(true);
    const clientErrors = validate(values);
    setErrors(clientErrors);
    if (Object.keys(clientErrors).length) {
      focusSummary();
      return;
    }
    startTransition(async () => {
      try {
        const result = await saveApplicationAction(payload(acknowledgedDuplicateIds));
        if (result.ok) {
          router.push(`/applications/${result.id}?saved=${result.created ? "created" : "updated"}`);
          router.refresh();
          return;
        }
        if (result.kind === "duplicate" && result.duplicates) {
          setDuplicates(result.duplicates);
          requestAnimationFrame(() => duplicatesRef.current?.focus());
          return;
        }
        if (result.kind === "validation" && result.fieldErrors && Object.keys(result.fieldErrors).length) {
          setErrors(result.fieldErrors);
          focusSummary();
          return;
        }
        setFormError(result.message);
        focusSummary();
      } catch {
        setFormError("Could not reach the server, so nothing was saved. Check your connection and try again.");
        focusSummary();
      }
    });
  }

  const errorList = FIELD_ORDER.filter((f) => errors[f]);
  // Live seat preview, and whether the entered figures match what is stored.
  const parsedPurchased = parseSeatInput(values.purchasedSeats);
  const parsedAssigned = parseSeatInput(values.assignedSeats);
  const seatInputsValid = seatBased && parsedPurchased.ok && parsedAssigned.ok;
  const enteredPurchased = parsedPurchased.ok ? parsedPurchased.value : undefined;
  const enteredAssigned = parsedAssigned.ok ? parsedAssigned.value : undefined;
  const previewSummary = seatInputsValid
    ? summarizeSeats({
        licenseModel: "SEAT_BASED",
        purchasedSeats: enteredPurchased ?? null,
        assignedSeats: enteredAssigned ?? null,
      })
    : null;
  const willClearSeats =
    isEdit &&
    !seatBased &&
    existing.licenseModel === "SEAT_BASED" &&
    (existing.purchasedSeats !== null || existing.assignedSeats !== null);
  const seatsUnchanged =
    isEdit &&
    seatInputsValid &&
    existing.licenseModel === "SEAT_BASED" &&
    enteredPurchased === existing.purchasedSeats &&
    enteredAssigned === existing.assignedSeats;

  const describedBy = (name: string, hint?: boolean) =>
    [hint ? `${fieldId(name)}-hint` : null, errors[name] ? `${fieldId(name)}-error` : null].filter(Boolean).join(" ") ||
    undefined;

  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
      className="space-y-6"
      aria-busy={pending}
    >
      <div ref={summaryRef} tabIndex={-1} className="outline-none">
        {errorList.length > 0 && (
          <Alert tone="error" role="alert" title="There is a problem">
            <ul className="list-disc space-y-1 pl-5">
              {errorList.map((f) => (
                <li key={f}>
                  <a
                    href={`#${fieldId(f)}`}
                    className="underline"
                    onClick={(e) => {
                      e.preventDefault();
                      document.getElementById(fieldId(f))?.focus();
                    }}
                  >
                    {FIELD_LABELS[f]}: {errors[f]}
                  </a>
                </li>
              ))}
            </ul>
          </Alert>
        )}
        {formError && (
          <Alert tone="error" role="alert" title="Your changes were not saved" className={errorList.length ? "mt-3" : ""}>
            {formError}
          </Alert>
        )}
      </div>

      {duplicates && (
        <div ref={duplicatesRef} tabIndex={-1} className="outline-none">
          <Alert tone="warning" role="alert" title="This may already be in the inventory">
            <p>
              {duplicates.length === 1 ? "An application" : `${duplicates.length} applications`} with the same name and
              vendor already {duplicates.length === 1 ? "exists" : "exist"}. Check{" "}
              {duplicates.length === 1 ? "it" : "them"} before saving.
            </p>
            <ul className="mt-3 space-y-2">
              {duplicates.map((d) => (
                <li key={d.id} className="rounded border border-amber-200 bg-white px-3 py-2 text-slate-800">
                  <Link href={`/applications/${d.id}`} target="_blank" className="font-medium text-blue-700 underline">
                    {d.name}
                    <span className="sr-only"> (opens in a new tab)</span>
                  </Link>{" "}
                  <span className="text-slate-600">by {d.vendor}</span>
                  <div className="text-xs text-slate-600">
                    {d.categoryName} · Owned by {d.owningDepartmentName} ·{" "}
                    {STATUS_LABELS[d.status as keyof typeof STATUS_LABELS] ?? d.status}
                    {d.archived && " · Archived"}
                  </div>
                </li>
              ))}
            </ul>
            <p className="mt-3">
              If this is a different subscription or instance (for example, a separate contract or region), you can
              save it as a separate application.
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Button disabled={pending} onClick={() => submit(duplicates.map((d) => d.id))}>
                {pending ? "Saving…" : "Save as a separate application"}
              </Button>
              <Button variant="secondary" disabled={pending} onClick={() => setDuplicates(null)}>
                Go back and edit
              </Button>
            </div>
          </Alert>
        </div>
      )}

      <p className="text-sm text-slate-600">
        Fields marked <span className="font-semibold text-red-700">*</span> are required.
      </p>

      <Card className="space-y-5 p-5" aria-labelledby="sec-basics">
        <h2 id="sec-basics" className="text-base font-semibold">
          Basics
        </h2>
        <div className="grid gap-5 sm:grid-cols-2">
          <TextField
            name="name"
            label="Name"
            required
            value={values.name}
            error={errors.name}
            onChange={(v) => update("name", v)}
            id={fieldId("name")}
            describedBy={describedBy("name")}
            maxLength={120}
          />
          <TextField
            name="vendor"
            label="Vendor"
            required
            value={values.vendor}
            error={errors.vendor}
            onChange={(v) => update("vendor", v)}
            id={fieldId("vendor")}
            describedBy={describedBy("vendor")}
            maxLength={120}
          />
        </div>
        <FieldShell
          id={fieldId("description")}
          label="Description"
          required
          hint="One or two sentences on what it is used for."
          error={errors.description}
        >
          <textarea
            id={fieldId("description")}
            name="description"
            rows={3}
            maxLength={1000}
            required
            aria-required
            aria-invalid={Boolean(errors.description)}
            aria-describedby={describedBy("description", true)}
            value={values.description}
            onChange={(e) => update("description", e.target.value)}
            className={inputCls(Boolean(errors.description))}
          />
        </FieldShell>
        <FieldShell
          id={fieldId("websiteUrl")}
          label="Website"
          hint="Optional. Must start with http:// or https://."
          error={errors.websiteUrl}
        >
          <input
            id={fieldId("websiteUrl")}
            name="websiteUrl"
            type="url"
            inputMode="url"
            autoComplete="url"
            placeholder="https://"
            aria-invalid={Boolean(errors.websiteUrl)}
            aria-describedby={describedBy("websiteUrl", true)}
            value={values.websiteUrl}
            onChange={(e) => update("websiteUrl", e.target.value)}
            className={inputCls(Boolean(errors.websiteUrl))}
          />
        </FieldShell>
        <div className="grid gap-5 sm:grid-cols-2">
          <SelectField
            id={fieldId("categoryId")}
            label="Category"
            required
            value={values.categoryId}
            error={errors.categoryId}
            describedBy={describedBy("categoryId")}
            onChange={(v) => update("categoryId", v)}
            placeholder="Choose a category"
            options={categories}
          />
          <SelectField
            id={fieldId("status")}
            label="Lifecycle status"
            required
            value={values.status}
            error={errors.status}
            describedBy={describedBy("status")}
            onChange={(v) => update("status", v as ApplicationFormValues["status"])}
            options={LIFECYCLE_STATUSES.map((s) => ({ id: s, name: STATUS_LABELS[s] }))}
          />
        </div>
      </Card>

      <Card className="space-y-5 p-5" aria-labelledby="sec-departments">
        <div>
          <h2 id="sec-departments" className="text-base font-semibold">
            Departments
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            The owning department is accountable for the application and is always listed as a user of it.
          </p>
        </div>
        <SelectField
          id={fieldId("owningDepartmentId")}
          label="Owning department"
          required
          value={values.owningDepartmentId}
          error={errors.owningDepartmentId}
          describedBy={describedBy("owningDepartmentId")}
          onChange={(v) => update("owningDepartmentId", v)}
          placeholder="Choose a department"
          options={departments}
          className="sm:max-w-sm"
        />
        <fieldset aria-describedby={describedBy("additionalDepartmentIds", true)}>
          <legend className="text-sm font-medium text-slate-800">Also used by</legend>
          <p id={`${fieldId("additionalDepartmentIds")}-hint`} className="text-sm text-slate-600">
            Select every other department whose people use this application.
          </p>
          {errors.additionalDepartmentIds && (
            <p id={`${fieldId("additionalDepartmentIds")}-error`} className="mt-1 text-sm font-medium text-red-700">
              {errors.additionalDepartmentIds}
            </p>
          )}
          <div id={fieldId("additionalDepartmentIds")} tabIndex={-1} className="mt-2 grid gap-1 sm:grid-cols-2 lg:grid-cols-3">
            {departments.map((d) => {
              const isOwner = d.id === values.owningDepartmentId;
              const checked = isOwner || values.additionalDepartmentIds.includes(d.id);
              return (
                <label
                  key={d.id}
                  className={cx(
                    "flex items-center gap-2 rounded px-2 py-1.5 text-sm",
                    isOwner ? "text-slate-500" : "hover:bg-slate-50",
                  )}
                >
                  <input
                    type="checkbox"
                    className="h-4 w-4 rounded border-slate-400"
                    checked={checked}
                    disabled={isOwner}
                    onChange={(e) =>
                      update(
                        "additionalDepartmentIds",
                        e.target.checked
                          ? [...values.additionalDepartmentIds, d.id]
                          : values.additionalDepartmentIds.filter((id) => id !== d.id),
                      )
                    }
                  />
                  {d.name}
                  {isOwner && <span className="text-xs">(owner)</span>}
                </label>
              );
            })}
          </div>
        </fieldset>
      </Card>

      <Card className="space-y-5 p-5" aria-labelledby="sec-license">
        <div>
          <h2 id="sec-license" className="text-base font-semibold">
            License and seats
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Seat figures are company-wide totals for this application, shared by every department that uses it.
          </p>
        </div>
        <fieldset>
          <legend className="text-sm font-medium text-slate-800">
            License model <span className="text-red-700" aria-hidden>*</span>
            <span className="sr-only"> (required)</span>
          </legend>
          <div id={fieldId("licenseModel")} tabIndex={-1} className="mt-2 flex flex-wrap gap-2">
            {LICENSE_MODELS.map((m) => (
              <label
                key={m}
                className={cx(
                  "flex cursor-pointer items-center gap-2 rounded-md border px-3 py-2 text-sm",
                  values.licenseModel === m ? "border-blue-600 bg-blue-50 text-blue-900" : "border-slate-300 bg-white",
                )}
              >
                <input
                  type="radio"
                  name="licenseModel"
                  value={m}
                  checked={values.licenseModel === m}
                  onChange={() => update("licenseModel", m)}
                  className="h-4 w-4"
                />
                {LICENSE_LABELS[m]}
              </label>
            ))}
          </div>
          {errors.licenseModel && <p className="mt-1 text-sm font-medium text-red-700">{errors.licenseModel}</p>}
        </fieldset>

        {willClearSeats && (
          <Alert tone="warning" role="status">
            Saving will clear the recorded seat figures ({formatCount(existing.purchasedSeats)} purchased,{" "}
            {formatCount(existing.assignedSeats)} assigned), because they only apply to seat-based licenses.
          </Alert>
        )}

        {seatBased && (
          <div className="space-y-4">
            <div className="grid gap-5 sm:grid-cols-2">
              <SeatField
                id={fieldId("purchasedSeats")}
                label="Purchased seats"
                hint="The capacity the company has bought. Leave blank if unknown."
                value={values.purchasedSeats}
                error={errors.purchasedSeats}
                describedBy={describedBy("purchasedSeats", true)}
                onChange={(v) => update("purchasedSeats", v)}
              />
              <SeatField
                id={fieldId("assignedSeats")}
                label="Assigned seats"
                hint="Seats allocated to people. Leave blank if unknown."
                value={values.assignedSeats}
                error={errors.assignedSeats}
                describedBy={describedBy("assignedSeats", true)}
                onChange={(v) => update("assignedSeats", v)}
              />
            </div>
            {previewSummary && (
              <p className="text-sm text-slate-700" aria-live="polite">
                <span className="font-medium">Result:</span> {describeSeats(previewSummary).headline}
                {previewSummary.model === "SEAT_BASED" && (previewSummary.overCapacity ?? 0) > 0 && (
                  <span className="text-slate-600"> — you can still save this to record the discrepancy.</span>
                )}
              </p>
            )}
            {isEdit && existing.licenseModel === "SEAT_BASED" && (
              <div className="rounded-md border border-slate-200 bg-slate-50 p-3 text-sm">
                <p className="text-slate-700">
                  <span className="font-medium">Last confirmed:</span>{" "}
                  {existing.seatsConfirmedAt ? formatDate(existing.seatsConfirmedAt) : "Never"}
                </p>
                {seatsUnchanged ? (
                  <label className="mt-2 flex items-start gap-2">
                    <input
                      type="checkbox"
                      className="mt-0.5 h-4 w-4 rounded border-slate-400"
                      checked={confirmSeats}
                      onChange={(e) => setConfirmSeats(e.target.checked)}
                    />
                    <span>These figures are still accurate. Record today as the confirmation date.</span>
                  </label>
                ) : (
                  <p className="mt-1 text-slate-600">Changed figures are recorded as confirmed today when you save.</p>
                )}
              </div>
            )}
          </div>
        )}
      </Card>

      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" disabled={pending}>
          {pending ? "Saving…" : isEdit ? "Save changes" : "Add application"}
        </Button>
        <ButtonLink href={isEdit ? `/applications/${existing.id}` : "/"} variant="secondary">
          Cancel
        </ButtonLink>
      </div>
    </form>
  );
}

function FieldShell({
  id,
  label,
  required,
  hint,
  error,
  children,
  className,
}: {
  id: string;
  label: string;
  required?: boolean;
  hint?: string;
  error?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={className}>
      <label htmlFor={id} className="text-sm font-medium text-slate-800">
        {label}
        {required && (
          <>
            {" "}
            <span className="text-red-700" aria-hidden>
              *
            </span>
            <span className="sr-only">(required)</span>
          </>
        )}
      </label>
      {hint && (
        <p id={`${id}-hint`} className="text-sm text-slate-600">
          {hint}
        </p>
      )}
      {children}
      {error && (
        <p id={`${id}-error`} className="mt-1 text-sm font-medium text-red-700">
          {error}
        </p>
      )}
    </div>
  );
}

function TextField(props: {
  id: string;
  name: string;
  label: string;
  required?: boolean;
  value: string;
  error?: string;
  describedBy?: string;
  maxLength?: number;
  onChange: (value: string) => void;
}) {
  return (
    <FieldShell id={props.id} label={props.label} required={props.required} error={props.error}>
      <input
        id={props.id}
        name={props.name}
        type="text"
        required={props.required}
        aria-required={props.required}
        aria-invalid={Boolean(props.error)}
        aria-describedby={props.describedBy}
        maxLength={props.maxLength}
        value={props.value}
        onChange={(e) => props.onChange(e.target.value)}
        className={inputCls(Boolean(props.error))}
      />
    </FieldShell>
  );
}

function SelectField(props: {
  id: string;
  label: string;
  required?: boolean;
  value: string;
  error?: string;
  describedBy?: string;
  placeholder?: string;
  options: Option[];
  className?: string;
  onChange: (value: string) => void;
}) {
  return (
    <FieldShell id={props.id} label={props.label} required={props.required} error={props.error} className={props.className}>
      <select
        id={props.id}
        required={props.required}
        aria-required={props.required}
        aria-invalid={Boolean(props.error)}
        aria-describedby={props.describedBy}
        value={props.value}
        onChange={(e) => props.onChange(e.target.value)}
        className={inputCls(Boolean(props.error))}
      >
        {props.placeholder && <option value="">{props.placeholder}</option>}
        {props.options.map((o) => (
          <option key={o.id} value={o.id}>
            {o.name}
          </option>
        ))}
      </select>
    </FieldShell>
  );
}

function SeatField(props: {
  id: string;
  label: string;
  hint: string;
  value: string;
  error?: string;
  describedBy?: string;
  onChange: (value: string) => void;
}) {
  return (
    <FieldShell id={props.id} label={props.label} hint={props.hint} error={props.error}>
      <input
        id={props.id}
        type="text"
        inputMode="numeric"
        autoComplete="off"
        placeholder="Unknown"
        aria-invalid={Boolean(props.error)}
        aria-describedby={props.describedBy}
        value={props.value}
        onChange={(e) => props.onChange(e.target.value)}
        className={cx(inputCls(Boolean(props.error)), "max-w-[12rem] tabular-nums")}
      />
    </FieldShell>
  );
}

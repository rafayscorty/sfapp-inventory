"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { createTaxonomyAction, renameTaxonomyAction } from "@/server/actions";
import { Alert, Button, cx } from "./ui";

type Item = { id: string; name: string; applicationCount: number };
type Kind = "department" | "category";

const inputCls = (invalid: boolean) =>
  cx(
    "block w-full rounded-md border bg-white px-3 py-2 text-sm shadow-sm",
    invalid ? "border-red-600 ring-1 ring-red-600" : "border-slate-300",
  );

export function TaxonomyManager({ kind, items }: { kind: Kind; items: Item[] }) {
  const noun = kind === "department" ? "department" : "category";
  const plural = kind === "department" ? "departments" : "categories";
  const filterParam = kind === "department" ? "department" : "category";
  const router = useRouter();
  const [status, setStatus] = useState<string | null>(null);

  return (
    <div className="space-y-6">
      <CreateForm
        kind={kind}
        noun={noun}
        onCreated={(name) => {
          setStatus(`Created ${noun} “${name}”.`);
          router.refresh();
        }}
      />
      <div role="status" aria-live="polite">
        {status && <Alert tone="success">{status}</Alert>}
      </div>

      {items.length === 0 ? (
        <p className="rounded-lg border border-dashed border-slate-300 bg-white px-6 py-10 text-center text-sm text-slate-600">
          No {plural} yet. Create the first one above.
        </p>
      ) : (
        <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white shadow-sm">
          <table className="w-full min-w-[32rem] text-sm">
            <caption className="sr-only">
              {plural}, with the number of applications in the inventory linked to each
            </caption>
            <thead className="border-b border-slate-200 bg-slate-50 text-left text-slate-700">
              <tr>
                <th scope="col" className="px-4 py-2.5 font-semibold">
                  Name
                </th>
                <th scope="col" className="px-4 py-2.5 font-semibold">
                  Applications
                </th>
                <th scope="col" className="px-4 py-2.5 text-right font-semibold">
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {items.map((item) => (
                <Row
                  key={item.id}
                  kind={kind}
                  noun={noun}
                  item={item}
                  href={`/?${filterParam}=${item.id}`}
                  onRenamed={(from, to) => {
                    setStatus(`Renamed “${from}” to “${to}”. Linked applications are unchanged.`);
                    router.refresh();
                  }}
                />
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function CreateForm({ kind, noun, onCreated }: { kind: Kind; noun: string; onCreated: (name: string) => void }) {
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const inputId = `new-${kind}`;

  return (
    <form
      noValidate
      className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm"
      onSubmit={(e) => {
        e.preventDefault();
        if (!name.trim()) {
          setError("Name is required.");
          return;
        }
        setError(null);
        startTransition(async () => {
          try {
            const result = await createTaxonomyAction(kind, name);
            if (result.ok) {
              onCreated(name.trim());
              setName("");
            } else {
              setError(result.fieldErrors?.name ?? result.message);
            }
          } catch {
            setError("Could not reach the server. Nothing was saved; please try again.");
          }
        });
      }}
    >
      <label htmlFor={inputId} className="text-sm font-medium text-slate-800">
        New {noun} name <span className="text-red-700" aria-hidden>*</span>
      </label>
      <div className="mt-1 flex flex-wrap gap-2">
        <input
          id={inputId}
          value={name}
          maxLength={80}
          required
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${inputId}-error` : undefined}
          onChange={(e) => setName(e.target.value)}
          className={cx(inputCls(Boolean(error)), "max-w-sm flex-1")}
        />
        <Button type="submit" disabled={pending}>
          {pending ? "Creating…" : `Create ${noun}`}
        </Button>
      </div>
      {error && (
        <p id={`${inputId}-error`} role="alert" className="mt-1 text-sm font-medium text-red-700">
          {error}
        </p>
      )}
    </form>
  );
}

function Row({
  kind,
  noun,
  item,
  href,
  onRenamed,
}: {
  kind: Kind;
  noun: string;
  item: Item;
  href: string;
  onRenamed: (from: string, to: string) => void;
}) {
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(item.name);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const renameButtonRef = useRef<HTMLButtonElement>(null);
  const inputId = `rename-${item.id}`;

  function cancel() {
    setEditing(false);
    setName(item.name);
    setError(null);
    requestAnimationFrame(() => renameButtonRef.current?.focus());
  }

  function save() {
    if (!name.trim()) {
      setError("Name is required.");
      return;
    }
    if (name.trim() === item.name) {
      cancel();
      return;
    }
    startTransition(async () => {
      try {
        const result = await renameTaxonomyAction(kind, item.id, name);
        if (result.ok) {
          setEditing(false);
          setError(null);
          onRenamed(item.name, name.trim());
          requestAnimationFrame(() => renameButtonRef.current?.focus());
        } else {
          setError(result.fieldErrors?.name ?? result.message);
        }
      } catch {
        setError("Could not reach the server. Nothing was saved; please try again.");
      }
    });
  }

  return (
    <tr className="align-top">
      <td className="px-4 py-3">
        {editing ? (
          <form
            noValidate
            onSubmit={(e) => {
              e.preventDefault();
              save();
            }}
            className="space-y-1"
          >
            <label htmlFor={inputId} className="sr-only">
              New name for {item.name}
            </label>
            <div className="flex flex-wrap gap-2">
              <input
                id={inputId}
                autoFocus
                value={name}
                maxLength={80}
                aria-invalid={Boolean(error)}
                aria-describedby={error ? `${inputId}-error` : undefined}
                onChange={(e) => setName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Escape") {
                    e.preventDefault();
                    cancel();
                  }
                }}
                className={cx(inputCls(Boolean(error)), "max-w-xs")}
              />
              <Button type="submit" disabled={pending}>
                {pending ? "Saving…" : "Save"}
              </Button>
              <Button variant="secondary" disabled={pending} onClick={cancel}>
                Cancel
              </Button>
            </div>
            {error && (
              <p id={`${inputId}-error`} role="alert" className="text-sm font-medium text-red-700">
                {error}
              </p>
            )}
          </form>
        ) : (
          <span className="font-medium text-slate-900">{item.name}</span>
        )}
      </td>
      <td className="px-4 py-3">
        <Link href={href} className="text-blue-700 hover:underline">
          {item.applicationCount} {item.applicationCount === 1 ? "application" : "applications"}
          <span className="sr-only"> for {item.name}</span>
        </Link>
      </td>
      <td className="px-4 py-3 text-right">
        {!editing && (
          <Button
            ref={renameButtonRef}
            variant="ghost"
            aria-label={`Rename ${noun} ${item.name}`}
            onClick={() => {
              setName(item.name);
              setEditing(true);
            }}
          >
            Rename
          </Button>
        )}
      </td>
    </tr>
  );
}

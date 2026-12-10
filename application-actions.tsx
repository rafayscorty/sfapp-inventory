"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { archiveApplicationAction, confirmSeatsAction, restoreApplicationAction } from "@/server/actions";
import type { Result } from "@/server/result";
import { Alert, Button } from "./ui";

type Feedback = { tone: "success" | "error"; message: string } | null;

function useServerAction() {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [feedback, setFeedback] = useState<Feedback>(null);

  function run(action: () => Promise<Result>, successMessage: string, onDone?: () => void) {
    setFeedback(null);
    startTransition(async () => {
      try {
        const result = await action();
        if (result.ok) {
          setFeedback({ tone: "success", message: successMessage });
          router.refresh();
        } else {
          setFeedback({ tone: "error", message: result.message });
        }
      } catch {
        setFeedback({ tone: "error", message: "Could not reach the server. Check your connection and try again." });
      } finally {
        onDone?.();
      }
    });
  }
  return { pending, feedback, run };
}

function FeedbackMessage({ feedback }: { feedback: Feedback }) {
  if (!feedback) return null;
  return (
    <Alert tone={feedback.tone} role={feedback.tone === "error" ? "alert" : "status"} className="mt-3">
      {feedback.message}
    </Alert>
  );
}

export function ConfirmSeatsButton({ id }: { id: string }) {
  const { pending, feedback, run } = useServerAction();
  return (
    <div>
      <Button
        variant="secondary"
        disabled={pending}
        onClick={() => run(() => confirmSeatsAction(id), "Seat figures confirmed as current today.")}
      >
        {pending ? "Confirming…" : "Confirm figures are current"}
      </Button>
      <FeedbackMessage feedback={feedback} />
    </div>
  );
}

export function RestoreButton({ id, name }: { id: string; name: string }) {
  const { pending, feedback, run } = useServerAction();
  return (
    <div>
      <Button
        variant="secondary"
        disabled={pending}
        aria-label={`Restore ${name}`}
        onClick={() => run(() => restoreApplicationAction(id), `${name} was restored to the inventory.`)}
      >
        {pending ? "Restoring…" : "Restore"}
      </Button>
      <FeedbackMessage feedback={feedback} />
    </div>
  );
}

/** Archive with an explicit confirmation step in an accessible modal dialog. */
export function ArchiveButton({ id, name }: { id: string; name: string }) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const { pending, feedback, run } = useServerAction();

  // Close the dialog if this component is hidden by a navigation (Activity keeps it mounted).
  useEffect(() => {
    const dialog = dialogRef.current;
    return () => dialog?.close();
  }, []);

  return (
    <div>
      <Button variant="secondary" className="text-red-800" onClick={() => dialogRef.current?.showModal()}>
        Archive…
      </Button>
      <FeedbackMessage feedback={feedback} />
      <dialog
        ref={dialogRef}
        aria-labelledby="archive-title"
        aria-describedby="archive-desc"
        className="m-auto w-[min(32rem,calc(100%-2rem))] rounded-lg p-0 shadow-xl"
      >
        <div className="p-6">
          <h2 id="archive-title" className="text-lg font-semibold">
            Archive {name}?
          </h2>
          <div id="archive-desc" className="mt-2 space-y-2 text-sm text-slate-700">
            <p>
              Archiving hides this application from the standard inventory and search. Its details and department
              links are kept, and an admin can restore it at any time from the Archived page.
            </p>
            <p>
              To record that the company has stopped using it but keep it discoverable, set its status to{" "}
              <strong>Retired</strong> instead.
            </p>
          </div>
          <div className="mt-6 flex flex-wrap justify-end gap-2">
            <Button variant="secondary" autoFocus disabled={pending} onClick={() => dialogRef.current?.close()}>
              Cancel
            </Button>
            <Button
              variant="danger"
              disabled={pending}
              onClick={() =>
                run(
                  () => archiveApplicationAction(id),
                  `${name} was archived. It is hidden from the inventory until an admin restores it.`,
                  () => dialogRef.current?.close(),
                )
              }
            >
              {pending ? "Archiving…" : "Archive application"}
            </Button>
          </div>
        </div>
      </dialog>
    </div>
  );
}

export function CopyLinkButton() {
  const [copied, setCopied] = useState(false);
  return (
    <Button
      variant="ghost"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(window.location.href.split("?")[0]);
          setCopied(true);
          setTimeout(() => setCopied(false), 2500);
        } catch {
          setCopied(false);
        }
      }}
    >
      <span aria-live="polite">{copied ? "Link copied" : "Copy link"}</span>
    </Button>
  );
}

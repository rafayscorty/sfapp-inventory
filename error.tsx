"use client";

import { Alert, Button } from "@/components/ui";

export default function AppError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="mx-auto max-w-lg py-12">
      <Alert tone="error" role="alert" title="Something went wrong">
        <p>The page could not be loaded. Try again, and contact IT if the problem continues.</p>
        {error.digest && <p className="mt-2 text-xs">Reference: {error.digest}</p>}
        <div className="mt-3">
          <Button variant="secondary" onClick={reset}>
            Try again
          </Button>
        </div>
      </Alert>
    </div>
  );
}

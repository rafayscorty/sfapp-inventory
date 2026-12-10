"use client";

import { signIn } from "next-auth/react";
import { useState } from "react";
import { Button } from "@/components/ui";

type DevUser = { id: string; name: string; email: string; roleLabel: string; description: string };

export function SignInOptions({
  callbackUrl,
  oidc,
  devUsers,
}: {
  callbackUrl: string;
  oidc: { id: string; name: string } | null;
  devUsers: DevUser[];
}) {
  const [pending, setPending] = useState<string | null>(null);

  return (
    <div className="space-y-6">
      {oidc && (
        <Button
          className="w-full py-2.5"
          disabled={pending !== null}
          onClick={() => {
            setPending(oidc.id);
            void signIn(oidc.id, { callbackUrl });
          }}
        >
          {pending === oidc.id ? "Redirecting…" : `Sign in with ${oidc.name}`}
        </Button>
      )}

      {devUsers.length > 0 && (
        <section aria-labelledby="dev-signin-heading" className="rounded-md border border-amber-300 bg-amber-50 p-4">
          <h2 id="dev-signin-heading" className="text-sm font-semibold text-amber-950">
            Local development sign-in
          </h2>
          <p className="mt-1 text-xs text-amber-900">
            Sample users for exercising each role. Enabled by <code>AUTH_DEV_LOGIN=true</code> and never available in
            production builds.
          </p>
          <ul className="mt-3 space-y-2">
            {devUsers.map((u) => (
              <li key={u.id}>
                <button
                  type="button"
                  disabled={pending !== null}
                  onClick={() => {
                    setPending(u.id);
                    void signIn("dev-login", { userId: u.id, callbackUrl });
                  }}
                  className="flex w-full items-center justify-between gap-3 rounded-md border border-slate-300 bg-white px-3 py-2 text-left text-sm hover:border-blue-400 hover:bg-blue-50 disabled:opacity-60"
                >
                  <span>
                    <span className="block font-medium text-slate-900">
                      Sign in as {u.roleLabel}
                      {pending === u.id && <span className="ml-2 font-normal text-slate-500">Signing in…</span>}
                    </span>
                    <span className="block text-xs text-slate-600">
                      {u.name} · {u.email}
                    </span>
                  </span>
                  <span className="text-xs text-slate-500">{u.description}</span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

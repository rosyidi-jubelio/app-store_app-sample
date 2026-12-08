import type { ReactNode } from 'react';

import { JubelioApiError } from '@/lib/jubelio/errors';

type Result<T> = { data: T; error: null } | { data: null; error: string };

export async function load<T>(fn: () => Promise<T>): Promise<Result<T>> {
  try {
    return { data: await fn(), error: null };
  } catch (err) {
    if (err instanceof JubelioApiError) {
      return { data: null, error: `${err.message}${err.requestId ? `\nrequest_id: ${err.requestId}` : ''}` };
    }
    return { data: null, error: err instanceof Error ? err.message : String(err) };
  }
}

export function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-2">
      <h4 className="text-muted-foreground text-xs font-semibold uppercase">{title}</h4>
      {children}
    </div>
  );
}

/** A module tab: its GET tables, then its POST forms when it has any. */
export function ModuleLayout({ get, post }: { get: ReactNode; post?: ReactNode }) {
  return (
    <div className="flex flex-col gap-6">
      <section className="flex flex-col gap-4">
        <h3 className="font-semibold">GET</h3>
        {get}
      </section>
      {post && (
        <section className="flex flex-col gap-3">
          <h3 className="font-semibold">POST</h3>
          {post}
        </section>
      )}
    </div>
  );
}

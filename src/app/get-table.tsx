'use client';

import { useState } from 'react';

import {
  getEndpointAction,
  getParamOptionsAction,
  type GetKey,
  type GetResult,
  type ParamOption,
  type ParamStep,
} from '@/app/get-actions';
import { PAGE_SIZE } from '@/app/paging';

/**
 * One GET endpoint, shown collapsed. Nothing is called until it is opened; then the endpoint runs through
 * getEndpointAction and the result shows as a table: a list as rows and columns, a single object as field/value
 * pairs. `paged` endpoints get previous/next buttons (the API has no total count, so "next" is enabled while a
 * page comes back full).
 *
 * Endpoints that need IDs get one dropdown per `params` step. Opening the table loads the first dropdown; each
 * choice loads the next one (its list depends on the choice before it), and choosing the last one calls the endpoint.
 */
export function GetTable({
  title,
  endpoint,
  paged,
  params = [],
}: {
  title: string;
  endpoint: GetKey;
  paged?: boolean;
  params?: ParamStep[];
}) {
  const [opened, setOpened] = useState(false);
  const [page, setPage] = useState(1);
  const [result, setResult] = useState<GetResult | null>(null);
  const [loading, setLoading] = useState(false);
  // Per step: its options (null = not loaded yet), the chosen value, and a load error.
  const [options, setOptions] = useState<(ParamOption[] | null)[]>(() => params.map(() => null));
  const [chosen, setChosen] = useState<string[]>([]);
  const [optionsError, setOptionsError] = useState<string | null>(null);
  const [optionsLoading, setOptionsLoading] = useState(false);
  const ready = chosen.length === params.length && chosen.every(Boolean);

  async function load(next: number, values = chosen) {
    setLoading(true);
    setResult(await getEndpointAction(endpoint, next, values));
    setPage(next);
    setLoading(false);
  }

  async function loadOptions(step: number, parents: string[]) {
    setOptionsLoading(true);
    setOptionsError(null);
    const res = await getParamOptionsAction(params[step].source, parents);
    setOptions((prev) => prev.map((o, i) => (i === step ? res.options : o)));
    setOptionsError(res.error);
    setOptionsLoading(false);
  }

  function choose(step: number, value: string) {
    const values = [...chosen.slice(0, step), value];
    setChosen(values);
    // Later steps depend on this choice, so they are cleared.
    setOptions((prev) => prev.map((o, i) => (i > step ? null : o)));
    setResult(null);
    if (!value) return;
    if (step + 1 < params.length) void loadOptions(step + 1, values);
    else void load(1, values);
  }
  const rows = result && result.error === null ? rowsOf(result.data) : null;
  const isObject = result?.error === null && rows === null && result.data !== null && typeof result.data === 'object';

  let status = <span className="text-muted-foreground">belum dimuat</span>;
  if (opened && !ready && params.length > 0) status = <span className="text-muted-foreground">pilih parameter</span>;
  if (loading) status = <span className="text-muted-foreground">memuat...</span>;
  else if (result?.error) status = <span className="text-destructive">Gagal</span>;
  else if (result) {
    status = (
      <span className="text-green-700">
        OK{rows ? ` · ${rows.length} baris` : ''}
        {paged ? ` · hal. ${page}` : ''}
      </span>
    );
  }

  return (
    <details
      className="rounded-md border bg-background"
      onToggle={(e) => {
        if (!e.currentTarget.open || opened) return;
        setOpened(true);
        if (params.length > 0) void loadOptions(0, []);
        else void load(1);
      }}
    >
      <summary className="flex cursor-pointer items-center justify-between gap-3 px-3 py-2">
        <code className="truncate text-xs">
          {title}
          {result?.path && result.path !== title.replace(/^GET /, '') && (
            <span className="text-muted-foreground"> → {result.path}</span>
          )}
        </code>
        <span className="shrink-0 text-xs">{status}</span>
      </summary>
      <div className="flex flex-col gap-2 border-t p-3">
        {params.length > 0 && (
          <div className="flex flex-wrap items-end gap-3 text-xs">
            {params.map((step, i) => {
              const list = options[i];
              return (
                <label
                  key={step.label}
                  className="flex min-w-56 flex-col gap-1"
                >
                  <span className="font-medium">{step.label}</span>
                  <select
                    className="rounded border bg-background px-2 py-1.5 disabled:opacity-50"
                    value={chosen[i] ?? ''}
                    disabled={!list || list.length === 0 || loading}
                    onChange={(e) => choose(i, e.target.value)}
                  >
                    <option value="">
                      {!list
                        ? i > 0 && !chosen[i - 1]
                          ? `pilih ${params[i - 1].label.toLowerCase()} dulu`
                          : 'memuat...'
                        : list.length === 0
                          ? 'tidak ada data'
                          : `— pilih ${step.label.toLowerCase()} —`}
                    </option>
                    {list?.map((o) => (
                      <option
                        key={o.value}
                        value={o.value}
                      >
                        {o.label}
                      </option>
                    ))}
                  </select>
                </label>
              );
            })}
            {optionsLoading && <span className="text-muted-foreground">memuat pilihan...</span>}
          </div>
        )}
        {optionsError && <pre className="whitespace-pre-wrap text-destructive text-xs">{optionsError}</pre>}
        {!result && loading && <p className="text-muted-foreground text-xs">Memanggil endpoint...</p>}
        {result?.error && <pre className="whitespace-pre-wrap text-destructive text-xs">{result.error}</pre>}
        {rows && <RowsTable rows={rows} />}
        {isObject && <ObjectTable value={result.data as Record<string, unknown>} />}
        {result && result.error === null && !rows && !isObject && <p className="text-xs">{String(result.data)}</p>}
        {result && (
          <div className="flex items-center justify-end gap-2 text-xs">
            <button
              type="button"
              className="rounded border px-2 py-1 disabled:opacity-40"
              disabled={loading}
              onClick={() => void load(page)}
            >
              Muat ulang
            </button>
            {paged && (
              <>
                <button
                  type="button"
                  className="rounded border px-2 py-1 disabled:opacity-40"
                  disabled={loading || page <= 1}
                  onClick={() => void load(page - 1)}
                >
                  ‹ Sebelumnya
                </button>
                <form
                  className="flex items-center gap-1"
                  onSubmit={(e) => {
                    e.preventDefault();
                    const target = Number(new FormData(e.currentTarget).get('page'));
                    if (Number.isInteger(target) && target >= 1) void load(target);
                  }}
                >
                  <span>Halaman</span>
                  {/* Keyed by page so the box shows the current page again after prev/next. */}
                  <input
                    key={page}
                    name="page"
                    type="number"
                    min={1}
                    step={1}
                    defaultValue={page}
                    disabled={loading}
                    className="w-16 rounded border bg-background px-2 py-1 disabled:opacity-40"
                  />
                  <button
                    type="submit"
                    className="rounded border px-2 py-1 disabled:opacity-40"
                    disabled={loading}
                  >
                    {loading ? 'memuat...' : 'Buka'}
                  </button>
                </form>
                <button
                  type="button"
                  className="rounded border px-2 py-1 disabled:opacity-40"
                  disabled={loading || !rows || rows.length < PAGE_SIZE}
                  onClick={() => void load(page + 1)}
                >
                  Berikutnya ›
                </button>
              </>
            )}
          </div>
        )}
      </div>
    </details>
  );
}

/** Rows of a list result: a plain array, or the `data` of a paged result. */
function rowsOf(data: unknown): unknown[] | null {
  if (Array.isArray(data)) return data;
  if (data && typeof data === 'object' && Array.isArray((data as { data?: unknown }).data)) {
    return (data as { data: unknown[] }).data;
  }
  return null;
}

function RowsTable({ rows }: { rows: unknown[] }) {
  if (rows.length === 0) return <p className="text-muted-foreground text-xs">Tidak ada data.</p>;
  const columns: string[] = [];
  for (const row of rows) {
    if (row && typeof row === 'object') {
      for (const key of Object.keys(row)) if (!columns.includes(key)) columns.push(key);
    }
  }
  if (columns.length === 0) {
    return (
      <ul className="text-xs">
        {rows.map((row, i) => (
          <li key={i}>{String(row)}</li>
        ))}
      </ul>
    );
  }
  return (
    <div className="overflow-x-auto rounded border">
      <table className="w-full text-left text-xs">
        <thead className="bg-muted">
          <tr>
            {columns.map((c) => (
              <th
                key={c}
                className="whitespace-nowrap px-2 py-1.5 font-semibold"
              >
                {c}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y">
          {rows.map((row, i) => (
            <tr
              key={i}
              className="align-top hover:bg-muted/50"
            >
              {columns.map((c) => (
                <td
                  key={c}
                  className="px-2 py-1.5"
                >
                  <Cell value={(row as Record<string, unknown>)[c]} />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function ObjectTable({ value }: { value: Record<string, unknown> }) {
  return (
    <div className="overflow-x-auto rounded border">
      <table className="w-full text-left text-xs">
        <tbody className="divide-y">
          {Object.entries(value).map(([key, v]) => (
            <tr
              key={key}
              className="align-top"
            >
              <th className="w-56 whitespace-nowrap bg-muted px-2 py-1.5 font-semibold">{key}</th>
              <td className="px-2 py-1.5">
                <Cell value={v} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Primitive values as text; nested arrays and objects collapse to a summary that opens to a sub-table. */
function Cell({ value }: { value: unknown }) {
  if (value === null || value === undefined) return <span className="text-muted-foreground">–</span>;
  if (Array.isArray(value)) {
    if (value.length === 0) return <span className="text-muted-foreground">[ ]</span>;
    return (
      <details>
        <summary className="cursor-pointer text-primary">{value.length} item</summary>
        <div className="mt-1">
          <RowsTable rows={value} />
        </div>
      </details>
    );
  }
  if (typeof value === 'object') {
    return (
      <details>
        <summary className="cursor-pointer text-primary">objek</summary>
        <div className="mt-1">
          <ObjectTable value={value as Record<string, unknown>} />
        </div>
      </details>
    );
  }
  const text = String(value);
  return (
    <span
      className="block max-w-72 truncate whitespace-nowrap"
      title={text}
    >
      {text}
    </span>
  );
}

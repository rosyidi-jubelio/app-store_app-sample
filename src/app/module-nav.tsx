import Link from 'next/link';

export const MODULES = [
  { value: 'merchant', label: 'Merchant' },
  { value: 'catalog', label: 'Catalog' },
  { value: 'wms', label: 'WMS' },
  { value: 'finance', label: 'Finance' },
  { value: 'reference', label: 'Reference' },
] as const;

export type ModuleKey = (typeof MODULES)[number]['value'];

export function isModuleKey(value: unknown): value is ModuleKey {
  return MODULES.some((m) => m.value === value);
}

/**
 * Module tabs as links (`/?tab=...`). Only the selected module is rendered, so a module's GETs run when its
 * tab is clicked. Prefetch is off so hovering a tab does not start loading it.
 */
export function ModuleNav({ active }: { active: ModuleKey }) {
  return (
    <nav className="flex flex-wrap gap-2 border-b pb-3">
      {MODULES.map((m) => (
        <Link
          key={m.value}
          href={`/?tab=${m.value}`}
          prefetch={false}
          scroll={false}
          aria-current={m.value === active ? 'page' : undefined}
          className={
            m.value === active
              ? 'rounded-3xl border-2 border-primary px-4 py-2 text-sm font-bold text-primary'
              : 'rounded-3xl border px-4 py-2 text-sm text-neutral-600 hover:border-tab-hover hover:text-tab-hover'
          }
        >
          {m.label}
        </Link>
      ))}
    </nav>
  );
}

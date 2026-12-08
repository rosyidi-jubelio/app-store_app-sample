import { GetTable } from '@/app/get-table';
import { Group, load, ModuleLayout } from '@/app/modules/shared';
import { Badge } from '@/components/ui/badge';
import type { Install } from '@/lib/install-store';
import type { JubelioApi } from '@/lib/jubelio';
import type { AppSession } from '@/lib/session';

export async function MerchantModule({
  jubelio,
  session,
  install,
}: {
  jubelio: JubelioApi;
  session: AppSession;
  install: Install;
}) {
  // Only the connection summary is loaded up front; the GET tables below load when opened.
  const merchant = await load(() => jubelio.getMerchant());

  return (
    <ModuleLayout
      get={
        <>
          <div className="flex flex-col gap-3 rounded-md border bg-background p-4">
            <div className="flex items-center justify-between">
              <h4 className="font-semibold">Terhubung ke Jubelio</h4>
              <Badge
                title={merchant.data?.subscription?.status ?? 'free'}
                color="#166534"
                showDot
              />
            </div>
            <dl className="grid grid-cols-[180px_1fr] gap-y-2">
              <dt className="text-muted-foreground">Merchant ID</dt>
              <dd className="font-mono">{install.merchantId}</dd>
              <dt className="text-muted-foreground">User (sub)</dt>
              <dd className="font-mono">{session.userId || '-'}</dd>
              <dt className="text-muted-foreground">Nama perusahaan</dt>
              <dd>{merchant.data?.company_name ?? '-'}</dd>
              <dt className="text-muted-foreground">Plan</dt>
              <dd>{merchant.data?.subscription?.plan?.name ?? '-'}</dd>
              <dt className="text-muted-foreground">Access token berlaku s.d.</dt>
              <dd>{new Date(install.accessTokenExpiresAt).toLocaleString('id-ID')}</dd>
              <dt className="text-muted-foreground">Scopes</dt>
              <dd className="flex flex-wrap gap-1">
                {install.scopes.length === 0
                  ? '-'
                  : install.scopes.map((scope) => (
                      <code
                        key={scope}
                        className="rounded bg-muted px-1.5 py-0.5 text-xs"
                      >
                        {scope}
                      </code>
                    ))}
              </dd>
            </dl>
          </div>

          <Group title="Merchant Info">
            <GetTable
              title="GET /merchant"
              endpoint="merchant"
            />
            <GetTable
              title="GET /stores"
              endpoint="stores"
            />
          </Group>
        </>
      }
    />
  );
}

import Image from 'next/image';
import { Suspense } from 'react';

import { redirect } from 'next/navigation';

import { ManualLogin } from '@/app/manual-login';
import { isModuleKey, ModuleNav } from '@/app/module-nav';
import { CatalogModule } from '@/app/modules/catalog';
import { FinanceModule } from '@/app/modules/finance';
import { MerchantModule } from '@/app/modules/merchant';
import { ReferenceModule } from '@/app/modules/reference';
import { WmsModule } from '@/app/modules/wms';
import { SessionRecovery } from '@/app/session-recovery';
import { config } from '@/lib/config';
import { getInstall } from '@/lib/install-store';
import { jubelioFor } from '@/lib/jubelio-app';
import { getSession } from '@/lib/session';

const ERROR_MESSAGES: Record<string, string> = {
  missing_code: 'Jubelio tidak mengirim authorization code ke callback.',
  invalid_grant:
    'Authorization code sudah kedaluwarsa (60 detik), sudah dipakai, atau subscription tidak aktif. Buka app lagi dari Jubelio.',
  invalid_client: 'JUBELIO_CLIENT_ID atau JUBELIO_CLIENT_SECRET tidak cocok.',
  invalid_request: 'Request ke token endpoint tidak lengkap.',
  server_error: 'Token endpoint Jubelio tidak bisa dihubungi.',
  missing_session_token: 'Launch URL dibuka tanpa session_token.',
  invalid_session_token: 'Session token tidak valid atau sudah kedaluwarsa (2 menit). Buka app lagi dari Jubelio.',
  session_token_reused: 'Session token ini sudah pernah dipakai. Buka app lagi dari Jubelio.',
  not_installed: 'App belum selesai terpasang untuk merchant ini: authorization code belum pernah ditukar.',
  invalid_login: 'Merchant ID atau password salah.',
};

export default function Home({ searchParams }: PageProps<'/'>) {
  return (
    <div className="flex flex-1 flex-col bg-[var(--app-surface)]">
      <header className="flex h-16 items-center justify-between border-b bg-background px-6">
        <Image
          src="/logo.svg"
          alt="Sample App"
          width={168}
          height={36}
          priority
        />
      </header>

      <main className="flex w-full flex-1 flex-col gap-6 px-6 py-6">
        <div className="flex flex-col gap-1">
          <h1 className="text-2xl font-bold">Jubelio 3rd Party App Sample</h1>
          <p className="text-muted-foreground text-sm">
            Contoh app pihak ketiga yang terhubung ke Jubelio App Store.
          </p>
        </div>

        <Suspense fallback={<Panel>Memuat status koneksi...</Panel>}>
          <Connection searchParams={searchParams} />
        </Suspense>
      </main>
    </div>
  );
}

function Panel({ children }: { children: React.ReactNode }) {
  return (
    <section className="flex flex-1 flex-col gap-4 rounded-lg border bg-card p-6 text-sm">{children}</section>
  );
}

async function Connection({ searchParams }: Pick<PageProps<'/'>, 'searchParams'>) {
  const params = await searchParams;
  if (typeof params.session_token === 'string') {
    redirect(`/launch?session_token=${encodeURIComponent(params.session_token)}`);
  }
  const errorCode = typeof params.error === 'string' ? params.error : null;
  const justInstalled = params.installed === '1';

  const session = await getSession();
  const install = session ? await getInstall(session.merchantId) : null;

  if (!session || !install) {
    return (
      <Panel>
        {errorCode && (
          <div className="rounded-md border border-[var(--toast-destructive-border)] bg-[var(--toast-destructive-bg)] p-3 text-destructive">
            <p className="font-semibold">Gagal ({errorCode})</p>
            <p>{ERROR_MESSAGES[errorCode] ?? 'Terjadi kesalahan saat menghubungkan ke Jubelio.'}</p>
          </div>
        )}
        {justInstalled && (
          <div className="rounded-md border border-[var(--toast-success-border)] bg-[var(--toast-success-bg)] p-3">
            <p className="font-semibold">Install berhasil</p>
            <p>Token sudah tersimpan. Buka app dari Jubelio App Store untuk mulai memakainya.</p>
          </div>
        )}
        <h2 className="text-lg font-semibold">Belum ada session</h2>
        {errorCode || justInstalled ? (
          <>
            <p>Buka app ini dari Jubelio App Store.</p>
            <ManualLogin />
          </>
        ) : (
          <SessionRecovery appStoreOrigins={config.appStoreOrigins} />
        )}
      </Panel>
    );
  }

  const jubelio = await jubelioFor(session.merchantId);
  const tab = isModuleKey(params.tab) ? params.tab : 'merchant';

  return (
    <Panel>
      <ModuleNav active={tab} />
      {/* Keyed by tab: switching tabs shows the fallback while the new module's GETs run. */}
      <Suspense
        key={tab}
        fallback={<p className="text-muted-foreground">Memuat modul {tab}...</p>}
      >
        {tab === 'merchant' && (
          <MerchantModule
            jubelio={jubelio}
            session={session}
            install={install}
          />
        )}
        {tab === 'catalog' && <CatalogModule />}
        {tab === 'wms' && <WmsModule />}
        {tab === 'finance' && <FinanceModule />}
        {tab === 'reference' && <ReferenceModule />}
      </Suspense>
    </Panel>
  );
}

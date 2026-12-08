'use client';

import { type ReactNode, useActionState, useEffect, useRef, useState } from 'react';

import {
  addShipmentOrdersAction,
  type ChannelCategoryOption,
  createBillAction,
  createCashBankTransactionAction,
  createCategoryAction,
  createCustomerPaymentAction,
  createInvoiceAction,
  createInvoiceFromSalesOrderAction,
  createJournalAction,
  createOfflinePriceAdjustmentAction,
  createOnlinePriceAdjustmentAction,
  createPacklistAction,
  createPicklistAction,
  createProductAction,
  createPurchaseOrderAction,
  createPurchaseReturnAction,
  createPutawayAction,
  createSalesOrderAction,
  createSalesReturnAction,
  createShipmentAction,
  createSlashPriceAction,
  createSupplierPaymentAction,
  createTransferOutAction,
  createWmsPurchaseReturnAction,
  type DetailKind,
  type DetailOption,
  finishPutawayAction,
  getChannelCategoriesAction,
  getDetailOptionsAction,
  getFormOptionsAction,
  placePutawayItemAction,
  type PostState,
  printShippingLabelsAction,
  printTransferOutAction,
  receivePurchaseOrderAction,
  receiveSalesReturnAction,
  receiveTransferAction,
  saveCategoryMappingAction,
  scanPicklistAction,
  uploadImageAction,
} from '@/app/actions';
import { Button } from '@/components/ui/button';

/** `meta` carries an extra ID some forms need (e.g. the contact of an invoice); `metaLabel` names it. */
export type Option = { value: string; label: string; meta?: string; metaLabel?: string };
export type Options = { items: Option[]; error: string | null };

export type FormOptions = {
  categories: Options;
  skus: Options;
  locations: Options;
  stores: Options;
  customers: Options;
  suppliers: Options;
  accounts: Options;
  taxes: Options;
  openInvoices: Options;
  openBills: Options;
  salesOrders: Options;
  readyToPick: Options;
  picklists: Options;
  readyToPack: Options;
  readyToShip: Options;
  openShipments: Options;
  inboundPurchaseOrders: Options;
  inboundTransfers: Options;
  /** meta = location_id of the putaway */
  putaways: Options;
  openTransfersOut: Options;
};

/** Marketplace channels accepted by POST /catalog/categories/mappings (ChannelId enum in openapi.yaml). */
const CHANNELS = [
  { value: '2', label: 'Bukalapak' },
  { value: '4', label: 'Lazada' },
  { value: '8', label: 'Zalora' },
  { value: '16', label: 'Elevenia' },
  { value: '32', label: 'Blibli' },
  { value: '64', label: 'Shopee' },
  { value: '128', label: 'Tokopedia' },
  { value: '512', label: 'Blanja' },
  { value: '2048', label: 'Zilingo' },
  { value: '65536', label: 'Akulaku' },
  { value: '131076', label: 'TikTok Shop' },
  { value: '131085', label: 'Toco' },
  { value: '262144', label: 'DealPOS' },
];

const INPUT_CLASS = 'h-10 w-full rounded-md border bg-background px-3';

export function CatalogPostForms() {
  return (
    <>
      <LazyForm
        title="POST /catalog/categories"
        scope="catalog.category.write"
        needs={['categories']}
        form={CreateCategoryForm}
      />
      <LazyForm
        title="POST /catalog/categories/mappings"
        scope="catalog.category.write"
        needs={['categories']}
        form={SaveCategoryMappingForm}
      />
      <LazyForm
        title="POST /catalog/images"
        scope="catalog.product_image.write"
        needs={[]}
        form={UploadImageForm}
      />
      <LazyForm
        title="POST /catalog/products"
        scope="catalog.product.write"
        needs={['categories']}
        form={CreateProductForm}
      />
      <LazyForm
        title="POST /catalog/prices/adjustments/online"
        scope="catalog.price.write"
        needs={['skus', 'stores']}
        form={CreateOnlinePriceAdjustmentForm}
      />
      <LazyForm
        title="POST /catalog/prices/adjustments/offline"
        scope="catalog.price.write"
        needs={['locations', 'skus']}
        form={CreateOfflinePriceAdjustmentForm}
      />
      <LazyForm
        title="POST /catalog/promotions/online/slash-price"
        scope="catalog.promotion.write"
        needs={['skus', 'stores']}
        form={CreateSlashPriceForm}
      />
    </>
  );
}

export function WmsPostForms() {
  return (
    <>
      <LazyForm
        title="POST /wms/orders/shipping-labels"
        scope="wms.shipping_label.write"
        needs={['salesOrders']}
        form={PrintShippingLabelsForm}
      />
      <LazyForm
        title="POST /wms/picklists"
        scope="wms.picklist.write"
        needs={['readyToPick']}
        form={CreatePicklistForm}
      />
      <LazyForm
        title="POST /wms/picklists/{id}/scans"
        scope="wms.picklist.write"
        needs={['picklists']}
        form={ScanPicklistForm}
      />
      <LazyForm
        title="POST /wms/packlists"
        scope="wms.packlist.write"
        needs={['readyToPack']}
        form={CreatePacklistForm}
      />
      <LazyForm
        title="POST /wms/shipments"
        scope="wms.shipment.write"
        needs={['readyToShip']}
        form={CreateShipmentForm}
      />
      <LazyForm
        title="POST /wms/shipments/{id}/orders"
        scope="wms.shipment.write"
        needs={['openShipments', 'readyToShip']}
        form={AddShipmentOrdersForm}
      />
      <LazyForm
        title="POST /wms/inbound/purchase-orders/{id}/bills"
        scope="wms.purchase_order.write"
        needs={['inboundPurchaseOrders']}
        form={ReceivePurchaseOrderForm}
      />
      <LazyForm
        title="POST /wms/inbound/transfers/{id}"
        scope="wms.transfer_in.write"
        needs={['inboundTransfers']}
        form={ReceiveTransferForm}
      />
      <LazyForm
        title="POST /wms/inbound/item-receives/sales-returns"
        scope="wms.item_receive.write"
        needs={['customers', 'locations', 'skus', 'taxes']}
        form={ReceiveSalesReturnForm}
      />
      <LazyForm
        title="POST /wms/inbound/item-putaway"
        scope="wms.putaway.write"
        needs={['locations']}
        form={CreatePutawayForm}
      />
      <LazyForm
        title="POST /wms/inbound/item-putaway/{id}/items"
        scope="wms.putaway.write"
        needs={['putaways']}
        form={PlacePutawayItemForm}
      />
      <LazyForm
        title="POST /wms/inbound/item-putaway/{id}/finish"
        scope="wms.putaway.write"
        needs={['putaways']}
        form={FinishPutawayForm}
      />
      <LazyForm
        title="POST /wms/outbound/purchase-returns"
        scope="wms.purchase_return.write"
        needs={['locations', 'skus', 'suppliers', 'taxes']}
        form={CreateWmsPurchaseReturnForm}
      />
      <LazyForm
        title="POST /wms/outbound/transfers-out"
        scope="wms.transfer_out.write"
        needs={['locations', 'skus']}
        form={CreateTransferOutForm}
      />
      <LazyForm
        title="POST /wms/outbound/transfers-out/{id}/print"
        scope="wms.transfer_out.write"
        needs={['openTransfersOut']}
        form={PrintTransferOutForm}
      />
    </>
  );
}

export function FinancePostForms() {
  return (
    <>
      <LazyForm
        title="POST /finance/invoices/from-salesorder"
        scope="finance.invoice.create"
        needs={['salesOrders']}
        form={CreateInvoiceFromSalesOrderForm}
      />
      <LazyForm
        title="POST /finance/invoices"
        scope="finance.invoice.create"
        needs={['customers', 'locations', 'skus', 'taxes']}
        form={CreateInvoiceForm}
      />
      <LazyForm
        title="POST /finance/sales-returns"
        scope="finance.sales_return.create"
        needs={['customers', 'locations', 'skus', 'taxes']}
        form={CreateSalesReturnForm}
      />
      <LazyForm
        title="POST /finance/bills"
        scope="finance.bill.create"
        needs={['locations', 'skus', 'suppliers', 'taxes']}
        form={CreateBillForm}
      />
      <LazyForm
        title="POST /finance/purchase-returns"
        scope="finance.purchase_return.create"
        needs={['locations', 'skus', 'suppliers', 'taxes']}
        form={CreatePurchaseReturnForm}
      />
      <LazyForm
        title="POST /finance/customer-payments"
        scope="finance.customer_payment.create"
        needs={['accounts', 'openInvoices']}
        form={CreateCustomerPaymentForm}
      />
      <LazyForm
        title="POST /finance/supplier-payments"
        scope="finance.supplier_payment.create"
        needs={['accounts', 'openBills']}
        form={CreateSupplierPaymentForm}
      />
      <LazyForm
        title="POST /finance/cash-bank-transactions"
        scope="finance.cashbank_transaction.create"
        needs={['accounts', 'customers', 'suppliers']}
        form={CreateCashBankTransactionForm}
      />
      <LazyForm
        title="POST /finance/sales-orders"
        scope="finance.sales_order.create"
        needs={['customers', 'locations', 'skus', 'taxes']}
        form={CreateSalesOrderForm}
      />
      <LazyForm
        title="POST /finance/purchase-orders"
        scope="finance.purchase_order.create"
        needs={['locations', 'skus', 'suppliers', 'taxes']}
        form={CreatePurchaseOrderForm}
      />
      <LazyForm
        title="POST /finance/journals"
        scope="finance.journal.create"
        needs={['accounts']}
        form={CreateJournalForm}
      />
    </>
  );
}

// ── Building blocks ──

/** The body of one POST form: runs `action`, then shows the message and the returned data. */
function PostForm({
  note,
  action,
  children,
}: {
  note?: string;
  action: (prev: PostState, form: FormData) => Promise<PostState>;
  children: ReactNode;
}) {
  const [state, formAction, pending] = useActionState(action, null);
  return (
    <form
      action={formAction}
      className="flex flex-col gap-3 border-t p-3"
    >
      {note && <p className="text-muted-foreground text-xs">{note}</p>}
      <div className="grid grid-cols-2 gap-2">{children}</div>
      <Button
        type="submit"
        disabled={pending}
        className="self-start"
      >
        {pending ? 'Mengirim...' : 'Kirim'}
      </Button>
      {state && (
        <div className="flex flex-col gap-1">
          <p className={state.ok ? 'text-green-700' : 'text-destructive'}>{state.message}</p>
          {state.data !== undefined && (
            <pre className="max-h-64 overflow-auto rounded bg-muted p-2 text-xs">
              {JSON.stringify(state.data, null, 2)}
            </pre>
          )}
        </div>
      )}
    </form>
  );
}

/**
 * One collapsible POST form. The GETs its dropdowns use (`needs`) run the first time it is opened, through
 * getFormOptionsAction; until then nothing is loaded.
 */
function LazyForm({
  title,
  scope,
  needs,
  form: Form,
}: {
  title: string;
  scope: string;
  needs: (keyof FormOptions)[];
  form: (props: { options: FormOptions }) => ReactNode;
}) {
  const [options, setOptions] = useState<FormOptions | null>(null);
  const [loading, setLoading] = useState(false);

  async function open() {
    if (options || loading) return;
    setLoading(true);
    setOptions(await getFormOptionsAction(needs));
    setLoading(false);
  }

  return (
    <details
      className="rounded-md border bg-background"
      onToggle={(e) => {
        if (e.currentTarget.open) void open();
      }}
    >
      <summary className="cursor-pointer px-3 py-2 font-mono text-xs">
        {title} <span className="text-muted-foreground">· {scope}</span>
      </summary>
      {options ? (
        <Form options={options} />
      ) : (
        <p className="text-muted-foreground border-t p-3 text-xs">
          {loading ? (needs.length ? `Memuat pilihan dari ${needs.length} GET...` : 'Memuat...') : ''}
        </p>
      )}
    </details>
  );
}

function Field({ label, wide, children }: { label: string; wide?: boolean; children: ReactNode }) {
  return (
    <label className={`flex flex-col gap-1 ${wide ? 'col-span-2' : ''}`}>
      <span className="text-muted-foreground text-xs">{label}</span>
      {children}
    </label>
  );
}

function TextField({
  label,
  name,
  required,
  placeholder,
  wide,
}: {
  label: string;
  name: string;
  required?: boolean;
  placeholder?: string;
  wide?: boolean;
}) {
  return (
    <Field
      label={required ? label : `${label} (opsional)`}
      wide={wide}
    >
      <input
        name={name}
        required={required}
        placeholder={placeholder}
        className={INPUT_CLASS}
      />
    </Field>
  );
}

function NumberField({
  label,
  name,
  required,
  placeholder,
  defaultValue,
}: {
  label: string;
  name: string;
  required?: boolean;
  placeholder?: string;
  defaultValue?: string;
}) {
  return (
    <Field label={required ? label : `${label} (opsional)`}>
      <input
        name={name}
        type="number"
        step="any"
        required={required}
        placeholder={placeholder}
        defaultValue={defaultValue}
        className={INPUT_CLASS}
      />
    </Field>
  );
}

function DateField({ label, name, required }: { label: string; name: string; required?: boolean }) {
  return (
    <Field label={required ? label : `${label} (opsional, default hari ini)`}>
      <input
        name={name}
        type="date"
        required={required}
        defaultValue={required ? today() : undefined}
        className={INPUT_CLASS}
      />
    </Field>
  );
}

function CheckField({ label, name }: { label: string; name: string }) {
  return (
    <label className="flex items-center gap-2 self-end py-2">
      <input
        name={name}
        type="checkbox"
      />
      <span>{label}</span>
    </label>
  );
}

/**
 * Select filled from a GET endpoint (`source` names it). When the GET failed or returned nothing,
 * falls back to a number input so the ID can still be typed in.
 */
function RefField({
  label,
  name,
  source,
  options,
  required,
  wide,
  value,
  onChange,
}: {
  label: string;
  name: string;
  source: string;
  options: Options;
  required?: boolean;
  wide?: boolean;
  value?: string;
  onChange?: (value: string) => void;
}) {
  const title = `${required ? label : `${label} (opsional)`} — dari ${source}`;
  if (options.items.length === 0) {
    return (
      <Field
        label={title}
        wide={wide}
      >
        <input
          name={name}
          type="number"
          required={required}
          placeholder="ketik ID"
          className={INPUT_CLASS}
        />
        <span className="text-destructive text-xs">
          {options.error ? `GET gagal: ${options.error}` : 'GET tidak mengembalikan data'}
        </span>
      </Field>
    );
  }
  return (
    <Field
      label={title}
      wide={wide}
    >
      <select
        name={name}
        required={required}
        className={INPUT_CLASS}
        {...(value !== undefined ? { value, onChange: (e) => onChange?.(e.target.value) } : { defaultValue: '' })}
      >
        <option value="">— pilih —</option>
        {options.items.map((o) => (
          <option
            key={o.value}
            value={o.value}
          >
            {o.label}
          </option>
        ))}
      </select>
    </Field>
  );
}

function StaticSelect({
  label,
  name,
  items,
  value,
  onChange,
}: {
  label: string;
  name: string;
  items: { value: string; label: string }[];
  value?: string;
  onChange?: (value: string) => void;
}) {
  return (
    <Field label={label}>
      <select
        name={name}
        required
        className={INPUT_CLASS}
        {...(value !== undefined ? { value, onChange: (e) => onChange?.(e.target.value) } : {})}
      >
        {items.map((o) => (
          <option
            key={o.value}
            value={o.value}
          >
            {o.label}
          </option>
        ))}
      </select>
    </Field>
  );
}

/**
 * A group of fields that can be repeated: "+ Tambah baris" adds a row, "Hapus" removes one. Every row renders the
 * same `children`, so all rows share field names and the server action reads them in order with FormData.getAll.
 */
function Repeater({
  label,
  min = 1,
  max,
  children,
}: {
  label: string;
  min?: number;
  max?: number;
  children: ReactNode;
}) {
  // Stable keys, so removing a row keeps what was typed in the others.
  const [rowIds, setRowIds] = useState(() => Array.from({ length: min }, (_, i) => i));
  return (
    <fieldset className="col-span-2 flex flex-col gap-2 rounded-md border p-3">
      <legend className="px-1 text-muted-foreground text-xs">
        {label} · {rowIds.length} baris
      </legend>
      {rowIds.map((id, i) => (
        <div
          key={id}
          className="grid grid-cols-2 gap-2 border-b pb-3 last:border-b-0 last:pb-0"
        >
          <div className="col-span-2 flex items-center justify-between text-xs">
            <span className="font-medium">Baris {i + 1}</span>
            {rowIds.length > min && (
              <button
                type="button"
                className="text-destructive hover:underline"
                onClick={() => setRowIds((ids) => ids.filter((x) => x !== id))}
              >
                Hapus
              </button>
            )}
          </div>
          {children}
        </div>
      ))}
      <button
        type="button"
        className="self-start rounded border px-2 py-1 text-xs disabled:opacity-40"
        disabled={max !== undefined && rowIds.length >= max}
        onClick={() => setRowIds((ids) => [...ids, Math.max(-1, ...ids) + 1])}
      >
        + Tambah baris
      </button>
    </fieldset>
  );
}

/** Item, qty, price and tax of a single document line. */
function LineFields({ options }: { options: FormOptions }) {
  return (
    <>
      <RefField
        label="Item (SKU)"
        name="item_id"
        source="GET /catalog/products"
        options={options.skus}
        required
        wide
      />
      <NumberField
        label="Qty"
        name="qty"
        required
        defaultValue="1"
      />
      <NumberField
        label="Harga satuan"
        name="price"
        required
        placeholder="75000"
      />
      <RefField
        label="Pajak"
        name="tax_id"
        source="GET /finance/taxes"
        options={options.taxes}
      />
    </>
  );
}

function today() {
  return new Date().toISOString().slice(0, 10);
}

function inDays(days: number) {
  return new Date(Date.now() + days * 86_400_000).toISOString().slice(0, 10);
}

// ── Catalog ──

function CreateCategoryForm({ options }: { options: FormOptions }) {
  return (
    <PostForm action={createCategoryAction}>
      <TextField
        label="Nama kategori"
        name="category_name"
        required
        placeholder="Kaos"
      />
      <RefField
        label="Parent"
        name="parent_id"
        source="GET /catalog/categories"
        options={{ ...options.categories, items: [{ value: '0', label: '(root)' }, ...options.categories.items] }}
        required
      />
    </PostForm>
  );
}

function SaveCategoryMappingForm({ options }: { options: FormOptions }) {
  const [channelId, setChannelId] = useState('64');
  // Path of channel categories opened so far; the last one's children fill the select.
  const [path, setPath] = useState<ChannelCategoryOption[]>([]);
  const [children, setChildren] = useState<ChannelCategoryOption[] | null>(null);
  const [selected, setSelected] = useState<ChannelCategoryOption | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function load(channel: string, parentId: string) {
    setLoading(true);
    setSelected(null);
    const res = await getChannelCategoriesAction(Number(channel), parentId);
    setChildren(res.options);
    setError(res.error);
    setLoading(false);
  }

  function changeChannel(value: string) {
    setChannelId(value);
    setPath([]);
    setChildren(null);
    setSelected(null);
  }

  function pick(id: string) {
    const option = children?.find((c) => c.id === id);
    if (!option) return;
    if (option.hasChildren) {
      setPath([...path, option]);
      void load(channelId, option.id);
    } else {
      setSelected(option);
    }
  }

  function back() {
    const next = path.slice(0, -1);
    setPath(next);
    void load(channelId, next.at(-1)?.id ?? '0');
  }

  return (
    <PostForm
      note="Kategori marketplace dibuka bertingkat lewat GET /catalog/categories/channel-categories/{channel_id}/{id}; pilih sampai kategori paling bawah."
      action={saveCategoryMappingAction}
    >
      <RefField
        label="Kategori Jubelio"
        name="category_id"
        source="GET /catalog/categories"
        options={options.categories}
        required
        wide
      />
      <StaticSelect
        label="Channel"
        name="channel_id"
        items={CHANNELS}
        value={channelId}
        onChange={changeChannel}
      />
      <div className="flex items-end">
        <Button
          type="button"
          variant="outline"
          disabled={loading}
          onClick={() => {
            setPath([]);
            void load(channelId, '0');
          }}
        >
          {children === null ? 'Muat kategori channel' : 'Mulai dari root'}
        </Button>
      </div>
      {children !== null && (
        <Field
          label={`Kategori channel${path.length ? `: ${path.map((p) => p.name).join(' › ')}` : ''}`}
          wide
        >
          <div className="flex gap-2">
            <select
              className={INPUT_CLASS}
              value={selected?.id ?? ''}
              onChange={(e) => pick(e.target.value)}
              disabled={loading}
            >
              <option value="">{loading ? 'memuat...' : '— pilih —'}</option>
              {children.map((c) => (
                <option
                  key={c.id}
                  value={c.id}
                >
                  {c.name}
                  {c.hasChildren ? ' ›' : ''}
                </option>
              ))}
            </select>
            {path.length > 0 && (
              <Button
                type="button"
                variant="outline"
                onClick={back}
                disabled={loading}
              >
                Kembali
              </Button>
            )}
          </div>
          {error && <span className="text-destructive text-xs">GET gagal: {error}</span>}
        </Field>
      )}
      <input
        type="hidden"
        name="channel_category_id"
        value={selected?.id ?? ''}
      />
      {selected && <p className="col-span-2 text-xs">Dipilih: {selected.name}</p>}
    </PostForm>
  );
}

/**
 * Image file input shown as a drop zone with a "Pilih gambar" button, a preview, and the file name and size.
 * The real `<input type="file">` stays in the form (visually hidden) so the file is submitted as usual.
 */
function ImagePicker({ name }: { name: string }) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const previewRef = useRef<string | null>(null);

  // Free the last preview URL when the form goes away.
  useEffect(
    () => () => {
      if (previewRef.current) URL.revokeObjectURL(previewRef.current);
    },
    [],
  );

  function pick(files: FileList | null) {
    const next = files?.[0] ?? null;
    if (previewRef.current) URL.revokeObjectURL(previewRef.current);
    previewRef.current = next ? URL.createObjectURL(next) : null;
    setFile(next);
    setPreview(previewRef.current);
  }

  return (
    <Field
      label="File gambar (.jpg, .png, .webp, .gif)"
      wide
    >
      <div
        className={`flex items-center gap-4 rounded-md border-2 border-dashed p-3 transition-colors ${
          dragging ? 'border-primary bg-primary/5' : 'border-border'
        }`}
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          if (!inputRef.current || e.dataTransfer.files.length === 0) return;
          inputRef.current.files = e.dataTransfer.files;
          pick(e.dataTransfer.files);
        }}
      >
        <div className="flex size-16 shrink-0 items-center justify-center overflow-hidden rounded-md bg-muted">
          {preview ? (
            // eslint-disable-next-line @next/next/no-img-element -- local blob preview, not an optimizable image
            <img
              src={preview}
              alt="Pratinjau"
              className="size-full object-cover"
            />
          ) : (
            <span className="text-muted-foreground text-2xl">🖼</span>
          )}
        </div>
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          {file ? (
            <>
              <span className="truncate font-medium">{file.name}</span>
              <span className="text-muted-foreground text-xs">{(file.size / 1024).toFixed(1)} KB</span>
            </>
          ) : (
            <span className="text-muted-foreground text-xs">Seret gambar ke sini, atau pilih dari komputer.</span>
          )}
        </div>
        <Button
          type="button"
          variant="outline"
          onClick={() => inputRef.current?.click()}
        >
          {file ? 'Ganti gambar' : 'Pilih gambar'}
        </Button>
        <input
          ref={inputRef}
          name={name}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/gif"
          required
          className="sr-only"
          onChange={(e) => pick(e.target.files)}
        />
      </div>
    </Field>
  );
}

function UploadImageForm() {
  return (
    <PostForm
      note="URL hasil upload bisa dipakai di form POST /catalog/products."
      action={uploadImageAction}
    >
      <ImagePicker name="file" />
      <TextField
        label="Nama file (default nama file asli)"
        name="name"
        placeholder="kaos-hitam.jpg"
      />
      <TextField
        label="Prefix nama"
        name="alt_name"
      />
    </PostForm>
  );
}

function CreateProductForm({ options }: { options: FormOptions }) {
  return (
    <PostForm
      note="Membuat produk tunggal: satu SKU tanpa variasi (produk tanpa variasi hanya boleh satu SKU), gambar maks. 9."
      action={createProductAction}
    >
      <TextField
        label="Nama produk"
        name="item_group_name"
        required
        placeholder="Kaos Polos Hitam"
      />
      <TextField
        label="Kode SKU (item_code)"
        name="item_code"
        required
        placeholder="KAOS-HTM-01"
      />
      <TextField
        label="Deskripsi"
        name="description"
        required
        wide
      />
      <RefField
        label="Kategori"
        name="category_id"
        source="GET /catalog/categories"
        options={options.categories}
        required
        wide
      />
      <NumberField
        label="Harga jual"
        name="sell_price"
        required
        placeholder="75000"
      />
      <NumberField
        label="Berat (gram)"
        name="package_weight"
        required
        placeholder="200"
      />
      <Repeater
        label="Gambar"
        max={9}
      >
        <TextField
          label="URL gambar (dari POST /catalog/images)"
          name="image_url"
          required
          wide
        />
      </Repeater>
    </PostForm>
  );
}

function CreateOnlinePriceAdjustmentForm({ options }: { options: FormOptions }) {
  return (
    <PostForm
      note="Per baris: tanpa store mengubah harga default SKU, dengan store mengubah harga SKU di store itu (SKU harus terhubung ke store). Baris dengan SKU sama digabung."
      action={createOnlinePriceAdjustmentAction}
    >
      <Repeater label="Baris harga">
        <RefField
          label="SKU"
          name="item_id"
          source="GET /catalog/products"
          options={options.skus}
          required
          wide
        />
        <RefField
          label="Store"
          name="store_id"
          source="GET /stores"
          options={options.stores}
        />
        <NumberField
          label="Harga baru (bulat)"
          name="price"
          required
          placeholder="80000"
        />
      </Repeater>
      <TextField
        label="Catatan"
        name="note"
        wide
      />
    </PostForm>
  );
}

function CreateOfflinePriceAdjustmentForm({ options }: { options: FormOptions }) {
  return (
    <PostForm
      note="Mengubah harga SKU di satu lokasi."
      action={createOfflinePriceAdjustmentAction}
    >
      <RefField
        label="Lokasi"
        name="location_id"
        source="hardcode"
        options={options.locations}
        required
      />
      <Repeater label="Baris harga">
        <RefField
          label="SKU"
          name="item_id"
          source="GET /catalog/products"
          options={options.skus}
          required
        />
        <NumberField
          label="Harga baru (bulat)"
          name="price"
          required
          placeholder="80000"
        />
      </Repeater>
      <TextField
        label="Catatan"
        name="note"
        wide
      />
    </PostForm>
  );
}

function CreateSlashPriceForm({ options }: { options: FormOptions }) {
  return (
    <PostForm
      note="Promo coret harga untuk beberapa SKU di satu store. Waktu mulai tidak boleh di masa lalu dan harus kelipatan periode channel."
      action={createSlashPriceAction}
    >
      <RefField
        label="Store"
        name="store_id"
        source="GET /stores"
        options={options.stores}
        required
      />
      <TextField
        label="Nama promo"
        name="promotion_name"
        required
        placeholder="Promo Akhir Tahun"
      />
      <Field label="Mulai">
        <input
          name="start_date"
          type="datetime-local"
          required
          className={INPUT_CLASS}
        />
      </Field>
      <Field label="Selesai">
        <input
          name="end_date"
          type="datetime-local"
          required
          className={INPUT_CLASS}
        />
      </Field>
      <Repeater label="Baris SKU">
        <RefField
          label="SKU"
          name="item_id"
          source="GET /catalog/products"
          options={options.skus}
          required
        />
        <NumberField
          label="Harga promo"
          name="promotion_price"
          required
          placeholder="65000"
        />
      </Repeater>
    </PostForm>
  );
}

// ── WMS ──

/**
 * Two linked selects: pick a record from `parent` (a GET list), then one of its lines, loaded from the
 * record's GET detail endpoint through `getDetailOptionsAction`. With `rowFields`, the line select and those
 * fields repeat, so several lines of the same record can be sent.
 */
function DependentFields({
  parentLabel,
  parentName,
  parentSource,
  parent,
  childLabel,
  childName,
  childSource,
  kind,
  rowFields,
}: {
  parentLabel: string;
  parentName: string;
  parentSource: string;
  parent: Options;
  childLabel: string;
  childName: string;
  childSource: string;
  kind: DetailKind;
  rowFields?: ReactNode;
}) {
  const [parentId, setParentId] = useState('');
  const [children, setChildren] = useState<DetailOption[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function changeParent(value: string) {
    setParentId(value);
    setChildren(null);
    setError(null);
    if (!value) return;
    setLoading(true);
    const res = await getDetailOptionsAction(kind, Number(value));
    setChildren(res.options);
    setError(res.error);
    setLoading(false);
  }

  return (
    <>
      <RefField
        label={parentLabel}
        name={parentName}
        source={parentSource}
        options={parent}
        required
        wide
        value={parentId}
        onChange={(v) => void changeParent(v)}
      />
      {rowFields ? (
        <Repeater
          key={parentId}
          label={childLabel}
        >
          {childSelect()}
          {rowFields}
        </Repeater>
      ) : (
        childSelect()
      )}
    </>
  );

  function childSelect() {
    return (
      <Field
        label={`${childLabel} — dari ${childSource}`}
        wide
      >
        <select
          name={childName}
          required
          disabled={loading || !children}
          className={INPUT_CLASS}
          defaultValue=""
          key={parentId}
        >
          <option value="">
            {loading ? 'memuat...' : !children ? `pilih ${parentLabel.toLowerCase()} dulu` : '— pilih —'}
          </option>
          {children?.map((c) => (
            <option
              key={c.value}
              value={c.value}
            >
              {c.label}
            </option>
          ))}
        </select>
        {error && <span className="text-destructive text-xs">GET gagal: {error}</span>}
        {children?.length === 0 && !error && <span className="text-xs">Tidak ada data.</span>}
      </Field>
    );
  }
}

function PrintShippingLabelsForm({ options }: { options: FormOptions }) {
  return (
    <PostForm
      note="Label dikembalikan sebagai file base64 di respons."
      action={printShippingLabelsAction}
    >
      <Repeater label="Sales order">
        <RefField
          label="Sales order"
          name="salesorder_id"
          source="GET /finance/sales-orders"
          options={options.salesOrders}
          required
          wide
        />
      </Repeater>
    </PostForm>
  );
}

function CreatePicklistForm({ options }: { options: FormOptions }) {
  return (
    <PostForm action={createPicklistAction}>
      <Repeater label="Order siap pick">
        <RefField
          label="Order siap pick"
          name="salesorder_id"
          source="GET /wms/picklists/ready-to-pick"
          options={options.readyToPick}
          required
          wide
        />
      </Repeater>
      <TextField
        label="Email picker"
        name="picker_id"
        placeholder="default user gudang lokasi"
      />
      <CheckField
        label="Langsung selesai (is_completed)"
        name="is_completed"
      />
    </PostForm>
  );
}

function ScanPicklistForm({ options }: { options: FormOptions }) {
  return (
    <PostForm
      note="Pick satu unit dari satu baris picklist."
      action={scanPicklistAction}
    >
      <DependentFields
        parentLabel="Picklist"
        parentName="picklist_id"
        parentSource="GET /wms/picklists"
        parent={options.picklists}
        childLabel="Baris picklist"
        childName="picklist_detail_id"
        childSource="GET /wms/picklists/{id}"
        kind="picklist-lines"
      />
      <TextField
        label="Serial no"
        name="serial_no"
      />
      <TextField
        label="Batch no"
        name="batch_no"
      />
    </PostForm>
  );
}

function CreatePacklistForm({ options }: { options: FormOptions }) {
  return (
    <PostForm action={createPacklistAction}>
      <RefField
        label="Order siap pack"
        name="salesorder_id"
        source="GET /wms/packlists/ready-to-pack"
        options={options.readyToPack}
        required
        wide
      />
      <TextField
        label="Email packer"
        name="packer_id"
        placeholder="default user gudang lokasi"
        wide
      />
    </PostForm>
  );
}

function CreateShipmentForm({ options }: { options: FormOptions }) {
  return (
    <PostForm action={createShipmentAction}>
      <Repeater label="Order siap kirim">
        <RefField
          label="Order siap kirim"
          name="salesorder_id"
          source="GET /wms/shipments/ready-to-ship"
          options={options.readyToShip}
          required
          wide
        />
      </Repeater>
      <DateField
        label="Tanggal pickup"
        name="shipment_date"
      />
      <TextField
        label="Email karyawan"
        name="employee_id"
      />
    </PostForm>
  );
}

function AddShipmentOrdersForm({ options }: { options: FormOptions }) {
  return (
    <PostForm
      note="Menambah order ke shipment yang belum selesai. Kurir order harus sama dengan kurir shipment."
      action={addShipmentOrdersAction}
    >
      <RefField
        label="Shipment"
        name="shipment_id"
        source="GET /wms/shipments"
        options={options.openShipments}
        required
        wide
      />
      <Repeater label="Order siap kirim">
        <RefField
          label="Order siap kirim"
          name="salesorder_id"
          source="GET /wms/shipments/ready-to-ship"
          options={options.readyToShip}
          required
          wide
        />
      </Repeater>
    </PostForm>
  );
}

function ReceivePurchaseOrderForm({ options }: { options: FormOptions }) {
  return (
    <PostForm
      note="Menerima baris-baris PO; hasilnya bill baru."
      action={receivePurchaseOrderAction}
    >
      <DependentFields
        parentLabel="Purchase order"
        parentName="purchaseorder_id"
        parentSource="GET /wms/inbound/purchase-orders"
        parent={options.inboundPurchaseOrders}
        childLabel="Baris PO"
        childName="purchaseorder_detail_id"
        childSource="GET /wms/inbound/purchase-orders/{id}"
        kind="po-lines"
        rowFields={
          <NumberField
            label="Qty diterima"
            name="qty"
            required
            defaultValue="1"
          />
        }
      />
      <TextField
        label="No. referensi supplier"
        name="ref_no"
      />
      <CheckField
        label="Langsung putaway (auto_placement)"
        name="auto_placement"
      />
      <TextField
        label="Catatan"
        name="note"
      />
    </PostForm>
  );
}

function ReceiveTransferForm({ options }: { options: FormOptions }) {
  return (
    <PostForm action={receiveTransferAction}>
      <DependentFields
        parentLabel="Transfer masuk"
        parentName="item_transfer_id"
        parentSource="GET /wms/inbound/transfers"
        parent={options.inboundTransfers}
        childLabel="Baris transfer"
        childName="received_item_transfer_detail_id"
        childSource="GET /wms/inbound/transfers/{id}"
        kind="transfer-lines"
        rowFields={
          <NumberField
            label="Qty diterima (satuan dasar)"
            name="qty_in_base"
            required
            defaultValue="1"
          />
        }
      />
      <CheckField
        label="Langsung putaway (auto_placement)"
        name="auto_placement"
      />
      <TextField
        label="Catatan"
        name="note"
        wide
      />
    </PostForm>
  );
}

function ReceiveSalesReturnForm({ options }: { options: FormOptions }) {
  return (
    <PostForm
      note="Terima retur penjualan tanpa invoice."
      action={receiveSalesReturnAction}
    >
      <RefField
        label="Customer"
        name="contact_id"
        source="GET /finance/customer-contacts"
        options={options.customers}
        required
      />
      <RefField
        label="Lokasi stok kembali"
        name="location_id"
        source="hardcode"
        options={options.locations}
        required
      />
      <DateField
        label="Tanggal"
        name="transaction_date"
      />
      <CheckField
        label="Langsung putaway (auto_placement)"
        name="auto_placement"
      />
      <Repeater label="Baris item">
        <LineFields options={options} />
      </Repeater>
      <TextField
        label="Catatan"
        name="note"
        wide
      />
    </PostForm>
  );
}

function CreatePutawayForm({ options }: { options: FormOptions }) {
  return (
    <PostForm
      note="Membuat putaway untuk semua dokumen yang sudah diterima di lokasi itu."
      action={createPutawayAction}
    >
      <RefField
        label="Lokasi"
        name="location_id"
        source="hardcode"
        options={options.locations}
        required
      />
      <TextField
        label="Email karyawan (doing_by)"
        name="doing_by"
      />
      <CheckField
        label="Taruh otomatis ke bin (auto)"
        name="auto"
      />
    </PostForm>
  );
}

function PlacePutawayItemForm({ options }: { options: FormOptions }) {
  const [putawayId, setPutawayId] = useState('');
  const locationId = options.putaways.items.find((p) => p.value === putawayId)?.meta;
  return (
    <PostForm
      note="Menaruh item dari putaway ke satu bin di lokasinya."
      action={placePutawayItemAction}
    >
      <PutawayItemAndBin
        options={options}
        putawayId={putawayId}
        onPutawayChange={setPutawayId}
        locationId={locationId}
      />
      <NumberField
        label="Qty (satuan dasar)"
        name="qty_in_base"
        required
        defaultValue="1"
      />
    </PostForm>
  );
}

/** Putaway → item still to place (GET /wms/inbound/item-putaway/{id}) and bin of its location (GET /wms/locations/{id}). */
function PutawayItemAndBin({
  options,
  putawayId,
  onPutawayChange,
  locationId,
}: {
  options: FormOptions;
  putawayId: string;
  onPutawayChange: (value: string) => void;
  locationId: string | undefined;
}) {
  const [items, setItems] = useState<DetailOption[] | null>(null);
  const [bins, setBins] = useState<DetailOption[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function change(value: string) {
    onPutawayChange(value);
    setItems(null);
    setBins(null);
    setError(null);
    if (!value) return;
    const location = options.putaways.items.find((p) => p.value === value)?.meta;
    const itemRes = await getDetailOptionsAction('putaway-items', Number(value));
    setItems(itemRes.options);
    const binRes = location
      ? await getDetailOptionsAction('location-bins', Number(location))
      : { options: [], error: null };
    setBins(binRes.options);
    setError(itemRes.error ?? binRes.error);
  }

  return (
    <>
      <RefField
        label="Putaway"
        name="putaway_id"
        source="GET /wms/inbound/item-putaway"
        options={options.putaways}
        required
        wide
        value={putawayId}
        onChange={(v) => void change(v)}
      />
      {[
        { label: 'Item', name: 'item_id', source: 'GET /wms/inbound/item-putaway/{id}', list: items },
        {
          label: `Bin${locationId ? ` (lokasi #${locationId})` : ''}`,
          name: 'bin_id',
          source: 'GET /wms/locations/{id}',
          list: bins,
        },
      ].map((f) => (
        <Field
          key={f.name}
          label={`${f.label} — dari ${f.source}`}
        >
          <select
            name={f.name}
            required
            disabled={!f.list}
            className={INPUT_CLASS}
            defaultValue=""
            key={putawayId}
          >
            <option value="">{!f.list ? 'pilih putaway dulu' : '— pilih —'}</option>
            {f.list?.map((c) => (
              <option
                key={c.value}
                value={c.value}
              >
                {c.label}
              </option>
            ))}
          </select>
        </Field>
      ))}
      {error && <p className="text-destructive col-span-2 text-xs">GET gagal: {error}</p>}
    </>
  );
}

function FinishPutawayForm({ options }: { options: FormOptions }) {
  return (
    <PostForm
      note="Tanpa body."
      action={finishPutawayAction}
    >
      <RefField
        label="Putaway"
        name="putaway_id"
        source="GET /wms/inbound/item-putaway"
        options={options.putaways}
        required
        wide
      />
    </PostForm>
  );
}

function CreateWmsPurchaseReturnForm({ options }: { options: FormOptions }) {
  return (
    <PostForm
      note="Retur pembelian tanpa bill."
      action={createWmsPurchaseReturnAction}
    >
      <RefField
        label="Supplier"
        name="contact_id"
        source="GET /finance/supplier-contacts"
        options={options.suppliers}
        required
      />
      <RefField
        label="Lokasi stok keluar"
        name="location_id"
        source="hardcode"
        options={options.locations}
        required
      />
      <DateField
        label="Tanggal"
        name="transaction_date"
      />
      <Repeater label="Baris item">
        <LineFields options={options} />
      </Repeater>
      <TextField
        label="Catatan"
        name="note"
        wide
      />
    </PostForm>
  );
}

function CreateTransferOutForm({ options }: { options: FormOptions }) {
  return (
    <PostForm action={createTransferOutAction}>
      <RefField
        label="Dari lokasi"
        name="source_location_id"
        source="hardcode"
        options={options.locations}
        required
      />
      <RefField
        label="Ke lokasi"
        name="destination_location_id"
        source="hardcode"
        options={options.locations}
        required
      />
      <Repeater label="Baris item">
        <RefField
          label="Item (SKU)"
          name="item_id"
          source="GET /catalog/products"
          options={options.skus}
          required
        />
        <NumberField
          label="Qty (satuan dasar)"
          name="qty_in_base"
          required
          defaultValue="1"
        />
      </Repeater>
      <DateField
        label="Tanggal"
        name="transaction_date"
      />
      <TextField
        label="Catatan"
        name="note"
        wide
      />
    </PostForm>
  );
}

function PrintTransferOutForm({ options }: { options: FormOptions }) {
  return (
    <PostForm
      note="Tanpa body. Surat jalan dikembalikan sebagai file base64."
      action={printTransferOutAction}
    >
      <RefField
        label="Transfer keluar (open)"
        name="item_transfer_id"
        source="GET /wms/outbound/transfers-out/open"
        options={options.openTransfersOut}
        required
        wide
      />
    </PostForm>
  );
}

// ── Finance ──

function CreateInvoiceFromSalesOrderForm({ options }: { options: FormOptions }) {
  return (
    <PostForm
      note="Membuat invoice dari seluruh isi sales order."
      action={createInvoiceFromSalesOrderAction}
    >
      <RefField
        label="Sales order"
        name="salesorder_id"
        source="GET /finance/sales-orders"
        options={options.salesOrders}
        required
        wide
      />
    </PostForm>
  );
}

function CreateInvoiceForm({ options }: { options: FormOptions }) {
  return (
    <PostForm action={createInvoiceAction}>
      <RefField
        label="Customer"
        name="contact_id"
        source="GET /finance/customer-contacts"
        options={options.customers}
        required
      />
      <RefField
        label="Lokasi stok keluar"
        name="location_id"
        source="hardcode"
        options={options.locations}
        required
      />
      <DateField
        label="Tanggal"
        name="transaction_date"
      />
      <Field label="Jatuh tempo">
        <input
          name="due_date"
          type="date"
          required
          defaultValue={inDays(30)}
          className={INPUT_CLASS}
        />
      </Field>
      <Repeater label="Baris item">
        <LineFields options={options} />
      </Repeater>
      <CheckField
        label="Harga termasuk pajak"
        name="is_tax_included"
      />
      <TextField
        label="Catatan"
        name="note"
        wide
      />
    </PostForm>
  );
}

function CreateSalesReturnForm({ options }: { options: FormOptions }) {
  return (
    <PostForm
      note="Retur penjualan tanpa invoice."
      action={createSalesReturnAction}
    >
      <RefField
        label="Customer"
        name="contact_id"
        source="GET /finance/customer-contacts"
        options={options.customers}
        required
      />
      <RefField
        label="Lokasi stok kembali"
        name="location_id"
        source="hardcode"
        options={options.locations}
        required
      />
      <DateField
        label="Tanggal"
        name="transaction_date"
      />
      <Repeater label="Baris item">
        <LineFields options={options} />
      </Repeater>
      <TextField
        label="Catatan"
        name="note"
        wide
      />
    </PostForm>
  );
}

function CreateBillForm({ options }: { options: FormOptions }) {
  return (
    <PostForm
      note="Tagihan pembelian. Qty harus bilangan bulat."
      action={createBillAction}
    >
      <RefField
        label="Supplier"
        name="contact_id"
        source="GET /finance/supplier-contacts"
        options={options.suppliers}
        required
      />
      <RefField
        label="Lokasi stok masuk"
        name="location_id"
        source="hardcode"
        options={options.locations}
        required
      />
      <DateField
        label="Tanggal"
        name="transaction_date"
      />
      <NumberField
        label="Termin (hari)"
        name="payment_term"
        placeholder="30"
      />
      <Repeater label="Baris item">
        <LineFields options={options} />
      </Repeater>
      <CheckField
        label="Harga termasuk pajak"
        name="is_tax_included"
      />
      <TextField
        label="No. referensi supplier"
        name="ref_no"
      />
      <TextField
        label="Catatan"
        name="note"
      />
    </PostForm>
  );
}

function CreatePurchaseReturnForm({ options }: { options: FormOptions }) {
  return (
    <PostForm
      note="Retur pembelian tanpa bill."
      action={createPurchaseReturnAction}
    >
      <RefField
        label="Supplier"
        name="contact_id"
        source="GET /finance/supplier-contacts"
        options={options.suppliers}
        required
      />
      <RefField
        label="Lokasi stok keluar"
        name="location_id"
        source="hardcode"
        options={options.locations}
        required
      />
      <DateField
        label="Tanggal"
        name="transaction_date"
      />
      <Repeater label="Baris item">
        <LineFields options={options} />
      </Repeater>
      <TextField
        label="Catatan"
        name="note"
        wide
      />
    </PostForm>
  );
}

/**
 * Payment against several open invoices or bills of one contact. The contact list comes from the documents
 * themselves (`meta` = contact_id, `metaLabel` = its name), and the document rows only offer that contact's ones.
 */
function DocumentPaymentFields({
  options,
  contactLabel,
  documentName,
  documentLabel,
  documentSource,
  documents,
  accountLabel,
}: {
  options: FormOptions;
  contactLabel: string;
  documentName: string;
  documentLabel: string;
  documentSource: string;
  documents: Options;
  accountLabel: string;
}) {
  const [contactId, setContactId] = useState('');
  const contacts: Option[] = [];
  for (const d of documents.items) {
    if (d.meta && !contacts.some((c) => c.value === d.meta)) {
      contacts.push({ value: d.meta, label: `${d.metaLabel ?? 'kontak'} (#${d.meta})` });
    }
  }
  const ofContact = documents.items.filter((d) => d.meta === contactId);
  return (
    <>
      <RefField
        label={contactLabel}
        name="contact_id"
        source={documentSource}
        options={{ items: contacts, error: documents.error }}
        required
        wide
        value={contactId}
        onChange={setContactId}
      />
      <Repeater
        key={contactId}
        label={documentLabel}
      >
        {documents.items.length > 0 ? (
          <Field
            label={`${documentLabel} — dari ${documentSource}`}
            wide
          >
            <select
              name={documentName}
              required
              disabled={!contactId}
              className={INPUT_CLASS}
              defaultValue=""
            >
              <option value="">{contactId ? '— pilih —' : `pilih ${contactLabel.toLowerCase()} dulu`}</option>
              {ofContact.map((d) => (
                <option
                  key={d.value}
                  value={d.value}
                >
                  {d.label}
                </option>
              ))}
            </select>
          </Field>
        ) : (
          <NumberField
            label={`${documentName} (ketik ID)`}
            name={documentName}
            required
          />
        )}
        <NumberField
          label="Jumlah (default sisa tagihan)"
          name="amount"
        />
      </Repeater>
      <RefField
        label={accountLabel}
        name="account_id"
        source="GET /finance/accounts"
        options={options.accounts}
        required
        wide
      />
      <DateField
        label="Tanggal"
        name="transaction_date"
      />
      <TextField
        label="Catatan"
        name="note"
      />
    </>
  );
}

function CreateCustomerPaymentForm({ options }: { options: FormOptions }) {
  return (
    <PostForm
      note="Pembayaran beberapa invoice belum lunas dari satu customer."
      action={createCustomerPaymentAction}
    >
      <DocumentPaymentFields
        options={options}
        contactLabel="Customer"
        documentName="invoice_id"
        documentLabel="Invoice belum lunas"
        documentSource="GET /finance/invoices"
        documents={options.openInvoices}
        accountLabel="Akun penerima (Kas & Bank)"
      />
    </PostForm>
  );
}

function CreateSupplierPaymentForm({ options }: { options: FormOptions }) {
  return (
    <PostForm
      note="Pembayaran beberapa bill belum lunas ke satu supplier."
      action={createSupplierPaymentAction}
    >
      <DocumentPaymentFields
        options={options}
        contactLabel="Supplier"
        documentName="bill_id"
        documentLabel="Bill belum lunas"
        documentSource="GET /finance/bills"
        documents={options.openBills}
        accountLabel="Akun pembayar (Kas & Bank)"
      />
    </PostForm>
  );
}

function CreateCashBankTransactionForm({ options }: { options: FormOptions }) {
  const contacts: Options = {
    items: [
      ...options.customers.items.map((c) => ({ ...c, label: `Customer · ${c.label}` })),
      ...options.suppliers.items.map((c) => ({ ...c, label: `Supplier · ${c.label}` })),
    ],
    error: options.customers.error ?? options.suppliers.error,
  };
  return (
    <PostForm
      note="Satu atau beberapa baris lawan akun."
      action={createCashBankTransactionAction}
    >
      <StaticSelect
        label="Tipe"
        name="type"
        items={[
          { value: 'receive', label: 'receive (uang masuk)' },
          { value: 'payment', label: 'payment (uang keluar)' },
        ]}
      />
      <RefField
        label="Kontak"
        name="contact_id"
        source="GET /finance/customer-contacts + supplier-contacts"
        options={contacts}
        required
        wide
      />
      <RefField
        label="Akun Kas & Bank"
        name="account_id"
        source="GET /finance/accounts"
        options={options.accounts}
        required
        wide
      />
      <DateField
        label="Tanggal"
        name="transaction_date"
      />
      <Repeater label="Baris lawan akun">
        <RefField
          label="Lawan akun"
          name="line_account_id"
          source="GET /finance/accounts"
          options={options.accounts}
          required
          wide
        />
        <NumberField
          label="Jumlah"
          name="amount"
          required
          placeholder="50000"
        />
        <TextField
          label="Keterangan baris"
          name="description"
        />
      </Repeater>
      <TextField
        label="Catatan"
        name="note"
        wide
      />
    </PostForm>
  );
}

function CreateSalesOrderForm({ options }: { options: FormOptions }) {
  return (
    <PostForm action={createSalesOrderAction}>
      <RefField
        label="Customer"
        name="contact_id"
        source="GET /finance/customer-contacts"
        options={options.customers}
        required
      />
      <RefField
        label="Lokasi stok"
        name="location_id"
        source="hardcode"
        options={options.locations}
        required
      />
      <DateField
        label="Tanggal"
        name="transaction_date"
      />
      <CheckField
        label="Sudah dibayar"
        name="is_paid"
      />
      <Repeater label="Baris item">
        <LineFields options={options} />
      </Repeater>
      <CheckField
        label="Harga termasuk pajak"
        name="is_tax_included"
      />
      <TextField
        label="Catatan"
        name="note"
        wide
      />
    </PostForm>
  );
}

function CreatePurchaseOrderForm({ options }: { options: FormOptions }) {
  return (
    <PostForm action={createPurchaseOrderAction}>
      <RefField
        label="Supplier"
        name="contact_id"
        source="GET /finance/supplier-contacts"
        options={options.suppliers}
        required
      />
      <RefField
        label="Lokasi tujuan"
        name="location_id"
        source="hardcode"
        options={options.locations}
        required
      />
      <DateField
        label="Tanggal"
        name="transaction_date"
      />
      <NumberField
        label="Termin (hari)"
        name="payment_term"
        placeholder="30"
      />
      <Repeater label="Baris item">
        <LineFields options={options} />
      </Repeater>
      <CheckField
        label="Harga termasuk pajak"
        name="is_tax_included"
      />
      <TextField
        label="Catatan"
        name="note"
        wide
      />
    </PostForm>
  );
}

function CreateJournalForm({ options }: { options: FormOptions }) {
  return (
    <PostForm
      note="Minimal 2 baris. Tiap baris isi debit atau kredit (salah satu); total debit harus sama dengan total kredit."
      action={createJournalAction}
    >
      <DateField
        label="Tanggal"
        name="transaction_date"
        required
      />
      <TextField
        label="Catatan"
        name="notes"
      />
      <Repeater
        label="Baris jurnal"
        min={2}
      >
        <RefField
          label="Akun"
          name="account_id"
          source="GET /finance/accounts"
          options={options.accounts}
          required
          wide
        />
        <NumberField
          label="Debit"
          name="debit"
          placeholder="15000"
        />
        <NumberField
          label="Kredit"
          name="credit"
          placeholder="15000"
        />
        <TextField
          label="Keterangan baris"
          name="description"
          wide
        />
      </Repeater>
    </PostForm>
  );
}

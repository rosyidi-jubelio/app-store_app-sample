'use server';

import { revalidatePath } from 'next/cache';

import type { FormOptions } from '@/app/post-forms';
import { loadPostOptions } from '@/app/post-options';
import type { JubelioApi } from '@/lib/jubelio';
import { JubelioApiError } from '@/lib/jubelio/errors';
import { jubelioFor } from '@/lib/jubelio-app';
import { getSession } from '@/lib/session';

export type PostState = { ok: boolean; message: string; data?: unknown } | null;

/** Thrown while reading the form, before anything is sent to Jubelio. */
class FormInputError extends Error {}

// ── Form readers ──

function text(form: FormData, key: string) {
  const value = String(form.get(key) ?? '').trim();
  if (!value) throw new FormInputError(`${key} wajib diisi.`);
  return value;
}

function optText(form: FormData, key: string) {
  const value = String(form.get(key) ?? '').trim();
  return value || undefined;
}

function num(form: FormData, key: string) {
  const value = optNum(form, key);
  if (value === undefined) throw new FormInputError(`${key} wajib diisi dengan angka.`);
  return value;
}

function optNum(form: FormData, key: string) {
  const raw = String(form.get(key) ?? '').trim();
  if (!raw) return undefined;
  const value = Number(raw);
  if (!Number.isFinite(value)) throw new FormInputError(`${key} harus berupa angka.`);
  return value;
}

/** `<input type="date">` value as an ISO date-time at midnight Jakarta time. */
function date(form: FormData, key: string) {
  return `${text(form, key)}T00:00:00+07:00`;
}

function optDate(form: FormData, key: string) {
  const value = optText(form, key);
  return value ? `${value}T00:00:00+07:00` : undefined;
}

function bool(form: FormData, key: string) {
  return form.get(key) === 'on';
}

/**
 * Rows of a repeated group of fields. Every row uses the same field names, so the i-th value of each key in `keys`
 * (FormData.getAll keeps DOM order) belongs to row i. `read` gets one row as its own FormData, so the readers above
 * work on it; their errors are prefixed with the row number.
 */
function rows<T>(form: FormData, keys: string[], read: (row: FormData) => T): T[] {
  const count = Math.max(0, ...keys.map((k) => form.getAll(k).length));
  const result: T[] = [];
  for (let i = 0; i < count; i++) {
    const row = new FormData();
    for (const key of keys) {
      const value = form.getAll(key)[i];
      if (value !== undefined) row.set(key, value);
    }
    try {
      result.push(read(row));
    } catch (err) {
      if (err instanceof FormInputError) throw new FormInputError(`Baris ${i + 1}: ${err.message}`);
      throw err;
    }
  }
  if (result.length === 0) throw new FormInputError('Isi minimal satu baris.');
  return result;
}

/** Repeated ID selects (e.g. several sales orders). */
function ids(form: FormData, key: string) {
  return rows(form, [key], (row) => num(row, key));
}

/**
 * Shared by every POST action: re-checks the session (Server Actions can be called with a direct POST),
 * runs the call, and turns errors into a message for the form.
 */
async function submit(label: string, call: (jubelio: JubelioApi) => Promise<unknown>): Promise<PostState> {
  const session = await getSession();
  if (!session) {
    return { ok: false, message: 'Session tidak ada atau sudah habis. Buka app lagi dari Jubelio.' };
  }
  try {
    const jubelio = await jubelioFor(session.merchantId);
    const data = await call(jubelio);
    revalidatePath('/');
    return { ok: true, message: `${label} berhasil`, data };
  } catch (err) {
    if (err instanceof FormInputError) return { ok: false, message: err.message };
    if (err instanceof JubelioApiError) {
      return {
        ok: false,
        message: `${label} gagal: ${err.message}${err.requestId ? ` (request_id: ${err.requestId})` : ''}`,
      };
    }
    return { ok: false, message: `${label} gagal: ${err instanceof Error ? err.message : String(err)}` };
  }
}

// ── Catalog ──

export async function createCategoryAction(_prev: PostState, form: FormData) {
  return submit('POST /catalog/categories', (jubelio) =>
    jubelio.createCategory({
      category_name: text(form, 'category_name'),
      parent_id: num(form, 'parent_id'),
    }),
  );
}

export async function saveCategoryMappingAction(_prev: PostState, form: FormData) {
  return submit('POST /catalog/categories/mappings', (jubelio) =>
    jubelio.saveCategoryMapping({
      category_id: num(form, 'category_id'),
      channel_id: num(form, 'channel_id'),
      channel_category_id: text(form, 'channel_category_id'),
    }),
  );
}

export async function createProductAction(_prev: PostState, form: FormData) {
  return submit('POST /catalog/products', (jubelio) => {
    const sellPrice = num(form, 'sell_price');
    const name = text(form, 'item_group_name');
    return jubelio.createProduct({
      item_group_name: name,
      description: text(form, 'description'),
      category_id: num(form, 'category_id'),
      sell_price: sellPrice,
      is_active: true,
      package_weight: num(form, 'package_weight'),
      images: rows(form, ['image_url'], (row) => ({ url: text(row, 'image_url') })),
      // A single product has exactly one SKU without variation_values.
      product_skus: [{ item_code: text(form, 'item_code'), item_name: name, sell_price: sellPrice }],
    });
  });
}

export async function uploadImageAction(_prev: PostState, form: FormData) {
  return submit('POST /catalog/images', (jubelio) => {
    const file = form.get('file');
    if (!(file instanceof File) || file.size === 0) throw new FormInputError('Pilih file gambar dulu.');
    return jubelio.uploadImage(file, optText(form, 'name') ?? file.name, optText(form, 'alt_name'));
  });
}

export async function createOnlinePriceAdjustmentAction(_prev: PostState, form: FormData) {
  return submit('POST /catalog/prices/adjustments/online', (jubelio) => {
    // Rows of the same SKU are merged: a row without store sets its default price, a row with a store adds
    // one store price.
    type Item = { item_id: number; sell_price?: number; store_prices?: { store_id: number; price: number }[] };
    const items = new Map<number, Item>();
    const lines = rows(form, ['item_id', 'store_id', 'price'], (row) => ({
      itemId: num(row, 'item_id'),
      storeId: optNum(row, 'store_id'),
      price: num(row, 'price'),
    }));
    for (const { itemId, storeId, price } of lines) {
      const item = items.get(itemId) ?? { item_id: itemId };
      if (storeId) item.store_prices = [...(item.store_prices ?? []), { store_id: storeId, price }];
      else item.sell_price = price;
      items.set(itemId, item);
    }
    return jubelio.createOnlinePriceAdjustment({ note: optText(form, 'note'), items: [...items.values()] });
  });
}

export async function createOfflinePriceAdjustmentAction(_prev: PostState, form: FormData) {
  return submit('POST /catalog/prices/adjustments/offline', (jubelio) => {
    const locationId = num(form, 'location_id');
    return jubelio.createOfflinePriceAdjustment({
      note: optText(form, 'note'),
      items: rows(form, ['item_id', 'price'], (row) => ({
        item_id: num(row, 'item_id'),
        location_prices: [{ location_id: locationId, price: num(row, 'price') }],
      })),
    });
  });
}

/** `<input type="datetime-local">` value as ISO with Jakarta offset and seconds 0. */
function dateTime(form: FormData, key: string) {
  return `${text(form, key)}:00+07:00`;
}

export async function createSlashPriceAction(_prev: PostState, form: FormData) {
  return submit('POST /catalog/promotions/online/slash-price', (jubelio) =>
    jubelio.createSlashPricePromotion({
      store_id: num(form, 'store_id'),
      promotion_name: text(form, 'promotion_name'),
      start_date: dateTime(form, 'start_date'),
      end_date: dateTime(form, 'end_date'),
      items: rows(form, ['item_id', 'promotion_price'], (row) => ({
        item_id: num(row, 'item_id'),
        promotion_price: num(row, 'promotion_price'),
      })),
    }),
  );
}

// ── WMS ──

export async function printShippingLabelsAction(_prev: PostState, form: FormData) {
  return submit('POST /wms/orders/shipping-labels', (jubelio) =>
    jubelio.printShippingLabels(ids(form, 'salesorder_id')),
  );
}

export async function createPicklistAction(_prev: PostState, form: FormData) {
  return submit('POST /wms/picklists', (jubelio) =>
    jubelio.createPicklist({
      salesorder_ids: ids(form, 'salesorder_id'),
      picker_id: optText(form, 'picker_id'),
      is_completed: bool(form, 'is_completed'),
    }),
  );
}

export async function scanPicklistAction(_prev: PostState, form: FormData) {
  return submit('POST /wms/picklists/{id}/scans', (jubelio) =>
    jubelio.scanPicklist(num(form, 'picklist_id'), {
      picklist_detail_id: num(form, 'picklist_detail_id'),
      serial_no: optText(form, 'serial_no'),
      batch_no: optText(form, 'batch_no'),
    }),
  );
}

export async function createPacklistAction(_prev: PostState, form: FormData) {
  return submit('POST /wms/packlists', (jubelio) =>
    jubelio.createPacklist({ salesorder_id: num(form, 'salesorder_id'), packer_id: optText(form, 'packer_id') }),
  );
}

export async function createShipmentAction(_prev: PostState, form: FormData) {
  return submit('POST /wms/shipments', (jubelio) =>
    jubelio.createShipment({
      salesorder_ids: ids(form, 'salesorder_id'),
      shipment_date: optDate(form, 'shipment_date'),
      employee_id: optText(form, 'employee_id'),
    }),
  );
}

export async function addShipmentOrdersAction(_prev: PostState, form: FormData) {
  return submit('POST /wms/shipments/{id}/orders', (jubelio) =>
    jubelio.addShipmentOrders(num(form, 'shipment_id'), { salesorder_ids: ids(form, 'salesorder_id') }),
  );
}

export async function receivePurchaseOrderAction(_prev: PostState, form: FormData) {
  return submit('POST /wms/inbound/purchase-orders/{id}/bills', (jubelio) =>
    jubelio.receivePurchaseOrder(num(form, 'purchaseorder_id'), {
      ref_no: optText(form, 'ref_no'),
      note: optText(form, 'note'),
      auto_placement: bool(form, 'auto_placement'),
      items: rows(form, ['purchaseorder_detail_id', 'qty'], (row) => ({
        purchaseorder_detail_id: num(row, 'purchaseorder_detail_id'),
        qty: num(row, 'qty'),
      })),
    }),
  );
}

export async function receiveTransferAction(_prev: PostState, form: FormData) {
  return submit('POST /wms/inbound/transfers/{id}', (jubelio) =>
    jubelio.receiveTransfer(num(form, 'item_transfer_id'), {
      note: optText(form, 'note'),
      auto_placement: bool(form, 'auto_placement'),
      items: rows(form, ['received_item_transfer_detail_id', 'qty_in_base'], (row) => ({
        received_item_transfer_detail_id: num(row, 'received_item_transfer_detail_id'),
        qty_in_base: num(row, 'qty_in_base'),
      })),
    }),
  );
}

export async function receiveSalesReturnAction(_prev: PostState, form: FormData) {
  return submit('POST /wms/inbound/item-receives/sales-returns', (jubelio) =>
    jubelio.receiveSalesReturn({
      contact_id: num(form, 'contact_id'),
      location_id: num(form, 'location_id'),
      transaction_date: optDate(form, 'transaction_date'),
      note: optText(form, 'note'),
      auto_placement: bool(form, 'auto_placement'),
      items: lines(form),
    }),
  );
}

export async function createPutawayAction(_prev: PostState, form: FormData) {
  return submit('POST /wms/inbound/item-putaway', (jubelio) =>
    jubelio.createPutaway({
      location_id: num(form, 'location_id'),
      doing_by: optText(form, 'doing_by'),
      auto: bool(form, 'auto'),
    }),
  );
}

export async function placePutawayItemAction(_prev: PostState, form: FormData) {
  return submit('POST /wms/inbound/item-putaway/{id}/items', (jubelio) =>
    jubelio.placePutawayItem(num(form, 'putaway_id'), {
      item_id: num(form, 'item_id'),
      qty_in_base: num(form, 'qty_in_base'),
      bin_id: num(form, 'bin_id'),
    }),
  );
}

export async function finishPutawayAction(_prev: PostState, form: FormData) {
  return submit('POST /wms/inbound/item-putaway/{id}/finish', (jubelio) =>
    jubelio.finishPutaway(num(form, 'putaway_id')),
  );
}

export async function createWmsPurchaseReturnAction(_prev: PostState, form: FormData) {
  return submit('POST /wms/outbound/purchase-returns', (jubelio) =>
    jubelio.createWmsPurchaseReturn({
      contact_id: num(form, 'contact_id'),
      location_id: num(form, 'location_id'),
      transaction_date: optDate(form, 'transaction_date'),
      note: optText(form, 'note'),
      lines: lines(form),
    }),
  );
}

export async function createTransferOutAction(_prev: PostState, form: FormData) {
  return submit('POST /wms/outbound/transfers-out', (jubelio) =>
    jubelio.createTransferOut({
      source_location_id: num(form, 'source_location_id'),
      destination_location_id: num(form, 'destination_location_id'),
      transaction_date: optDate(form, 'transaction_date'),
      note: optText(form, 'note'),
      items: rows(form, ['item_id', 'qty_in_base'], (row) => ({
        item_id: num(row, 'item_id'),
        qty_in_base: num(row, 'qty_in_base'),
      })),
    }),
  );
}

export async function printTransferOutAction(_prev: PostState, form: FormData) {
  return submit('POST /wms/outbound/transfers-out/{id}/print', (jubelio) =>
    jubelio.printTransferOut(num(form, 'item_transfer_id')),
  );
}

// ── Finance ──

/** Document lines: item, qty, price and optional tax per row. */
function lines(form: FormData) {
  return rows(form, ['item_id', 'qty', 'price', 'tax_id'], (row) => ({
    item_id: num(row, 'item_id'),
    qty: num(row, 'qty'),
    price: num(row, 'price'),
    tax_id: optNum(row, 'tax_id'),
  }));
}

export async function createInvoiceFromSalesOrderAction(_prev: PostState, form: FormData) {
  return submit('POST /finance/invoices/from-salesorder', (jubelio) =>
    jubelio.createInvoiceFromSalesOrder({ salesorder_id: num(form, 'salesorder_id') }),
  );
}

export async function createInvoiceAction(_prev: PostState, form: FormData) {
  return submit('POST /finance/invoices', (jubelio) =>
    jubelio.createInvoice({
      contact_id: num(form, 'contact_id'),
      location_id: num(form, 'location_id'),
      transaction_date: optDate(form, 'transaction_date'),
      due_date: date(form, 'due_date'),
      is_tax_included: bool(form, 'is_tax_included'),
      note: optText(form, 'note'),
      lines: lines(form),
    }),
  );
}

export async function createSalesReturnAction(_prev: PostState, form: FormData) {
  return submit('POST /finance/sales-returns', (jubelio) =>
    jubelio.createSalesReturn({
      contact_id: num(form, 'contact_id'),
      location_id: num(form, 'location_id'),
      transaction_date: optDate(form, 'transaction_date'),
      note: optText(form, 'note'),
      lines: lines(form),
    }),
  );
}

export async function createBillAction(_prev: PostState, form: FormData) {
  return submit('POST /finance/bills', (jubelio) =>
    jubelio.createBill({
      contact_id: num(form, 'contact_id'),
      location_id: num(form, 'location_id'),
      transaction_date: optDate(form, 'transaction_date'),
      payment_term: optNum(form, 'payment_term'),
      is_tax_included: bool(form, 'is_tax_included'),
      note: optText(form, 'note'),
      ref_no: optText(form, 'ref_no'),
      lines: lines(form),
    }),
  );
}

export async function createPurchaseReturnAction(_prev: PostState, form: FormData) {
  return submit('POST /finance/purchase-returns', (jubelio) =>
    jubelio.createPurchaseReturn({
      contact_id: num(form, 'contact_id'),
      location_id: num(form, 'location_id'),
      transaction_date: optDate(form, 'transaction_date'),
      note: optText(form, 'note'),
      lines: lines(form),
    }),
  );
}

export async function createCustomerPaymentAction(_prev: PostState, form: FormData) {
  return submit('POST /finance/customer-payments', (jubelio) =>
    jubelio.createCustomerPayment({
      contact_id: num(form, 'contact_id'),
      account_id: num(form, 'account_id'),
      transaction_date: optDate(form, 'transaction_date'),
      note: optText(form, 'note'),
      lines: rows(form, ['invoice_id', 'amount'], (row) => ({
        invoice_id: num(row, 'invoice_id'),
        amount: optNum(row, 'amount'),
      })),
    }),
  );
}

export async function createSupplierPaymentAction(_prev: PostState, form: FormData) {
  return submit('POST /finance/supplier-payments', (jubelio) =>
    jubelio.createSupplierPayment({
      contact_id: num(form, 'contact_id'),
      account_id: num(form, 'account_id'),
      transaction_date: optDate(form, 'transaction_date'),
      note: optText(form, 'note'),
      lines: rows(form, ['bill_id', 'amount'], (row) => ({
        bill_id: num(row, 'bill_id'),
        amount: optNum(row, 'amount'),
      })),
    }),
  );
}

export async function createCashBankTransactionAction(_prev: PostState, form: FormData) {
  return submit('POST /finance/cash-bank-transactions', (jubelio) =>
    jubelio.createCashBankTransaction({
      type: text(form, 'type') === 'payment' ? 'payment' : 'receive',
      contact_id: num(form, 'contact_id'),
      account_id: num(form, 'account_id'),
      transaction_date: optDate(form, 'transaction_date'),
      note: optText(form, 'note'),
      lines: rows(form, ['line_account_id', 'amount', 'description'], (row) => ({
        account_id: num(row, 'line_account_id'),
        amount: num(row, 'amount'),
        description: optText(row, 'description'),
      })),
    }),
  );
}

export async function createSalesOrderAction(_prev: PostState, form: FormData) {
  return submit('POST /finance/sales-orders', (jubelio) =>
    jubelio.createSalesOrder({
      contact_id: num(form, 'contact_id'),
      location_id: num(form, 'location_id'),
      transaction_date: optDate(form, 'transaction_date'),
      is_tax_included: bool(form, 'is_tax_included'),
      is_paid: bool(form, 'is_paid'),
      note: optText(form, 'note'),
      lines: lines(form),
    }),
  );
}

export async function createPurchaseOrderAction(_prev: PostState, form: FormData) {
  return submit('POST /finance/purchase-orders', (jubelio) =>
    jubelio.createPurchaseOrder({
      contact_id: num(form, 'contact_id'),
      location_id: num(form, 'location_id'),
      transaction_date: optDate(form, 'transaction_date'),
      payment_term: optNum(form, 'payment_term'),
      is_tax_included: bool(form, 'is_tax_included'),
      note: optText(form, 'note'),
      lines: lines(form),
    }),
  );
}

export async function createJournalAction(_prev: PostState, form: FormData) {
  return submit('POST /finance/journals', (jubelio) => {
    const lines = rows(form, ['account_id', 'debit', 'credit', 'description'], (row) => {
      const debit = optNum(row, 'debit') ?? 0;
      const credit = optNum(row, 'credit') ?? 0;
      if (debit > 0 === credit > 0) throw new FormInputError('isi debit atau kredit (salah satu saja).');
      return {
        account_id: num(row, 'account_id'),
        debit: debit > 0 ? debit : undefined,
        credit: credit > 0 ? credit : undefined,
        description: optText(row, 'description'),
      };
    });
    if (lines.length < 2) throw new FormInputError('Jurnal butuh minimal 2 baris.');
    const debit = lines.reduce((sum, l) => sum + (l.debit ?? 0), 0);
    const credit = lines.reduce((sum, l) => sum + (l.credit ?? 0), 0);
    // Compared in cents so float sums like 0.1 + 0.2 still balance.
    if (Math.round(debit * 100) !== Math.round(credit * 100))
      throw new FormInputError(`Jurnal tidak balance: debit ${debit}, kredit ${credit}.`);
    return jubelio.createJournal({
      transaction_date: date(form, 'transaction_date'),
      notes: optText(form, 'notes'),
      lines,
    });
  });
}

// ── Lookups for the forms ──

export type ChannelCategoryOption = { id: string; name: string; hasChildren: boolean };

/** Children of a marketplace category (`parentId` "0" = the channel's roots), for the mapping form. */
export async function getChannelCategoriesAction(
  channelId: number,
  parentId: string,
): Promise<{ options: ChannelCategoryOption[]; error: string | null }> {
  const session = await getSession();
  if (!session) return { options: [], error: 'Session tidak ada atau sudah habis.' };
  try {
    const jubelio = await jubelioFor(session.merchantId);
    const detail = await jubelio.getChannelCategory(channelId, parentId);
    return {
      options: detail.children.map((c) => ({
        id: c.channel_category_id,
        name: c.category_name,
        hasChildren: c.has_children,
      })),
      error: null,
    };
  } catch (err) {
    return { options: [], error: err instanceof Error ? err.message : String(err) };
  }
}

export type DetailKind = 'picklist-lines' | 'po-lines' | 'transfer-lines' | 'putaway-items' | 'location-bins';
export type DetailOption = { value: string; label: string };

/**
 * Options that depend on a record picked first (lines of a picklist, purchase order or transfer, items left
 * in a putaway, bins of a location). Each kind reads one GET detail endpoint.
 */
export async function getDetailOptionsAction(
  kind: DetailKind,
  id: number,
): Promise<{ options: DetailOption[]; error: string | null }> {
  const session = await getSession();
  if (!session) return { options: [], error: 'Session tidak ada atau sudah habis.' };
  try {
    const jubelio = await jubelioFor(session.merchantId);
    let options: DetailOption[] = [];
    if (kind === 'picklist-lines') {
      // GET /wms/picklists/{id}
      const picklist = await jubelio.getPicklist(id);
      options = picklist.items.map((l) => ({
        value: String(l.picklist_detail_id),
        label: `${String(l.salesorder_no ?? l.salesorder_id)} · ${String(l.item_code ?? l.item_id)} · picked ${String(l.qty_picked ?? 0)}/${String(l.qty_ordered ?? '?')}`,
      }));
    } else if (kind === 'po-lines') {
      // GET /wms/inbound/purchase-orders/{id}
      const po = await jubelio.getInboundPurchaseOrder(id);
      options = po.lines.map((l) => ({
        value: String(l.purchaseorder_detail_id),
        label: `${String(l.item_code ?? l.item_id)} · ${String(l.item_name ?? '')} · qty ${String(l.qty ?? '?')}`,
      }));
    } else if (kind === 'transfer-lines') {
      // GET /wms/inbound/transfers/{id}
      const transfer = await jubelio.getInboundTransfer(id);
      options = transfer.items.map((l) => ({
        value: String(l.item_transfer_detail_id),
        label: `${String(l.item_code ?? l.item_id)} · ${String(l.item_name ?? '')} · qty ${l.qty_in_base}`,
      }));
    } else if (kind === 'putaway-items') {
      // GET /wms/inbound/item-putaway/{id}
      const putaway = await jubelio.getPutaway(id);
      options = putaway.to_place.map((i) => ({
        value: String(i.item_id),
        label: `${i.item_code} · ${i.item_name} · sisa ${i.available_qty}`,
      }));
    } else if (kind === 'location-bins') {
      // GET /wms/locations/{id}
      const location = await jubelio.getLocation(id);
      options = location.bins.map((b) => ({ value: String(b.bin_id), label: String(b.bin_final_code ?? b.bin_id) }));
    }
    return { options, error: null };
  } catch (err) {
    return { options: [], error: err instanceof Error ? err.message : String(err) };
  }
}

/** Dropdown options of one POST form, loaded when the form is opened. Only the GETs in `keys` run. */
export async function getFormOptionsAction(keys: (keyof FormOptions)[]): Promise<FormOptions> {
  const session = await getSession();
  const jubelio = session ? await jubelioFor(session.merchantId) : null;
  if (!jubelio) {
    const error = 'Session tidak ada atau sudah habis. Buka app lagi dari Jubelio.';
    return Object.fromEntries(keys.map((k) => [k, { items: [], error }])) as unknown as FormOptions;
  }
  return loadPostOptions(jubelio, keys);
}

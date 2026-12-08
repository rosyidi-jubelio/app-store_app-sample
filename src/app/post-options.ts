import { LOCATION_ID } from '@/app/locations';
import type { FormOptions, Options } from '@/app/post-forms';
import type { JubelioApi } from '@/lib/jubelio';

/** Runs a GET and turns its rows into select options. A failed call gives no options plus the error. */
async function options<T>(
  fn: () => Promise<T[]>,
  toOption: (row: T) => { value: string | number; label: string; meta?: string | number; metaLabel?: string },
): Promise<Options> {
  try {
    const rows = await fn();
    return {
      items: rows.map(toOption).map((o) => ({
        value: String(o.value),
        label: o.label,
        meta: o.meta == null ? undefined : String(o.meta),
        metaLabel: o.metaLabel,
      })),
      error: null,
    };
  } catch (err) {
    return { items: [], error: err instanceof Error ? err.message : String(err) };
  }
}

/** One loader per dropdown source. Lists take the first 100 rows (the API's maximum page size). */
function loaders(jubelio: JubelioApi): Record<keyof FormOptions, () => Promise<Options>> {
  return {
    // GET /catalog/categories
    categories: () =>
      options(
        async () => (await jubelio.getCategories(1, 100)).data,
        (c) => ({ value: c.category_id, label: `${c.full_category_name || c.category_name} (#${c.category_id})` }),
      ),

    // GET /catalog/products → one option per SKU
    skus: () =>
      options(
        async () => (await jubelio.getProducts(1, 100)).data.flatMap((p) => p.product_skus),
        (s) => ({ value: s.item_id, label: `${s.item_code} · ${s.item_name} (#${s.item_id})` }),
      ),

    // Hardcoded: GET /locations is not used.
    locations: async () => ({ items: [{ value: String(LOCATION_ID), label: `Lokasi #${LOCATION_ID}` }], error: null }),

    // GET /stores
    stores: () =>
      options(
        () => jubelio.getStores(),
        (st) => ({
          value: st.store_id,
          label: `${st.store_name} · ${st.channel_name ?? 'INTERNAL'} (#${st.store_id})`,
        }),
      ),

    // GET /finance/sales-orders
    salesOrders: () =>
      options(
        async () => (await jubelio.getSalesOrders(1, 100)).data,
        (o) => ({ value: o.salesorder_id, label: `${o.salesorder_no} · ${o.customer_name}`, meta: o.salesorder_no }),
      ),

    // GET /wms/picklists/ready-to-pick
    readyToPick: () =>
      options(
        async () => (await jubelio.getReadyToPick(1, 100)).data,
        (o) => ({ value: o.salesorder_id, label: `${o.salesorder_no} · ${o.customer_name}` }),
      ),

    // GET /wms/picklists
    picklists: () =>
      options(
        async () => (await jubelio.getPicklists(1, 100)).data,
        (p) => ({ value: p.picklist_id, label: `${p.picklist_no} · ${p.status} · ${p.location_name}` }),
      ),

    // GET /wms/packlists/ready-to-pack
    readyToPack: () =>
      options(
        async () => (await jubelio.getReadyToPack(1, 100)).data,
        (o) => ({ value: o.salesorder_id, label: `${o.salesorder_no} · ${o.customer_name}` }),
      ),

    // GET /wms/shipments/ready-to-ship
    readyToShip: () =>
      options(
        async () => (await jubelio.getReadyToShip(1, 100)).data,
        (o) => ({ value: o.salesorder_id, label: `${o.salesorder_no} · ${o.customer_name} · ${o.shipper ?? '-'}` }),
      ),

    // GET /wms/shipments (only open ones can take more orders)
    openShipments: () =>
      options(
        async () => (await jubelio.getShipments(1, 100)).data.filter((sh) => !sh.is_completed),
        (sh) => ({ value: sh.shipment_header_id, label: `${sh.shipment_no} · ${sh.courier_name}` }),
      ),

    // GET /wms/inbound/purchase-orders
    inboundPurchaseOrders: () =>
      options(
        async () => (await jubelio.getInboundPurchaseOrders(1, 100)).data,
        (o) => ({
          value: o.purchaseorder_id,
          label: `${o.purchaseorder_no} · ${o.supplier_name} · ${o.location_name}`,
        }),
      ),

    // GET /wms/inbound/transfers
    inboundTransfers: () =>
      options(
        async () => (await jubelio.getInboundTransfers(1, 100)).data,
        (t) => ({ value: t.item_transfer_id, label: `${t.item_transfer_no} · ${t.transaction_date.slice(0, 10)}` }),
      ),

    // GET /wms/inbound/item-putaway
    putaways: () =>
      options(
        async () => (await jubelio.getPutaways(1, 100)).data,
        // meta = the putaway's location, used to list its bins
        (p) => ({
          value: p.putaway_id,
          label: `${p.putaway_no} · ${p.location_name} · ${p.percentage}%`,
          meta: p.location_id,
        }),
      ),

    // GET /wms/outbound/transfers-out/open
    openTransfersOut: () =>
      options(
        async () => (await jubelio.getTransfersOut('open', 1, 100)).data,
        (t) => ({ value: t.item_transfer_id, label: `${t.item_transfer_no} · ${t.transaction_date.slice(0, 10)}` }),
      ),

    // GET /finance/customer-contacts
    customers: () =>
      options(
        async () => (await jubelio.getCustomerContacts(1, 100)).data,
        (c) => ({ value: c.contact_id, label: `${c.contact_name} (#${c.contact_id})` }),
      ),

    // GET /finance/supplier-contacts
    suppliers: () =>
      options(
        async () => (await jubelio.getSupplierContacts(1, 100)).data,
        (c) => ({ value: c.contact_id, label: `${c.contact_name} (#${c.contact_id})` }),
      ),

    // GET /finance/accounts
    accounts: () =>
      options(
        async () => (await jubelio.getAccounts(1, 100)).data,
        (a) => ({ value: a.account_id, label: `${a.account_code} · ${a.account_name} — ${a.category_name}` }),
      ),

    // GET /finance/taxes
    taxes: () =>
      options(
        async () => (await jubelio.getTaxes(1, 100)).data,
        (t) => ({ value: t.tax_id, label: `${t.tax_name} (${t.rate}%)` }),
      ),

    // GET /finance/invoices → only those with something left to pay
    openInvoices: () =>
      options(
        async () => (await jubelio.getInvoices(1, 100)).data.filter((i) => i.due > 0),
        // meta = the invoice's customer; the payment form lists customers from it
        (i) => ({
          value: i.invoice_id,
          label: `${i.invoice_no} · ${i.customer_name} · sisa ${i.due}`,
          meta: i.contact_id,
          metaLabel: i.customer_name,
        }),
      ),

    // GET /finance/bills → only those with something left to pay
    openBills: () =>
      options(
        async () => (await jubelio.getBills(1, 100)).data.filter((b) => b.due > 0),
        // meta = the bill's supplier; the payment form lists suppliers from it
        (b) => ({
          value: b.bill_id,
          label: `${b.bill_no} · ${b.supplier_name} · sisa ${b.due}`,
          meta: b.contact_id,
          metaLabel: b.supplier_name,
        }),
      ),
  };
}

/**
 * Loads, one call at a time, only the dropdown sources a module's POST forms use; the rest stay empty.
 */
export async function loadPostOptions(jubelio: JubelioApi, keys: (keyof FormOptions)[]): Promise<FormOptions> {
  const all = loaders(jubelio);
  const result = {} as FormOptions;
  for (const key of Object.keys(all) as (keyof FormOptions)[]) {
    result[key] = { items: [], error: null };
  }
  for (const key of keys) {
    result[key] = await all[key]();
  }
  return result;
}

'use server';

import { LOCATION_ID } from '@/app/locations';
import { PAGE_SIZE } from '@/app/paging';
import type { JubelioApi } from '@/lib/jubelio';
import { JubelioApiError } from '@/lib/jubelio/errors';
import { jubelioFor } from '@/lib/jubelio-app';
import { getSession } from '@/lib/session';

/** Every GET endpoint shown in the module tabs. Each one is only called when its table is opened. */
export type GetKey =
  // Merchant
  | 'merchant'
  | 'stores'
  // Catalog
  | 'categories'
  | 'category'
  | 'categoryChildren'
  | 'categoryAncestors'
  | 'rootCategories'
  | 'categoryMappings'
  | 'attributeMappings'
  | 'attributeOptions'
  | 'variationMappings'
  | 'variationOptions'
  | 'channelRoot'
  | 'channelCategory'
  | 'products'
  | 'product'
  | 'items'
  | 'onlinePrices'
  | 'offlinePrices'
  | 'promotionPrices'
  | 'priceSyncFailures'
  | 'priceAdjustments'
  | 'priceAdjustment'
  | 'priceAdjustmentItems'
  | 'onlinePromotions'
  | 'promotionItems'
  // WMS
  | 'location'
  | 'locationDefaultBin'
  | 'locationItemsOnStock'
  | 'readyToPick'
  | 'pickOrder'
  | 'picklists'
  | 'picklist'
  | 'finishedPicks'
  | 'readyToPack'
  | 'packOrder'
  | 'packlists'
  | 'packlist'
  | 'finishedPacks'
  | 'readyToShip'
  | 'shipOrder'
  | 'shipments'
  | 'shipment'
  | 'shipmentPrint'
  | 'inboundPurchaseOrders'
  | 'inboundPurchaseOrder'
  | 'inboundTransfers'
  | 'inboundTransfer'
  | 'onlineReturns'
  | 'itemReceives'
  | 'receivedBill'
  | 'receivedBillBarcodes'
  | 'receivedTransfer'
  | 'salesReturnSource'
  | 'receivedSalesReturn'
  | 'putaways'
  | 'putaway'
  | 'wmsPurchaseReturns'
  | 'wmsPurchaseReturn'
  | 'returnSuppliers'
  | 'returnSupplierBills'
  | 'returnBillItems'
  | 'transfersOutOpen'
  | 'transfersOutInTransit'
  | 'transfersOutFinished'
  | 'transferOut'
  // Finance
  | 'invoices'
  | 'invoice'
  | 'invoiceCogs'
  | 'salesReturns'
  | 'salesReturn'
  | 'bills'
  | 'bill'
  | 'purchaseReturns'
  | 'purchaseReturn'
  | 'customerPayments'
  | 'customerPayment'
  | 'supplierPayments'
  | 'supplierPayment'
  | 'cashBankTransactions'
  | 'cashBankTransaction'
  | 'supplierContacts'
  | 'supplierContact'
  | 'customerContacts'
  | 'customerContact'
  | 'salesOrders'
  | 'salesOrder'
  | 'salesOrderEscrow'
  | 'purchaseOrders'
  | 'purchaseOrder'
  | 'assets'
  | 'asset'
  | 'assetDepreciations'
  | 'accounts'
  | 'account'
  | 'accountCategories'
  | 'taxes'
  | 'journals'
  | 'journal'
  // Reference
  | 'provinces'
  | 'cities'
  | 'districts'
  | 'subdistricts';

export type GetResult = { data: unknown; error: string | null; path: string | null };

/** Thrown when a parameter the endpoint needs has not been chosen yet. */
class Skip extends Error {}

/** Calls one GET endpoint with the parameters chosen in its dropdowns. Returns the path actually called. */
async function call(
  jubelio: JubelioApi,
  key: GetKey,
  page: number,
  params: string[],
): Promise<{ path: string; data: unknown }> {
  const n = PAGE_SIZE;
  /** The i-th chosen parameter. */
  const param = (i = 0) => {
    const value = params[i];
    if (!value) throw new Skip('pilih parameter dulu');
    return value;
  };
  switch (key) {
    // ── Merchant ──
    case 'merchant':
      return { path: '/merchant', data: await jubelio.getMerchant() };
    case 'stores':
      return { path: '/stores', data: await jubelio.getStores() };

    // ── Catalog: Categories ──
    case 'categories':
      return { path: '/catalog/categories', data: await jubelio.getCategories(page, n) };
    case 'category': {
      const id = Number(param());
      return { path: `/catalog/categories/${id}`, data: await jubelio.getCategory(Number(id)) };
    }
    case 'categoryChildren': {
      const id = Number(param());
      return { path: `/catalog/categories/${id}/children`, data: await jubelio.getCategoryChildren(Number(id)) };
    }
    case 'categoryAncestors': {
      const id = Number(param());
      return { path: `/catalog/categories/${id}/ancestors`, data: await jubelio.getCategoryAncestors(Number(id)) };
    }
    case 'rootCategories':
      return { path: '/catalog/categories/0/children', data: await jubelio.getCategoryChildren(0) };

    // ── Catalog: Category Mappings ──
    case 'categoryMappings':
      return { path: '/catalog/categories/mappings', data: await jubelio.getCategoryMappings(page, n) };
    case 'attributeMappings': {
      const [catId, channelId] = param().split(':').map(Number);
      return {
        path: `/catalog/categories/${catId}/mappings/${channelId}/attributes`,
        data: await jubelio.getAttributeMappings(catId, channelId, page, n),
      };
    }
    case 'attributeOptions': {
      const [catId, channelId] = param().split(':').map(Number);
      return {
        path: `/catalog/categories/${catId}/mappings/${channelId}/attribute-options`,
        data: await jubelio.getAttributeOptions(catId, channelId),
      };
    }
    case 'variationMappings': {
      const [catId, channelId] = param().split(':').map(Number);
      return {
        path: `/catalog/categories/${catId}/mappings/${channelId}/variations`,
        data: await jubelio.getVariationMappings(catId, channelId, page, n),
      };
    }
    case 'variationOptions': {
      const [catId, channelId] = param().split(':').map(Number);
      return {
        path: `/catalog/categories/${catId}/mappings/${channelId}/variation-options`,
        data: await jubelio.getVariationOptions(catId, channelId),
      };
    }

    // ── Catalog: Channel Categories (Shopee = 64) ──
    case 'channelRoot':
      return { path: '/catalog/categories/channel-categories/64/0', data: await jubelio.getChannelCategory(64, '0') };
    case 'channelCategory': {
      const id = param();
      return {
        path: `/catalog/categories/channel-categories/64/${id}`,
        data: await jubelio.getChannelCategory(64, String(id)),
      };
    }

    // ── Catalog: Products ──
    case 'products':
      return { path: '/catalog/products', data: await jubelio.getProducts(page, n) };
    case 'product': {
      const id = Number(param());
      return { path: `/catalog/products/${id}`, data: await jubelio.getProduct(Number(id)) };
    }
    case 'items':
      return { path: '/catalog/items', data: await jubelio.getItems(page, n) };

    // ── Catalog: Prices ──
    case 'onlinePrices':
      return { path: '/catalog/prices/online', data: await jubelio.getOnlinePrices(page, n) };
    case 'offlinePrices':
      return { path: '/catalog/prices/offline', data: await jubelio.getOfflinePrices(page, n) };
    case 'promotionPrices':
      return { path: '/catalog/prices/on-promotion', data: await jubelio.getPromotionPrices(page, n) };
    case 'priceSyncFailures':
      return { path: '/catalog/prices/sync-failures', data: await jubelio.getPriceSyncFailures(page, n) };
    case 'priceAdjustments':
      return { path: '/catalog/prices/adjustments', data: await jubelio.getPriceAdjustments(page, n) };
    case 'priceAdjustment': {
      const id = Number(param());
      return { path: `/catalog/prices/adjustments/${id}`, data: await jubelio.getPriceAdjustment(id) };
    }
    case 'priceAdjustmentItems': {
      const id = Number(param());
      return {
        path: `/catalog/prices/adjustments/${id}/items`,
        data: await jubelio.getPriceAdjustmentItems(id, page, n),
      };
    }

    // ── Catalog: Promotions ──
    case 'onlinePromotions':
      return { path: '/catalog/promotions/online', data: await jubelio.getOnlinePromotions(page, n) };
    case 'promotionItems': {
      const storeId = Number(param());
      return {
        path: `/catalog/promotions/online/items?store_id=${storeId}`,
        data: await jubelio.getPromotionItemCandidates(storeId, page, n),
      };
    }

    // ── WMS: Locations (ID hardcoded, GET /locations is not used) ──
    case 'location':
      return { path: `/wms/locations/${LOCATION_ID}`, data: await jubelio.getLocation(LOCATION_ID) };
    case 'locationDefaultBin':
      return {
        path: `/wms/locations/${LOCATION_ID}/default-bin`,
        data: await jubelio.getLocationDefaultBin(LOCATION_ID),
      };
    case 'locationItemsOnStock':
      return {
        path: `/wms/locations/${LOCATION_ID}/items-on-stock`,
        data: await jubelio.getLocationItemsOnStock(LOCATION_ID, page, n),
      };

    // ── WMS: Picking ──
    case 'readyToPick':
      return { path: '/wms/picklists/ready-to-pick', data: await jubelio.getReadyToPick(page, n) };
    case 'pickOrder': {
      const id = Number(param());
      return { path: `/wms/picklists/orders/${id}`, data: await jubelio.getPicklistOrder(Number(id)) };
    }
    case 'picklists':
      return { path: '/wms/picklists', data: await jubelio.getPicklists(page, n) };
    case 'picklist': {
      const id = Number(param());
      return { path: `/wms/picklists/${id}`, data: await jubelio.getPicklist(Number(id)) };
    }
    case 'finishedPicks':
      return { path: '/wms/picklists/finished', data: await jubelio.getFinishedPicks(page, n) };

    // ── WMS: Packing ──
    case 'readyToPack':
      return { path: '/wms/packlists/ready-to-pack', data: await jubelio.getReadyToPack(page, n) };
    case 'packOrder': {
      const id = Number(param());
      return { path: `/wms/packlists/orders/${id}`, data: await jubelio.getPacklistOrder(Number(id)) };
    }
    case 'packlists':
      return { path: '/wms/packlists', data: await jubelio.getPacklists(page, n) };
    case 'packlist': {
      const id = Number(param());
      return { path: `/wms/packlists/${id}`, data: await jubelio.getPacklist(Number(id)) };
    }
    case 'finishedPacks':
      return { path: '/wms/packlists/finished', data: await jubelio.getFinishedPacks(page, n) };

    // ── WMS: Shipments ──
    case 'readyToShip':
      return { path: '/wms/shipments/ready-to-ship', data: await jubelio.getReadyToShip(page, n) };
    case 'shipOrder': {
      const id = Number(param());
      return { path: `/wms/shipments/orders/${id}`, data: await jubelio.getShipmentOrder(Number(id)) };
    }
    case 'shipments':
      return { path: '/wms/shipments', data: await jubelio.getShipments(page, n) };
    case 'shipment': {
      const id = Number(param());
      return { path: `/wms/shipments/${id}`, data: await jubelio.getShipment(Number(id)) };
    }
    case 'shipmentPrint': {
      const id = Number(param());
      return { path: `/wms/shipments/${id}/print`, data: await jubelio.getShipmentPrint(Number(id)) };
    }

    // ── WMS: Inbound ──
    case 'inboundPurchaseOrders':
      return { path: '/wms/inbound/purchase-orders', data: await jubelio.getInboundPurchaseOrders(page, n) };
    case 'inboundPurchaseOrder': {
      const id = Number(param());
      return { path: `/wms/inbound/purchase-orders/${id}`, data: await jubelio.getInboundPurchaseOrder(Number(id)) };
    }
    case 'inboundTransfers':
      return { path: '/wms/inbound/transfers', data: await jubelio.getInboundTransfers(page, n) };
    case 'inboundTransfer': {
      const id = Number(param());
      return { path: `/wms/inbound/transfers/${id}`, data: await jubelio.getInboundTransfer(Number(id)) };
    }
    case 'onlineReturns':
      return {
        path: '/wms/inbound/online-channel-return?status=unprocessed',
        data: await jubelio.getOnlineChannelReturns('unprocessed', page, n),
      };
    case 'itemReceives':
      return { path: '/wms/inbound/item-receives', data: await jubelio.getItemReceives(page, n) };
    case 'receivedBill': {
      const id = Number(param());
      return { path: `/wms/inbound/item-receives/bills/${id}`, data: await jubelio.getItemReceiveBill(Number(id)) };
    }
    case 'receivedBillBarcodes': {
      const id = Number(param());
      return {
        path: `/wms/inbound/item-receives/bills/${id}/barcodes`,
        data: await jubelio.getItemReceiveBillBarcodes(Number(id)),
      };
    }
    case 'receivedTransfer': {
      const id = Number(param());
      return {
        path: `/wms/inbound/item-receives/transfers/${id}`,
        data: await jubelio.getItemReceiveTransfer(Number(id)),
      };
    }
    case 'salesReturnSource': {
      const no = param();
      return {
        path: `/wms/inbound/item-receives/sales-returns/source?salesorder_no=${no}`,
        data: await jubelio.getSalesReturnSource(String(no)),
      };
    }
    case 'receivedSalesReturn': {
      const id = Number(param());
      return {
        path: `/wms/inbound/item-receives/sales-returns/${id}`,
        data: await jubelio.getItemReceiveSalesReturn(Number(id)),
      };
    }

    // ── WMS: Putaway ──
    case 'putaways':
      return { path: '/wms/inbound/item-putaway', data: await jubelio.getPutaways(page, n) };
    case 'putaway': {
      const id = Number(param());
      return { path: `/wms/inbound/item-putaway/${id}`, data: await jubelio.getPutaway(Number(id)) };
    }

    // ── WMS: Outbound ──
    case 'wmsPurchaseReturns':
      return { path: '/wms/outbound/purchase-returns', data: await jubelio.getWmsPurchaseReturns(page, n) };
    case 'wmsPurchaseReturn': {
      const id = Number(param());
      return { path: `/wms/outbound/purchase-returns/${id}`, data: await jubelio.getWmsPurchaseReturn(Number(id)) };
    }
    case 'returnSuppliers':
      return {
        path: '/wms/outbound/purchase-returns/suppliers',
        data: await jubelio.getPurchaseReturnSuppliers(page, n),
      };
    case 'returnSupplierBills': {
      const id = Number(param());
      return {
        path: `/wms/outbound/purchase-returns/suppliers/${id}/bills`,
        data: await jubelio.getPurchaseReturnSupplierBills(id, page, n),
      };
    }
    case 'returnBillItems': {
      // params: [supplier, bill]
      const id = Number(param(1));
      return {
        path: `/wms/outbound/purchase-returns/bills/${id}/items`,
        data: await jubelio.getPurchaseReturnBillItems(Number(id)),
      };
    }
    case 'transfersOutOpen':
      return { path: '/wms/outbound/transfers-out/open', data: await jubelio.getTransfersOut('open', page, n) };
    case 'transfersOutInTransit':
      return {
        path: '/wms/outbound/transfers-out/in-transit',
        data: await jubelio.getTransfersOut('in-transit', page, n),
      };
    case 'transfersOutFinished':
      return { path: '/wms/outbound/transfers-out/finished', data: await jubelio.getTransfersOut('finished', page, n) };
    case 'transferOut': {
      const id = Number(param());
      return { path: `/wms/outbound/transfers-out/${id}`, data: await jubelio.getTransferOut(Number(id)) };
    }

    // ── Finance ──
    case 'invoices':
      return { path: '/finance/invoices', data: await jubelio.getInvoices(page, n) };
    case 'invoice': {
      const id = Number(param());
      return { path: `/finance/invoices/${id}`, data: await jubelio.getInvoice(Number(id)) };
    }
    case 'invoiceCogs': {
      const id = Number(param());
      return { path: `/finance/invoices/${id}/cogs`, data: await jubelio.getInvoiceCogs(Number(id)) };
    }
    case 'salesReturns':
      return { path: '/finance/sales-returns', data: await jubelio.getSalesReturns(page, n) };
    case 'salesReturn': {
      const id = Number(param());
      return { path: `/finance/sales-returns/${id}`, data: await jubelio.getSalesReturn(Number(id)) };
    }
    case 'bills':
      return { path: '/finance/bills', data: await jubelio.getBills(page, n) };
    case 'bill': {
      const id = Number(param());
      return { path: `/finance/bills/${id}`, data: await jubelio.getBill(Number(id)) };
    }
    case 'purchaseReturns':
      return { path: '/finance/purchase-returns', data: await jubelio.getPurchaseReturns(page, n) };
    case 'purchaseReturn': {
      const id = Number(param());
      return { path: `/finance/purchase-returns/${id}`, data: await jubelio.getPurchaseReturn(Number(id)) };
    }
    case 'customerPayments':
      return { path: '/finance/customer-payments', data: await jubelio.getCustomerPayments(page, n) };
    case 'customerPayment': {
      const id = Number(param());
      return { path: `/finance/customer-payments/${id}`, data: await jubelio.getCustomerPayment(Number(id)) };
    }
    case 'supplierPayments':
      return { path: '/finance/supplier-payments', data: await jubelio.getSupplierPayments(page, n) };
    case 'supplierPayment': {
      const id = Number(param());
      return { path: `/finance/supplier-payments/${id}`, data: await jubelio.getSupplierPayment(Number(id)) };
    }
    case 'cashBankTransactions':
      return { path: '/finance/cash-bank-transactions', data: await jubelio.getCashBankTransactions(page, n) };
    case 'cashBankTransaction': {
      const id = Number(param());
      return {
        path: `/finance/cash-bank-transactions/${id}`,
        data: await jubelio.getCashBankTransaction(Number(id)),
      };
    }
    case 'supplierContacts':
      return { path: '/finance/supplier-contacts', data: await jubelio.getSupplierContacts(page, n) };
    case 'supplierContact': {
      const id = Number(param());
      return { path: `/finance/supplier-contacts/${id}`, data: await jubelio.getSupplierContact(Number(id)) };
    }
    case 'customerContacts':
      return { path: '/finance/customer-contacts', data: await jubelio.getCustomerContacts(page, n) };
    case 'customerContact': {
      const id = Number(param());
      return { path: `/finance/customer-contacts/${id}`, data: await jubelio.getCustomerContact(Number(id)) };
    }
    case 'salesOrders':
      return { path: '/finance/sales-orders', data: await jubelio.getSalesOrders(page, n) };
    case 'salesOrder': {
      const id = Number(param());
      return { path: `/finance/sales-orders/${id}`, data: await jubelio.getSalesOrder(Number(id)) };
    }
    case 'salesOrderEscrow': {
      const id = Number(param());
      return { path: `/finance/sales-orders/${id}/escrow`, data: await jubelio.getSalesOrderEscrow(Number(id)) };
    }
    case 'purchaseOrders':
      return { path: '/finance/purchase-orders', data: await jubelio.getPurchaseOrders(page, n) };
    case 'purchaseOrder': {
      const id = Number(param());
      return { path: `/finance/purchase-orders/${id}`, data: await jubelio.getPurchaseOrder(Number(id)) };
    }
    case 'assets':
      return { path: '/finance/assets', data: await jubelio.getAssets(page, n) };
    case 'asset': {
      const id = Number(param());
      return { path: `/finance/assets/${id}`, data: await jubelio.getAsset(Number(id)) };
    }
    case 'assetDepreciations': {
      const id = Number(param());
      return {
        path: `/finance/assets/${id}/depreciations`,
        data: await jubelio.getAssetDepreciations(Number(id), page, n),
      };
    }
    case 'accounts':
      return { path: '/finance/accounts', data: await jubelio.getAccounts(page, n) };
    case 'account': {
      const id = Number(param());
      return { path: `/finance/accounts/${id}`, data: await jubelio.getAccount(Number(id)) };
    }
    case 'accountCategories':
      return { path: '/finance/accounts/categories', data: await jubelio.getAccountCategories(page, n) };
    case 'taxes':
      return { path: '/finance/taxes', data: await jubelio.getTaxes(page, n) };
    case 'journals':
      return { path: '/finance/journals', data: await jubelio.getJournals(page, n) };
    case 'journal': {
      const id = Number(param());
      return { path: `/finance/journals/${id}`, data: await jubelio.getJournal(Number(id)) };
    }

    // ── Reference ──
    case 'provinces':
      return { path: '/regions/provinces', data: await jubelio.getProvinces() };
    case 'cities': {
      const provinceId = param();
      return {
        path: `/regions/cities?province_id=${provinceId}`,
        data: await jubelio.getCities(String(provinceId)),
      };
    }
    case 'districts': {
      // params: [province, city]
      const cityId = param(1);
      return { path: `/regions/districts?city_id=${cityId}`, data: await jubelio.getDistricts(String(cityId)) };
    }
    case 'subdistricts': {
      // params: [province, city, district]
      const districtId = param(2);
      return {
        path: `/regions/subdistricts?district_id=${districtId}`,
        data: await jubelio.getSubdistricts(String(districtId)),
      };
    }
  }
}

/** Called by a GET table when it is opened (and its parameters are chosen), and again for every page. */
export async function getEndpointAction(key: GetKey, page = 1, params: string[] = []): Promise<GetResult> {
  const session = await getSession();
  if (!session)
    return { data: null, path: null, error: 'Session tidak ada atau sudah habis. Buka app lagi dari Jubelio.' };
  try {
    const jubelio = await jubelioFor(session.merchantId);
    const { path, data } = await call(jubelio, key, page, params);
    return { data, path, error: null };
  } catch (err) {
    if (err instanceof Skip) return { data: null, path: null, error: `dilewati: ${err.message}` };
    if (err instanceof JubelioApiError) {
      return {
        data: null,
        path: null,
        error: `${err.message}${err.requestId ? `\nrequest_id: ${err.requestId}` : ''}`,
      };
    }
    return { data: null, path: null, error: err instanceof Error ? err.message : String(err) };
  }
}

// ── Parameter dropdowns ──

/** Lists that fill the parameter dropdowns of the GET tables. Some depend on the parameter chosen before them. */
export type ParamSource =
  | 'categories'
  | 'mappings'
  | 'channelCategories'
  | 'products'
  | 'priceAdjustments'
  | 'stores'
  | 'readyToPick'
  | 'picklists'
  | 'readyToPack'
  | 'packlists'
  | 'readyToShip'
  | 'shipments'
  | 'inboundPurchaseOrders'
  | 'inboundTransfers'
  | 'receivedBills'
  | 'receivedTransfers'
  | 'receivedSalesReturns'
  | 'salesOrderNos'
  | 'putaways'
  | 'wmsPurchaseReturns'
  | 'returnSuppliers'
  | 'returnSupplierBills'
  | 'transfersOut'
  | 'invoices'
  | 'salesReturns'
  | 'bills'
  | 'purchaseReturns'
  | 'customerPayments'
  | 'supplierPayments'
  | 'cashBankTransactions'
  | 'supplierContacts'
  | 'customerContacts'
  | 'salesOrders'
  | 'purchaseOrders'
  | 'assets'
  | 'accounts'
  | 'journals'
  | 'provinces'
  | 'cities'
  | 'districts';

export type ParamOption = { value: string; label: string };

/** One parameter dropdown of a GET table. */
export type ParamStep = { label: string; source: ParamSource };

const opt = (value: string | number, label: string): ParamOption => ({ value: String(value), label });

/** Options of one source (first 100 rows). `parents` are the values chosen in the dropdowns before it. */
async function paramOptions(jubelio: JubelioApi, source: ParamSource, parents: string[]): Promise<ParamOption[]> {
  const n = 100;
  const parent = parents.at(-1) ?? '';
  switch (source) {
    case 'categories':
      return (await jubelio.getCategories(1, n)).data.map((c) =>
        opt(c.category_id, `${c.full_category_name || c.category_name} (#${c.category_id})`),
      );
    case 'mappings':
      // value = "category_id:channel_id"
      return (await jubelio.getCategoryMappings(1, n)).data.flatMap((c) =>
        c.mappings.map((m) =>
          opt(
            `${c.category_id}:${m.channel_id}`,
            `${c.full_category_name || c.category_name} → channel ${m.channel_id}: ${m.channel_full_category_name ?? m.channel_category_id}`,
          ),
        ),
      );
    case 'channelCategories':
      return (await jubelio.getChannelCategory(64, '0')).children.map((c) =>
        opt(c.channel_category_id, `${c.category_name} (#${c.channel_category_id})`),
      );
    case 'products':
      return (await jubelio.getProducts(1, n)).data.map((p) =>
        opt(p.item_group_id, `${p.item_group_name} (#${p.item_group_id})`),
      );
    case 'priceAdjustments':
      return (await jubelio.getPriceAdjustments(1, n)).data.map((a) =>
        opt(a.adjustment_id, `${a.adjustment_no} · ${a.type}`),
      );
    case 'stores':
      return (await jubelio.getStores()).map((st) =>
        opt(st.store_id, `${st.store_name} · ${st.channel_name ?? 'INTERNAL'}`),
      );
    case 'readyToPick':
      return (await jubelio.getReadyToPick(1, n)).data.map((o) =>
        opt(o.salesorder_id, `${o.salesorder_no} · ${o.customer_name}`),
      );
    case 'picklists':
      return (await jubelio.getPicklists(1, n)).data.map((p) => opt(p.picklist_id, `${p.picklist_no} · ${p.status}`));
    case 'readyToPack':
      return (await jubelio.getReadyToPack(1, n)).data.map((o) =>
        opt(o.salesorder_id, `${o.salesorder_no} · ${o.customer_name}`),
      );
    case 'packlists':
      return (await jubelio.getPacklists(1, n)).data
        .filter((o) => o.packlist_id)
        .map((o) => opt(o.packlist_id!, `packlist #${o.packlist_id} · ${o.salesorder_no}`));
    case 'readyToShip':
      return (await jubelio.getReadyToShip(1, n)).data.map((o) =>
        opt(o.salesorder_id, `${o.salesorder_no} · ${o.customer_name}`),
      );
    case 'shipments':
      return (await jubelio.getShipments(1, n)).data.map((sh) =>
        opt(sh.shipment_header_id, `${sh.shipment_no} · ${sh.courier_name}`),
      );
    case 'inboundPurchaseOrders':
      return (await jubelio.getInboundPurchaseOrders(1, n)).data.map((o) =>
        opt(o.purchaseorder_id, `${o.purchaseorder_no} · ${o.supplier_name}`),
      );
    case 'inboundTransfers':
      return (await jubelio.getInboundTransfers(1, n)).data.map((t) => opt(t.item_transfer_id, t.item_transfer_no));
    case 'receivedBills':
      return (await jubelio.getItemReceives(1, n, 'bill')).data.map((r) => opt(r.trx_id, r.trx_no));
    case 'receivedTransfers':
      return (await jubelio.getItemReceives(1, n, 'transfer')).data.map((r) => opt(r.trx_id, r.trx_no));
    case 'receivedSalesReturns':
      return (await jubelio.getItemReceives(1, n, 'sales_return')).data.map((r) => opt(r.trx_id, r.trx_no));
    case 'salesOrderNos':
      return (await jubelio.getSalesOrders(1, n)).data.map((o) =>
        opt(o.salesorder_no, `${o.salesorder_no} · ${o.customer_name}`),
      );
    case 'putaways':
      return (await jubelio.getPutaways(1, n)).data.map((p) =>
        opt(p.putaway_id, `${p.putaway_no} · ${p.location_name}`),
      );
    case 'wmsPurchaseReturns':
      return (await jubelio.getWmsPurchaseReturns(1, n)).data.map((r) =>
        opt(r.purchase_return_id, `${r.return_no} · ${r.supplier_name}`),
      );
    case 'returnSuppliers':
      return (await jubelio.getPurchaseReturnSuppliers(1, n)).data.map((c) => opt(c.contact_id, c.contact_name));
    case 'returnSupplierBills':
      return (await jubelio.getPurchaseReturnSupplierBills(Number(parent), 1, n)).data.map((b) =>
        opt(b.doc_id, b.doc_number),
      );
    case 'transfersOut': {
      const states = ['open', 'in-transit', 'finished'] as const;
      const lists = await Promise.all(states.map((state) => jubelio.getTransfersOut(state, 1, n)));
      return lists.flatMap((list, i) =>
        list.data.map((t) => opt(t.item_transfer_id, `${t.item_transfer_no} · ${states[i]}`)),
      );
    }
    case 'invoices':
      return (await jubelio.getInvoices(1, n)).data.map((i) =>
        opt(i.invoice_id, `${i.invoice_no} · ${i.customer_name}`),
      );
    case 'salesReturns':
      return (await jubelio.getSalesReturns(1, n)).data.map((r) =>
        opt(r.sales_return_id, `${r.return_no} · ${r.customer_name}`),
      );
    case 'bills':
      return (await jubelio.getBills(1, n)).data.map((b) => opt(b.bill_id, `${b.bill_no} · ${b.supplier_name}`));
    case 'purchaseReturns':
      return (await jubelio.getPurchaseReturns(1, n)).data.map((r) =>
        opt(r.purchase_return_id, `${r.return_no} · ${r.supplier_name}`),
      );
    case 'customerPayments':
      return (await jubelio.getCustomerPayments(1, n)).data.map((p) =>
        opt(p.payment_id, `${p.payment_no} · ${p.customer_name}`),
      );
    case 'supplierPayments':
      return (await jubelio.getSupplierPayments(1, n)).data.map((p) =>
        opt(p.payment_id, `${p.payment_no} · ${p.supplier_name}`),
      );
    case 'cashBankTransactions':
      return (await jubelio.getCashBankTransactions(1, n)).data.map((t) =>
        opt(t.transaction_id, `${t.transaction_no} · ${t.type} · ${t.contact_name}`),
      );
    case 'supplierContacts':
      return (await jubelio.getSupplierContacts(1, n)).data.map((c) => opt(c.contact_id, c.contact_name));
    case 'customerContacts':
      return (await jubelio.getCustomerContacts(1, n)).data.map((c) => opt(c.contact_id, c.contact_name));
    case 'salesOrders':
      return (await jubelio.getSalesOrders(1, n)).data.map((o) =>
        opt(o.salesorder_id, `${o.salesorder_no} · ${o.customer_name}`),
      );
    case 'purchaseOrders':
      return (await jubelio.getPurchaseOrders(1, n)).data.map((o) =>
        opt(o.purchaseorder_id, `${o.purchaseorder_no} · ${o.supplier_name}`),
      );
    case 'assets':
      return (await jubelio.getAssets(1, n)).data.map((a) => opt(a.asset_id, `${a.asset_code} · ${a.asset_name}`));
    case 'accounts':
      return (await jubelio.getAccounts(1, n)).data.map((a) =>
        opt(a.account_id, `${a.account_code} · ${a.account_name}`),
      );
    case 'journals':
      return (await jubelio.getJournals(1, n)).data.map((j) =>
        opt(j.journal_id, `${j.journal_no} · ${j.transaction_date.slice(0, 10)}`),
      );
    case 'provinces':
      return (await jubelio.getProvinces()).map((r) => opt(r.province_id, r.name));
    case 'cities':
      return (await jubelio.getCities(parent)).map((r) => opt(r.city_id, r.name));
    case 'districts':
      return (await jubelio.getDistricts(parent)).map((r) => opt(r.district_id, r.name));
  }
}

/** Fills one parameter dropdown of a GET table. */
export async function getParamOptionsAction(
  source: ParamSource,
  parents: string[] = [],
): Promise<{ options: ParamOption[]; error: string | null }> {
  const session = await getSession();
  if (!session) return { options: [], error: 'Session tidak ada atau sudah habis. Buka app lagi dari Jubelio.' };
  try {
    const jubelio = await jubelioFor(session.merchantId);
    return { options: await paramOptions(jubelio, source, parents), error: null };
  } catch (err) {
    return { options: [], error: err instanceof Error ? err.message : String(err) };
  }
}

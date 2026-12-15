import "server-only";

import { createHmac, timingSafeEqual } from "node:crypto";

import {
  JubelioApiError,
  OAuthError,
  SessionTokenError,
} from "@/lib/jubelio/errors";
import type {
  Account,
  AccountCategory,
  AccountSummary,
  ActionResult,
  Asset,
  AssetDepreciation,
  AssetSummary,
  AttributeMapping,
  AttributeOption,
  Bill,
  BillInput,
  BillSummary,
  CashBankTransaction,
  CashBankTransactionInput,
  CashBankTransactionSummary,
  Category,
  CategoryInput,
  CategoryMapping,
  CategoryMappingInput,
  CategoryMappingItem,
  CategorySummary,
  ChannelCategoryDetail,
  ContactDetail,
  ContactSummary,
  CustomerPayment,
  CustomerPaymentInput,
  CustomerPaymentSummary,
  Invoice,
  InvoiceCogs,
  InvoiceFromSalesOrderInput,
  InvoiceInput,
  InvoiceSummary,
  Item,
  Journal,
  JournalInput,
  JournalSummary,
  LocationDetail,
  MerchantProfile,
  OfflinePrice,
  OfflinePriceAdjustmentInput,
  OnlinePrice,
  OnlinePriceAdjustmentInput,
  OnlinePromotionSummary,
  OnlineSlashPricePromotion,
  PacklistCreateInput,
  Page,
  PicklistCreateInput,
  PicklistScanInput,
  PriceAdjustment,
  PriceAdjustmentItem,
  PriceSyncFailure,
  Product,
  ProductInput,
  ProductSummary,
  PromotionItemCandidate,
  PromotionPrice,
  PurchaseOrder,
  PurchaseOrderInput,
  PurchaseOrderSummary,
  PurchaseReturn,
  PurchaseReturnInput,
  PurchaseReturnSummary,
  PutawayCreateInput,
  PutawayPlaceInput,
  ReceivePurchaseOrderInput,
  ReceiveTransferInput,
  RegionCity,
  RegionDistrict,
  RegionProvince,
  RegionSubdistrict,
  SalesOrder,
  SalesOrderEscrow,
  SalesOrderInput,
  SalesOrderSummary,
  SalesReturn,
  SalesReturnInput,
  SalesReturnSummary,
  SessionTokenClaims,
  ShipmentCreateInput,
  ShipmentOrdersAddInput,
  SlashPriceInput,
  Store,
  SupplierPayment,
  SupplierPaymentInput,
  SupplierPaymentSummary,
  Tax,
  TokenSet,
  TransferOutCreateInput,
  UploadedImage,
  VariationMapping,
  VariationOption,
  WmsInboundBarcodes,
  WmsInboundItemReceiveSummary,
  WmsInboundPurchaseOrderSummary,
  WmsInboundTransfer,
  WmsInboundTransferSummary,
  WmsIncomingTransfer,
  WmsItemReceiveType,
  WmsLocationDefaultBin,
  WmsLocationItemOnStock,
  WmsOnlineReturnLine,
  WmsOrderDetail,
  WmsPacklist,
  WmsPicklist,
  WmsPicklistCreateResult,
  WmsPicklistSummary,
  WmsPurchaseReturnBillItem,
  WmsPurchaseReturnSummary,
  WmsPurchaseReturnSupplierBill,
  WmsPutaway,
  WmsPutawaySummary,
  WmsQueueOrder,
  WmsReceivedTransfer,
  WmsSalesReturnInput,
  WmsSalesReturnSource,
  WmsShipment,
  WmsShipmentPrint,
  WmsShipmentSummary,
  WmsShippingLabelResult,
  WmsTransferOut,
  WmsTransferOutDeliveryNote,
  WmsTransferOutSummary,
} from "@/lib/jubelio/types";

const AUTH_URL = "https://open-api-auth.qm-staging-k8s.jubelio.io";
const API_URL = "https://kong.rnd.jubelio.io/openapi/v1";
const TIMEOUT_MS = 15_000;
const MERCHANT_ID_PATTERN = /^(SBX-)?[0-9A-HJKMNP-TV-Z]{12}$/i;
const SESSION_TOKEN_ISSUER = "https://jubelio.com";
const SESSION_TOKEN_LEEWAY_SECONDS = 10;

type Query = Record<string, string | number | undefined>;

type Envelope<T> = {
  data: T;
  meta: unknown;
  error: { code: string; message: string } | null;
  request_id: string;
};

export type JubelioApiOptions = {
  clientId: string;
  clientSecret: string;
  merchantId?: string;
  accessToken?: string;
  refreshToken?: string | null;
  authUrl?: string;
  apiUrl?: string;
  logger?: Pick<Console, "info" | "error">;
};

class JubelioApi {
  clientId: string;
  clientSecret: string;
  merchantId: string | null;
  accessToken: string | null;
  refreshTokenValue: string | null;
  authUrl: string;
  apiUrl: string;
  logger: Pick<Console, "info" | "error">;

  constructor(options: JubelioApiOptions) {
    this.clientId = options.clientId;
    this.clientSecret = options.clientSecret;
    this.merchantId = options.merchantId ?? null;
    this.accessToken = options.accessToken ?? null;
    this.refreshTokenValue = options.refreshToken ?? null;
    this.authUrl = (options.authUrl ?? AUTH_URL).replace(/\/$/, "");
    this.apiUrl = (options.apiUrl ?? API_URL).replace(/\/$/, "");
    this.logger = options.logger ?? console;
  }

  onTokenRefreshed: (tokens: TokenSet) => Promise<void> = async () => {};

  onRefreshTokenExpired: () => Promise<void> = async () => {};

  async callAuth(params: Record<string, string>): Promise<TokenSet> {
    const res = await fetch(`${this.authUrl}/oauth/token`, {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
        Accept: "application/json",
      },
      body: new URLSearchParams({
        ...params,
        client_id: this.clientId,
        client_secret: this.clientSecret,
      }),
      cache: "no-store",
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });

    const payload = await res.json().catch(() => null);
    if (!res.ok) {
      throw new OAuthError(
        payload?.error ?? "server_error",
        payload?.error_description ?? `token endpoint returned ${res.status}`,
        res.status,
      );
    }

    const tokens = payload as TokenSet;
    if (
      !tokens?.access_token ||
      !MERCHANT_ID_PATTERN.test(tokens.merchant_id ?? "")
    ) {
      throw new OAuthError(
        "server_error",
        "token response is missing access_token or merchant_id",
        502,
      );
    }
    tokens.merchant_id = tokens.merchant_id.toUpperCase();

    this.merchantId = tokens.merchant_id;
    this.accessToken = tokens.access_token;
    this.refreshTokenValue = tokens.refresh_token ?? this.refreshTokenValue;
    return tokens;
  }

  async callAPI<T>(
    method: string,
    path: string,
    query: Query = {},
    body: unknown = null,
    retry = 0,
  ): Promise<Envelope<T>> {
    if (!this.accessToken || !this.merchantId) {
      throw new Error(
        "JubelioApi needs accessToken and merchantId before calling the API",
      );
    }

    const url = new URL(`${this.apiUrl}${path}`);
    for (const [key, value] of Object.entries(query)) {
      if (value !== undefined) url.searchParams.set(key, String(value));
    }

    const headers: Record<string, string> = {
      Authorization: `Bearer ${this.accessToken}`,
      "jubelio-merchant-id": this.merchantId,
      Accept: "application/json",
    };
    // FormData (multipart upload) sets its own Content-Type with the boundary.
    const isForm = body instanceof FormData;
    if (body !== null && !isForm) headers["Content-Type"] = "application/json";
    const res = await fetch(url, {
      method,
      headers,
      body: body === null ? undefined : isForm ? body : JSON.stringify(body),
      cache: "no-store",
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });

    if (res.status === 401 && retry === 0 && this.refreshTokenValue) {
      await this.refreshToken();
      return this.callAPI<T>(method, path, query, body, retry + 1);
    }

    const payload = (await res.json().catch(() => null)) as Envelope<T> | null;
    if (!res.ok || !payload || payload.error) {
      throw new JubelioApiError(
        res.status,
        payload?.error?.code ?? "unknown_error",
        payload?.error?.message ?? res.statusText,
        payload?.request_id ?? res.headers.get("x-request-id"),
      );
    }
    return payload;
  }

  verifySessionToken(token: string): SessionTokenClaims {
    const parts = token.split(".");
    if (parts.length !== 3) {
      throw new SessionTokenError("malformed");
    }
    const [headerPart, payloadPart, signaturePart] = parts;

    let header: { alg?: string };
    let claims: SessionTokenClaims;
    try {
      header = JSON.parse(
        Buffer.from(headerPart, "base64url").toString("utf8"),
      );
      claims = JSON.parse(
        Buffer.from(payloadPart, "base64url").toString("utf8"),
      );
    } catch {
      throw new SessionTokenError("malformed");
    }
    if (header.alg !== "HS256") {
      throw new SessionTokenError("unexpected alg");
    }

    const expected = createHmac("sha256", this.clientSecret)
      .update(`${headerPart}.${payloadPart}`)
      .digest();
    const actual = Buffer.from(signaturePart, "base64url");
    if (
      expected.length !== actual.length ||
      !timingSafeEqual(expected, actual)
    ) {
      throw new SessionTokenError("bad signature");
    }

    const now = Math.floor(Date.now() / 1000);
    if (
      typeof claims.exp !== "number" ||
      claims.exp + SESSION_TOKEN_LEEWAY_SECONDS < now
    ) {
      throw new SessionTokenError("expired");
    }
    if (
      typeof claims.iat === "number" &&
      claims.iat - SESSION_TOKEN_LEEWAY_SECONDS > now
    ) {
      throw new SessionTokenError("issued in the future");
    }
    if (claims.iss !== SESSION_TOKEN_ISSUER) {
      throw new SessionTokenError("wrong issuer");
    }
    const audience = Array.isArray(claims.aud) ? claims.aud : [claims.aud];
    if (!audience.includes(this.clientId)) {
      throw new SessionTokenError("issued for another app");
    }
    if (!claims.jti || !MERCHANT_ID_PATTERN.test(claims.merchant_id ?? "")) {
      throw new SessionTokenError("missing jti or merchant_id");
    }

    claims.merchant_id = claims.merchant_id.toUpperCase();
    return claims;
  }

  getToken(code: string) {
    return this.callAuth({
      grant_type: "authorization_code",
      code,
    });
  }

  async refreshToken() {
    if (!this.refreshTokenValue) {
      throw new Error("no refresh token to refresh with");
    }
    try {
      const tokens = await this.callAuth({
        grant_type: "refresh_token",
        refresh_token: this.refreshTokenValue,
      });
      await this.onTokenRefreshed(tokens);
      return tokens;
    } catch (error) {
      if (error instanceof OAuthError && error.code === "invalid_grant") {
        await this.onRefreshTokenExpired();
      }
      throw error;
    }
  }

  async getList<T>(
    path: string,
    page = 1,
    pageSize = 20,
    query: Query = {},
  ): Promise<Page<T>> {
    const res = await this.callAPI<T[]>("GET", path, {
      page,
      page_size: pageSize,
      ...query,
    });
    return {
      data: res.data,
      meta: res.meta as Page<T>["meta"],
    };
  }

  async getOne<T>(path: string, query: Query = {}): Promise<T> {
    const res = await this.callAPI<T>("GET", path, query);
    return res.data;
  }

  // ── Merchant Info ──

  async getMerchant() {
    const res = await this.callAPI<MerchantProfile>("GET", "/merchant");
    return res.data;
  }

  /** Needs `merchant.store.read`. Not paged. */
  getStores() {
    return this.getOne<Store[]>("/stores");
  }

  // ── Catalog: Categories ──

  getCategories(page = 1, pageSize = 20, q?: string) {
    return this.getList<CategorySummary>(
      "/catalog/categories",
      page,
      pageSize,
      { q },
    );
  }

  getCategory(categoryId: number) {
    return this.getOne<Category>(`/catalog/categories/${categoryId}`);
  }

  /** `categoryId` 0 returns the root categories. */
  getCategoryChildren(categoryId: number) {
    return this.getOne<Category[]>(
      `/catalog/categories/${categoryId}/children`,
    );
  }

  getCategoryAncestors(categoryId: number) {
    return this.getOne<Category[]>(
      `/catalog/categories/${categoryId}/ancestors`,
    );
  }

  // ── Catalog: Category Mappings ──

  getCategoryMappings(page = 1, pageSize = 20, q?: string) {
    return this.getList<CategoryMappingItem>(
      "/catalog/categories/mappings",
      page,
      pageSize,
      { q },
    );
  }

  getAttributeMappings(
    categoryId: number,
    channelId: number,
    page = 1,
    pageSize = 20,
  ) {
    return this.getList<AttributeMapping>(
      `/catalog/categories/${categoryId}/mappings/${channelId}/attributes`,
      page,
      pageSize,
    );
  }

  getAttributeOptions(categoryId: number, channelId: number) {
    return this.getOne<AttributeOption[]>(
      `/catalog/categories/${categoryId}/mappings/${channelId}/attribute-options`,
    );
  }

  getVariationMappings(
    categoryId: number,
    channelId: number,
    page = 1,
    pageSize = 20,
  ) {
    return this.getList<VariationMapping>(
      `/catalog/categories/${categoryId}/mappings/${channelId}/variations`,
      page,
      pageSize,
    );
  }

  getVariationOptions(categoryId: number, channelId: number) {
    return this.getOne<VariationOption[]>(
      `/catalog/categories/${categoryId}/mappings/${channelId}/variation-options`,
    );
  }

  // ── Catalog: Channel Categories ──

  /** `channelCategoryId` "0" returns the channel's root categories in `children`. */
  getChannelCategory(channelId: number, channelCategoryId: string) {
    return this.getOne<ChannelCategoryDetail>(
      `/catalog/categories/channel-categories/${channelId}/${encodeURIComponent(channelCategoryId)}`,
    );
  }

  // ── Catalog: Products ──

  getProducts(page = 1, pageSize = 20, q?: string) {
    return this.getList<ProductSummary>("/catalog/products", page, pageSize, {
      q,
    });
  }

  getProduct(itemGroupId: number) {
    return this.getOne<Product>(`/catalog/products/${itemGroupId}`);
  }

  /** One row per SKU (item). */
  getItems(page = 1, pageSize = 20, q?: string) {
    return this.getList<Item>("/catalog/items", page, pageSize, { q });
  }

  // ── Catalog: Prices ──

  getOnlinePrices(page = 1, pageSize = 20, q?: string) {
    return this.getList<OnlinePrice>("/catalog/prices/online", page, pageSize, {
      q,
    });
  }

  getOfflinePrices(page = 1, pageSize = 20, q?: string) {
    return this.getList<OfflinePrice>(
      "/catalog/prices/offline",
      page,
      pageSize,
      { q },
    );
  }

  getPromotionPrices(page = 1, pageSize = 20, q?: string) {
    return this.getList<PromotionPrice>(
      "/catalog/prices/on-promotion",
      page,
      pageSize,
      { q },
    );
  }

  getPriceSyncFailures(page = 1, pageSize = 20, q?: string) {
    return this.getList<PriceSyncFailure>(
      "/catalog/prices/sync-failures",
      page,
      pageSize,
      { q },
    );
  }

  getPriceAdjustments(
    page = 1,
    pageSize = 20,
    type: "online" | "offline" = "online",
  ) {
    return this.getList<PriceAdjustment>(
      "/catalog/prices/adjustments",
      page,
      pageSize,
      { type },
    );
  }

  getPriceAdjustment(adjustmentId: number) {
    return this.getOne<PriceAdjustment>(
      `/catalog/prices/adjustments/${adjustmentId}`,
    );
  }

  getPriceAdjustmentItems(adjustmentId: number, page = 1, pageSize = 20) {
    return this.getList<PriceAdjustmentItem>(
      `/catalog/prices/adjustments/${adjustmentId}/items`,
      page,
      pageSize,
    );
  }

  // ── Catalog: Promotions ──

  getOnlinePromotions(page = 1, pageSize = 20) {
    return this.getList<OnlinePromotionSummary>(
      "/catalog/promotions/online",
      page,
      pageSize,
    );
  }

  /** SKUs of a store that can still join a promotion. `storeId` is required. */
  getPromotionItemCandidates(storeId: number, page = 1, pageSize = 20) {
    return this.getList<PromotionItemCandidate>(
      "/catalog/promotions/online/items",
      page,
      pageSize,
      {
        store_id: storeId,
      },
    );
  }

  // ── WMS: Locations ──

  getLocation(locationId: number) {
    return this.getOne<LocationDetail>(`/wms/locations/${locationId}`);
  }

  getLocationDefaultBin(locationId: number) {
    return this.getOne<WmsLocationDefaultBin>(
      `/wms/locations/${locationId}/default-bin`,
    );
  }

  getLocationItemsOnStock(locationId: number, page = 1, pageSize = 20) {
    return this.getList<WmsLocationItemOnStock>(
      `/wms/locations/${locationId}/items-on-stock`,
      page,
      pageSize,
    );
  }

  // ── WMS: Picking ──

  getReadyToPick(page = 1, pageSize = 20) {
    return this.getList<WmsQueueOrder>(
      "/wms/picklists/ready-to-pick",
      page,
      pageSize,
    );
  }

  getPicklists(page = 1, pageSize = 20) {
    return this.getList<WmsPicklistSummary>("/wms/picklists", page, pageSize);
  }

  getFinishedPicks(page = 1, pageSize = 20) {
    return this.getList<WmsQueueOrder>(
      "/wms/picklists/finished",
      page,
      pageSize,
    );
  }

  getPicklist(picklistId: number) {
    return this.getOne<WmsPicklist>(`/wms/picklists/${picklistId}`);
  }

  getPicklistOrder(salesorderId: number) {
    return this.getOne<WmsOrderDetail>(`/wms/picklists/orders/${salesorderId}`);
  }

  // ── WMS: Packing ──

  getReadyToPack(page = 1, pageSize = 20) {
    return this.getList<WmsQueueOrder>(
      "/wms/packlists/ready-to-pack",
      page,
      pageSize,
    );
  }

  getPacklists(page = 1, pageSize = 20) {
    return this.getList<WmsQueueOrder>("/wms/packlists", page, pageSize);
  }

  getFinishedPacks(page = 1, pageSize = 20) {
    return this.getList<WmsQueueOrder>(
      "/wms/packlists/finished",
      page,
      pageSize,
    );
  }

  getPacklist(packlistId: number) {
    return this.getOne<WmsPacklist>(`/wms/packlists/${packlistId}`);
  }

  getPacklistOrder(salesorderId: number) {
    return this.getOne<WmsOrderDetail>(`/wms/packlists/orders/${salesorderId}`);
  }

  // ── WMS: Shipments ──

  getReadyToShip(page = 1, pageSize = 20) {
    return this.getList<WmsQueueOrder>(
      "/wms/shipments/ready-to-ship",
      page,
      pageSize,
    );
  }

  getShipmentOrder(salesorderId: number) {
    return this.getOne<WmsOrderDetail>(`/wms/shipments/orders/${salesorderId}`);
  }

  getShipments(page = 1, pageSize = 20) {
    return this.getList<WmsShipmentSummary>("/wms/shipments", page, pageSize);
  }

  getShipment(shipmentId: number) {
    return this.getOne<WmsShipment>(`/wms/shipments/${shipmentId}`);
  }

  /** Returns the manifest as a base64 file. */
  getShipmentPrint(shipmentId: number) {
    return this.getOne<WmsShipmentPrint>(`/wms/shipments/${shipmentId}/print`);
  }

  // ── WMS: Inbound ──

  getInboundPurchaseOrders(page = 1, pageSize = 20) {
    return this.getList<WmsInboundPurchaseOrderSummary>(
      "/wms/inbound/purchase-orders",
      page,
      pageSize,
    );
  }

  getInboundPurchaseOrder(purchaseorderId: number) {
    return this.getOne<PurchaseOrder>(
      `/wms/inbound/purchase-orders/${purchaseorderId}`,
    );
  }

  getInboundTransfers(page = 1, pageSize = 20) {
    return this.getList<WmsInboundTransferSummary>(
      "/wms/inbound/transfers",
      page,
      pageSize,
    );
  }

  getInboundTransfer(itemTransferId: number) {
    return this.getOne<WmsInboundTransfer>(
      `/wms/inbound/transfers/${itemTransferId}`,
    );
  }

  /** `status` is required by the API. */
  getOnlineChannelReturns(
    status:
      | "unprocessed"
      | "rejected"
      | "approved"
      | "completed" = "unprocessed",
    page = 1,
    pageSize = 20,
  ) {
    return this.getList<WmsOnlineReturnLine>(
      "/wms/inbound/online-channel-return",
      page,
      pageSize,
      { status },
    );
  }

  getItemReceives(page = 1, pageSize = 20, type: WmsItemReceiveType = "all") {
    return this.getList<WmsInboundItemReceiveSummary>(
      "/wms/inbound/item-receives",
      page,
      pageSize,
      { type },
    );
  }

  getItemReceiveBill(billId: number) {
    return this.getOne<Bill>(`/wms/inbound/item-receives/bills/${billId}`);
  }

  getItemReceiveBillBarcodes(billId: number) {
    return this.getOne<WmsInboundBarcodes>(
      `/wms/inbound/item-receives/bills/${billId}/barcodes`,
    );
  }

  getItemReceiveTransfer(itemTransferId: number) {
    return this.getOne<WmsReceivedTransfer>(
      `/wms/inbound/item-receives/transfers/${itemTransferId}`,
    );
  }

  /** Invoices of a sales order that can be returned. `salesorderNo` is required. */
  getSalesReturnSource(salesorderNo: string) {
    return this.getOne<WmsSalesReturnSource[]>(
      "/wms/inbound/item-receives/sales-returns/source",
      {
        salesorder_no: salesorderNo,
      },
    );
  }

  getItemReceiveSalesReturn(salesReturnId: number) {
    return this.getOne<SalesReturn>(
      `/wms/inbound/item-receives/sales-returns/${salesReturnId}`,
    );
  }

  // ── WMS: Putaway ──

  getPutaways(page = 1, pageSize = 20) {
    return this.getList<WmsPutawaySummary>(
      "/wms/inbound/item-putaway",
      page,
      pageSize,
    );
  }

  getPutaway(putawayId: number) {
    return this.getOne<WmsPutaway>(`/wms/inbound/item-putaway/${putawayId}`);
  }

  // ── WMS: Outbound ──

  getWmsPurchaseReturns(page = 1, pageSize = 20) {
    return this.getList<WmsPurchaseReturnSummary>(
      "/wms/outbound/purchase-returns",
      page,
      pageSize,
    );
  }

  getPurchaseReturnSuppliers(page = 1, pageSize = 20) {
    return this.getList<ContactSummary>(
      "/wms/outbound/purchase-returns/suppliers",
      page,
      pageSize,
    );
  }

  getPurchaseReturnSupplierBills(supplierId: number, page = 1, pageSize = 20) {
    return this.getList<WmsPurchaseReturnSupplierBill>(
      `/wms/outbound/purchase-returns/suppliers/${supplierId}/bills`,
      page,
      pageSize,
    );
  }

  getPurchaseReturnBillItems(billId: number) {
    return this.getOne<WmsPurchaseReturnBillItem[]>(
      `/wms/outbound/purchase-returns/bills/${billId}/items`,
    );
  }

  getWmsPurchaseReturn(purchaseReturnId: number) {
    return this.getOne<PurchaseReturn>(
      `/wms/outbound/purchase-returns/${purchaseReturnId}`,
    );
  }

  getTransfersOut(
    state: "open" | "in-transit" | "finished",
    page = 1,
    pageSize = 20,
  ) {
    return this.getList<WmsTransferOutSummary>(
      `/wms/outbound/transfers-out/${state}`,
      page,
      pageSize,
    );
  }

  getTransferOut(itemTransferId: number) {
    return this.getOne<WmsTransferOut>(
      `/wms/outbound/transfers-out/${itemTransferId}`,
    );
  }

  // ── Finance ──

  getInvoices(page = 1, pageSize = 20) {
    return this.getList<InvoiceSummary>("/finance/invoices", page, pageSize);
  }

  getInvoice(invoiceId: number) {
    return this.getOne<Invoice>(`/finance/invoices/${invoiceId}`);
  }

  getInvoiceCogs(invoiceId: number) {
    return this.getOne<InvoiceCogs>(`/finance/invoices/${invoiceId}/cogs`);
  }

  getSalesReturns(page = 1, pageSize = 20) {
    return this.getList<SalesReturnSummary>(
      "/finance/sales-returns",
      page,
      pageSize,
    );
  }

  getSalesReturn(salesReturnId: number) {
    return this.getOne<SalesReturn>(`/finance/sales-returns/${salesReturnId}`);
  }

  getBills(page = 1, pageSize = 20) {
    return this.getList<BillSummary>("/finance/bills", page, pageSize);
  }

  getBill(billId: number) {
    return this.getOne<Bill>(`/finance/bills/${billId}`);
  }

  getPurchaseReturns(page = 1, pageSize = 20) {
    return this.getList<PurchaseReturnSummary>(
      "/finance/purchase-returns",
      page,
      pageSize,
    );
  }

  getPurchaseReturn(purchaseReturnId: number) {
    return this.getOne<PurchaseReturn>(
      `/finance/purchase-returns/${purchaseReturnId}`,
    );
  }

  getCustomerPayments(page = 1, pageSize = 20) {
    return this.getList<CustomerPaymentSummary>(
      "/finance/customer-payments",
      page,
      pageSize,
    );
  }

  getCustomerPayment(paymentId: number) {
    return this.getOne<CustomerPayment>(
      `/finance/customer-payments/${paymentId}`,
    );
  }

  getSupplierPayments(page = 1, pageSize = 20) {
    return this.getList<SupplierPaymentSummary>(
      "/finance/supplier-payments",
      page,
      pageSize,
    );
  }

  getSupplierPayment(paymentId: number) {
    return this.getOne<SupplierPayment>(
      `/finance/supplier-payments/${paymentId}`,
    );
  }

  getCashBankTransactions(page = 1, pageSize = 20) {
    return this.getList<CashBankTransactionSummary>(
      "/finance/cash-bank-transactions",
      page,
      pageSize,
    );
  }

  getCashBankTransaction(transactionId: number) {
    return this.getOne<CashBankTransaction>(
      `/finance/cash-bank-transactions/${transactionId}`,
    );
  }

  getSupplierContacts(page = 1, pageSize = 20) {
    return this.getList<ContactSummary>(
      "/finance/supplier-contacts",
      page,
      pageSize,
    );
  }

  getSupplierContact(contactId: number) {
    return this.getOne<ContactDetail>(
      `/finance/supplier-contacts/${contactId}`,
    );
  }

  getCustomerContacts(page = 1, pageSize = 20) {
    return this.getList<ContactSummary>(
      "/finance/customer-contacts",
      page,
      pageSize,
    );
  }

  getCustomerContact(contactId: number) {
    return this.getOne<ContactDetail>(
      `/finance/customer-contacts/${contactId}`,
    );
  }

  getSalesOrders(page = 1, pageSize = 20) {
    return this.getList<SalesOrderSummary>(
      "/finance/sales-orders",
      page,
      pageSize,
    );
  }

  getSalesOrder(salesOrderId: number) {
    return this.getOne<SalesOrder>(`/finance/sales-orders/${salesOrderId}`);
  }

  getSalesOrderEscrow(salesOrderId: number) {
    return this.getOne<SalesOrderEscrow>(
      `/finance/sales-orders/${salesOrderId}/escrow`,
    );
  }

  getPurchaseOrders(page = 1, pageSize = 20) {
    return this.getList<PurchaseOrderSummary>(
      "/finance/purchase-orders",
      page,
      pageSize,
    );
  }

  getPurchaseOrder(purchaseOrderId: number) {
    return this.getOne<PurchaseOrder>(
      `/finance/purchase-orders/${purchaseOrderId}`,
    );
  }

  getAssets(page = 1, pageSize = 20) {
    return this.getList<AssetSummary>("/finance/assets", page, pageSize);
  }

  getAsset(assetId: number) {
    return this.getOne<Asset>(`/finance/assets/${assetId}`);
  }

  getAssetDepreciations(assetId: number, page = 1, pageSize = 20) {
    return this.getList<AssetDepreciation>(
      `/finance/assets/${assetId}/depreciations`,
      page,
      pageSize,
    );
  }

  getAccounts(page = 1, pageSize = 20, q?: string) {
    return this.getList<AccountSummary>("/finance/accounts", page, pageSize, {
      q,
    });
  }

  getAccountCategories(page = 1, pageSize = 20, q?: string) {
    return this.getList<AccountCategory>(
      "/finance/accounts/categories",
      page,
      pageSize,
      { q },
    );
  }

  getAccount(accountId: number) {
    return this.getOne<Account>(`/finance/accounts/${accountId}`);
  }

  getTaxes(page = 1, pageSize = 20, q?: string) {
    return this.getList<Tax>("/finance/taxes", page, pageSize, { q });
  }

  getJournals(page = 1, pageSize = 20) {
    return this.getList<JournalSummary>("/finance/journals", page, pageSize);
  }

  getJournal(journalId: number) {
    return this.getOne<Journal>(`/finance/journals/${journalId}`);
  }

  // ── Reference ──

  getProvinces() {
    return this.getOne<RegionProvince[]>("/regions/provinces");
  }

  getCities(provinceId: string) {
    return this.getOne<RegionCity[]>("/regions/cities", {
      province_id: provinceId,
    });
  }

  getDistricts(cityId: string) {
    return this.getOne<RegionDistrict[]>("/regions/districts", {
      city_id: cityId,
    });
  }

  getSubdistricts(districtId: string) {
    return this.getOne<RegionSubdistrict[]>("/regions/subdistricts", {
      district_id: districtId,
    });
  }

  // ── POST: Catalog ──

  /** Needs `catalog.category.write`. `parent_id` 0 makes a root category. */
  async createCategory(input: CategoryInput) {
    const res = await this.callAPI<ActionResult>(
      "POST",
      "/catalog/categories",
      {},
      input,
    );
    return res.data;
  }

  /** Needs `catalog.category.write`. Maps a Jubelio category to a marketplace category. */
  async saveCategoryMapping(input: CategoryMappingInput) {
    const res = await this.callAPI<CategoryMapping>(
      "POST",
      "/catalog/categories/mappings",
      {},
      input,
    );
    return res.data;
  }

  /** Needs `catalog.product.write`. */
  async createProduct(input: ProductInput) {
    const res = await this.callAPI<Product>(
      "POST",
      "/catalog/products",
      {},
      input,
    );
    return res.data;
  }

  /** Needs `catalog.product_image.write`. Sent as multipart/form-data. The returned `url` goes into a product's `images`. */
  async uploadImage(file: Blob, name: string, altName?: string) {
    const form = new FormData();
    form.append("file", file, name);
    form.append("name", name);
    if (altName) form.append("alt_name", altName);
    const res = await this.callAPI<UploadedImage>(
      "POST",
      "/catalog/images",
      {},
      form,
    );
    return res.data;
  }

  /** Needs `catalog.price.write`. Changes SKU default prices and/or store prices. */
  async createOnlinePriceAdjustment(input: OnlinePriceAdjustmentInput) {
    const res = await this.callAPI<ActionResult>(
      "POST",
      "/catalog/prices/adjustments/online",
      {},
      input,
    );
    return res.data;
  }

  /** Needs `catalog.price.write`. Changes SKU prices per location. */
  async createOfflinePriceAdjustment(input: OfflinePriceAdjustmentInput) {
    const res = await this.callAPI<ActionResult>(
      "POST",
      "/catalog/prices/adjustments/offline",
      {},
      input,
    );
    return res.data;
  }

  /** Needs `catalog.promotion.write`. */
  async createSlashPricePromotion(input: SlashPriceInput) {
    const res = await this.callAPI<OnlineSlashPricePromotion>(
      "POST",
      "/catalog/promotions/online/slash-price",
      {},
      input,
    );
    return res.data;
  }

  // ── POST: WMS ──

  /** Needs `wms.shipping_label.write`. Labels come back as base64 files. */
  async printShippingLabels(salesorderIds: number[]) {
    const res = await this.callAPI<WmsShippingLabelResult>(
      "POST",
      "/wms/orders/shipping-labels",
      {},
      {
        salesorder_ids: salesorderIds,
      },
    );
    return res.data;
  }

  /** Needs `wms.picklist.write`. */
  async createPicklist(input: PicklistCreateInput) {
    const res = await this.callAPI<WmsPicklistCreateResult>(
      "POST",
      "/wms/picklists",
      {},
      input,
    );
    return res.data;
  }

  /** Needs `wms.picklist.write`. Picks one unit of a picklist line. */
  async scanPicklist(picklistId: number, input: PicklistScanInput) {
    const res = await this.callAPI<WmsPicklist>(
      "POST",
      `/wms/picklists/${picklistId}/scans`,
      {},
      input,
    );
    return res.data;
  }

  /** Needs `wms.packlist.write`. */
  async createPacklist(input: PacklistCreateInput) {
    const res = await this.callAPI<WmsPacklist>(
      "POST",
      "/wms/packlists",
      {},
      input,
    );
    return res.data;
  }

  /** Needs `wms.shipment.write`. */
  async createShipment(input: ShipmentCreateInput) {
    const res = await this.callAPI<WmsShipment>(
      "POST",
      "/wms/shipments",
      {},
      input,
    );
    return res.data;
  }

  /** Needs `wms.shipment.write`. */
  async addShipmentOrders(shipmentId: number, input: ShipmentOrdersAddInput) {
    const res = await this.callAPI<WmsShipment>(
      "POST",
      `/wms/shipments/${shipmentId}/orders`,
      {},
      input,
    );
    return res.data;
  }

  /** Needs `wms.purchase_order.write`. Receives purchase order lines into a new bill. */
  async receivePurchaseOrder(
    purchaseorderId: number,
    input: ReceivePurchaseOrderInput,
  ) {
    const res = await this.callAPI<Bill>(
      "POST",
      `/wms/inbound/purchase-orders/${purchaseorderId}/bills`,
      {},
      input,
    );
    return res.data;
  }

  /** Needs `wms.transfer_in.write`. */
  async receiveTransfer(itemTransferId: number, input: ReceiveTransferInput) {
    const res = await this.callAPI<WmsIncomingTransfer>(
      "POST",
      `/wms/inbound/transfers/${itemTransferId}`,
      {},
      input,
    );
    return res.data;
  }

  /** Needs `wms.item_receive.write`. */
  async receiveSalesReturn(input: WmsSalesReturnInput) {
    const res = await this.callAPI<SalesReturn>(
      "POST",
      "/wms/inbound/item-receives/sales-returns",
      {},
      input,
    );
    return res.data;
  }

  /** Needs `wms.putaway.write`. */
  async createPutaway(input: PutawayCreateInput) {
    const res = await this.callAPI<WmsPutaway>(
      "POST",
      "/wms/inbound/item-putaway",
      {},
      input,
    );
    return res.data;
  }

  /** Needs `wms.putaway.write`. */
  async placePutawayItem(putawayId: number, input: PutawayPlaceInput) {
    const res = await this.callAPI<WmsPutaway>(
      "POST",
      `/wms/inbound/item-putaway/${putawayId}/items`,
      {},
      input,
    );
    return res.data;
  }

  /** Needs `wms.putaway.write`. No body. */
  async finishPutaway(putawayId: number) {
    const res = await this.callAPI<WmsPutaway>(
      "POST",
      `/wms/inbound/item-putaway/${putawayId}/finish`,
    );
    return res.data;
  }

  /** Needs `wms.purchase_return.write`. Same body as POST /finance/purchase-returns. */
  async createWmsPurchaseReturn(input: PurchaseReturnInput) {
    const res = await this.callAPI<PurchaseReturn>(
      "POST",
      "/wms/outbound/purchase-returns",
      {},
      input,
    );
    return res.data;
  }

  /** Needs `wms.transfer_out.write`. */
  async createTransferOut(input: TransferOutCreateInput) {
    const res = await this.callAPI<WmsTransferOut>(
      "POST",
      "/wms/outbound/transfers-out",
      {},
      input,
    );
    return res.data;
  }

  /** Needs `wms.transfer_out.write`. No body; returns the delivery note as a base64 file. */
  async printTransferOut(itemTransferId: number) {
    const res = await this.callAPI<WmsTransferOutDeliveryNote>(
      "POST",
      `/wms/outbound/transfers-out/${itemTransferId}/print`,
    );
    return res.data;
  }

  // ── POST: Finance ──

  /** Needs `finance.invoice.create`. Invoices a whole sales order. */
  async createInvoiceFromSalesOrder(input: InvoiceFromSalesOrderInput) {
    const res = await this.callAPI<Invoice>(
      "POST",
      "/finance/invoices/from-salesorder",
      {},
      input,
    );
    return res.data;
  }

  /** Needs `finance.invoice.create`. */
  async createInvoice(input: InvoiceInput) {
    const res = await this.callAPI<Invoice>(
      "POST",
      "/finance/invoices",
      {},
      input,
    );
    return res.data;
  }

  /** Needs `finance.sales_return.create`. */
  async createSalesReturn(input: SalesReturnInput) {
    const res = await this.callAPI<SalesReturn>(
      "POST",
      "/finance/sales-returns",
      {},
      input,
    );
    return res.data;
  }

  /** Needs `finance.bill.create`. */
  async createBill(input: BillInput) {
    const res = await this.callAPI<Bill>("POST", "/finance/bills", {}, input);
    return res.data;
  }

  /** Needs `finance.purchase_return.create`. */
  async createPurchaseReturn(input: PurchaseReturnInput) {
    const res = await this.callAPI<PurchaseReturn>(
      "POST",
      "/finance/purchase-returns",
      {},
      input,
    );
    return res.data;
  }

  /** Needs `finance.customer_payment.create`. */
  async createCustomerPayment(input: CustomerPaymentInput) {
    const res = await this.callAPI<CustomerPayment>(
      "POST",
      "/finance/customer-payments",
      {},
      input,
    );
    return res.data;
  }

  /** Needs `finance.supplier_payment.create`. */
  async createSupplierPayment(input: SupplierPaymentInput) {
    const res = await this.callAPI<SupplierPayment>(
      "POST",
      "/finance/supplier-payments",
      {},
      input,
    );
    return res.data;
  }

  /** Needs `finance.cashbank_transaction.create`. */
  async createCashBankTransaction(input: CashBankTransactionInput) {
    const res = await this.callAPI<CashBankTransaction>(
      "POST",
      "/finance/cash-bank-transactions",
      {},
      input,
    );
    return res.data;
  }

  /** Needs `finance.sales_order.create`. */
  async createSalesOrder(input: SalesOrderInput) {
    const res = await this.callAPI<SalesOrder>(
      "POST",
      "/finance/sales-orders",
      {},
      input,
    );
    return res.data;
  }

  /** Needs `finance.purchase_order.create`. */
  async createPurchaseOrder(input: PurchaseOrderInput) {
    const res = await this.callAPI<PurchaseOrder>(
      "POST",
      "/finance/purchase-orders",
      {},
      input,
    );
    return res.data;
  }

  /** Needs `finance.journal.create`. Total debit must equal total credit. */
  async createJournal(input: JournalInput) {
    const res = await this.callAPI<Journal>(
      "POST",
      "/finance/journals",
      {},
      input,
    );
    return res.data;
  }
}

export default JubelioApi;

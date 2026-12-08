export type TokenSet = {
  access_token: string;
  token_type: 'Bearer';
  expires_in: number;
  refresh_token?: string;
  merchant_id: string;
  scopes: string[];
};

export type SessionTokenClaims = {
  iss: string;
  aud: string | string[];
  sub?: string;
  merchant_id: string;
  jti: string;
  iat: number;
  exp: number;
};

export type PageMeta = {
  page: number;
  page_size: number;
};

export type Page<T> = {
  data: T[];
  meta: PageMeta;
};

export type SubscriptionStatus = 'trial' | 'active' | 'over_due' | 'cancelled' | 'expired';

export type MerchantProfile = {
  merchant_id: string;
  company_name: string;
  subscription: {
    status: SubscriptionStatus;
    plan: {
      plan_id: number;
      name: string;
    };
    billing_cycle: 'monthly' | 'yearly' | null;
    trial_ends_at: string | null;
    current_period_ends_at: string | null;
    grace_period_ends_at: string | null;
  } | null;
};

export type ProductSkuSummary = {
  item_id: number;
  item_code: string;
  item_name: string;
  barcode: string | null;
  sell_price: number | null;
  is_bundle: boolean;
};

export type ProductSummary = {
  item_group_id: number;
  item_group_name: string;
  category_id: number | null;
  sell_price: number | null;
  thumbnail: string | null;
  is_consignment: boolean;
  last_modified: string | null;
  product_skus: ProductSkuSummary[];
};

export type Product = {
  item_group_id: number;
  item_group_name: string;
  description: string | null;
  category_id: number | null;
  brand_id: number | null;
  brand_name: string | null;
  sell_price: number | null;
  is_active: boolean;
  has_variation: boolean;
  has_bundle: boolean;
  package_weight: number | null;
  product_skus: Rows;
  last_modified: string | null;
};

export type CategorySummary = {
  category_id: number;
  category_name: string;
  full_category_name: string;
  has_children: boolean;
};

// Response types for the remaining GET endpoints in openapi.yaml. They list the
// main fields of each schema; nested arrays are left loosely typed.

type Rows = Record<string, unknown>[];

export type Category = {
  category_id: number;
  category_name: string;
  parent_id: number;
  has_children: boolean;
};

export type ChannelCategoryRef = {
  channel_id: number;
  channel_category_id: string;
  channel_category_name: string | null;
  channel_full_category_name: string | null;
};

export type CategoryMappingItem = {
  category_id: number;
  category_name: string;
  full_category_name: string;
  mappings: ChannelCategoryRef[];
};

export type AttributeMapping = {
  attribute_id: number;
  attribute_name: string;
  channel_attribute_name: string | null;
};

export type AttributeOption = {
  attribute_name: string;
  display_name: string;
};

export type VariationMapping = {
  variation_id: number;
  variation_name: string;
  channel_variation_name: string | null;
};

export type VariationOption = {
  variation_id: string;
  variation_name: string;
};

export type ChannelCategory = {
  channel_category_id: string;
  category_name: string;
  parent_id: string;
};

export type ChannelCategoryDetail = {
  category: ChannelCategory | null;
  ancestors: ChannelCategory[];
  children: { channel_category_id: string; category_name: string; has_children: boolean }[];
};

type PriceSkuBase = {
  item_id: number;
  item_code: string;
  item_name: string;
  item_group_id: number;
};

export type OnlinePrice = PriceSkuBase & {
  sell_price: number | null;
  last_modified: string | null;
  store_prices: Rows;
};

export type OfflinePrice = PriceSkuBase & {
  sell_price: number | null;
  price_by_location: Rows;
};

export type PromotionPrice = {
  promotion_id: number;
  promotion_name: string;
  promotion_type: 'channel' | 'pos_discount' | 'pos_min_qty' | 'pos_buy_x_get_y' | 'pos_free_item_min_trans';
  item_id: number;
  item_code: string;
  item_name: string;
  sell_price: number | null;
  promotion_price: number | null;
  channels: Rows;
};

export type PriceSyncFailure = {
  log_id: number;
  failed_at: string;
  item_group_id: number;
  item_group_name: string;
  item_id: number;
  item_code: string | null;
  channel_id: number;
  store_name: string | null;
  price: number | null;
  error_message: string | null;
};

export type PriceAdjustment = {
  adjustment_id: number;
  adjustment_no: string;
  type: 'online' | 'offline';
  note: string | null;
  created_by: string | null;
  created_at: string | null;
  item_count: number | null;
  synced_count: number | null;
};

export type PriceAdjustmentItem = {
  item_id: number;
  item_code: string;
  item_name: string;
  error_count: number;
  prices: Rows;
};

export type Location = {
  location_id: number;
  location_name: string;
  location_code: string | null;
  address: string;
  city: string;
  province: string;
  is_active: boolean;
  is_warehouse: boolean;
};

export type LocationDetail = Location & {
  phone: string;
  email: string;
  contact_name: string | null;
  bins: Rows;
  layout: Rows;
};

export type PaymentStatus = 'paid' | 'unpaid' | 'overdue';

export type InvoiceSummary = {
  invoice_id: number;
  invoice_no: string;
  contact_id: number;
  customer_name: string;
  transaction_date: string;
  due_date: string;
  grand_total: number;
  due: number;
  status: PaymentStatus;
};

export type Invoice = InvoiceSummary & {
  location_id: number | null;
  channel_id: number | null;
  store_id: number | null;
  is_tax_included: boolean;
  sub_total: number;
  total_tax: number;
  paid_amount: number;
  lines: Rows;
};

export type InvoiceCogs = {
  invoice_id: number;
  invoice_no: string;
  total_cogs: number;
  lines: Rows;
};

export type SalesReturnSummary = {
  sales_return_id: number;
  return_no: string;
  contact_id: number;
  customer_name: string;
  invoice_no: string | null;
  transaction_date: string;
  grand_total: number;
  due: number;
  status: PaymentStatus;
};

export type SalesReturn = SalesReturnSummary & {
  invoice_id: number | null;
  location_id: number | null;
  is_tax_included: boolean;
  is_settled: boolean;
  lines: Rows;
};

export type BillSummary = {
  bill_id: number;
  bill_no: string;
  contact_id: number;
  supplier_name: string;
  purchaseorder_no: string | null;
  transaction_date: string;
  due_date: string;
  grand_total: number;
  due: number;
  status: PaymentStatus;
};

export type Bill = BillSummary & {
  purchaseorder_id: number | null;
  payment_term: number | null;
  location_id: number | null;
  is_tax_included: boolean;
  paid_amount: number;
  lines: Rows;
};

export type PurchaseReturnSummary = {
  purchase_return_id: number;
  return_no: string;
  contact_id: number;
  supplier_name: string;
  bill_no: string | null;
  transaction_date: string;
  grand_total: number;
  due: number;
  status: PaymentStatus;
};

export type PurchaseReturn = PurchaseReturnSummary & {
  bill_id: number | null;
  location_id: number | null;
  is_tax_included: boolean;
  lines: Rows;
};

export type CustomerPaymentSummary = {
  payment_id: number;
  payment_no: string;
  transaction_date: string;
  contact_id: number;
  customer_name: string;
  account_name: string;
  amount: number;
  settlement_no: string | null;
};

export type CustomerPayment = CustomerPaymentSummary & {
  account_id: number;
  is_cheque: boolean;
  lines: Rows;
};

export type SupplierPaymentSummary = {
  payment_id: number;
  payment_no: string;
  transaction_date: string;
  contact_id: number;
  supplier_name: string;
  account_name: string;
  amount: number;
};

export type SupplierPayment = SupplierPaymentSummary & {
  account_id: number;
  is_cheque: boolean;
  lines: Rows;
};

export type CashBankTransactionSummary = {
  transaction_id: number;
  transaction_no: string;
  type: 'receive' | 'payment';
  transaction_date: string;
  contact_name: string;
  account_name: string;
  amount: number;
};

export type CashBankTransaction = CashBankTransactionSummary & {
  contact_id: number;
  account_id: number;
  note: string | null;
  lines: Rows;
};

export type ContactSummary = {
  contact_id: number;
  contact_name: string;
  type: string;
  primary_contact: string | null;
  email: string | null;
  phone: string | null;
  payment_term: number | null;
};

export type ContactDetail = ContactSummary & {
  is_company: boolean;
  is_pkp: boolean;
  billing_address: Record<string, unknown>;
  shipping_address: Record<string, unknown>;
  created_at: string;
};

export type SalesOrderSummary = {
  salesorder_id: number;
  salesorder_no: string;
  transaction_date: string;
  customer_name: string;
  channel_name: string;
  store_name: string | null;
  grand_total: number;
  is_paid: boolean;
  is_canceled: boolean;
  wms_status: string | null;
};

export type SalesOrder = SalesOrderSummary & {
  contact_id: number;
  location_id: number;
  invoice_id: number | null;
  shipping: Record<string, unknown>;
  lines: Rows;
};

export type SalesOrderEscrow = {
  salesorder_id: number;
  salesorder_no: string;
  source: number;
  source_name: string;
  escrow_amount: number;
  escrow_list: unknown;
};

export type PurchaseOrderSummary = {
  purchaseorder_id: number;
  purchaseorder_no: string;
  transaction_date: string;
  contact_id: number;
  supplier_name: string;
  grand_total: number;
  status: 'active' | 'closed';
  bill_numbers: string[];
};

export type PurchaseOrder = PurchaseOrderSummary & {
  location_id: number;
  payment_term: number | null;
  is_tax_included: boolean;
  lines: Rows;
};

export type AssetSummary = {
  asset_id: number;
  asset_code: string;
  asset_name: string;
  category_name: string;
  status: 'active' | 'inactive';
};

export type Asset = AssetSummary & {
  buy_date: string;
  use_date: string;
  acquisition_cost: number;
  is_depreciated: boolean;
  accumulated_depreciation: number;
  book_value: number;
};

export type AssetDepreciation = {
  transaction_date: string;
  journal_id: number | null;
  journal_no: string | null;
  amount: number | null;
};

export type AccountSummary = {
  account_id: number;
  account_code: string;
  account_name: string;
  category_name: string;
  is_system_account: boolean;
};

export type Account = AccountSummary & {
  category_id: number;
  type: 'cash' | 'bank' | null;
  is_active: boolean;
};

export type AccountCategory = {
  category_id: number;
  category_name: string;
  normal_balance: 'debit' | 'credit';
};

export type Tax = {
  tax_id: number;
  tax_name: string;
  rate: number;
};

export type JournalSummary = {
  journal_id: number;
  journal_no: string;
  journal_type: 'manual' | 'auto';
  transaction_type: string;
  transaction_date: string;
  source_doc_no: string | null;
  total_debit: number;
  total_credit: number;
};

export type Journal = {
  journal_id: number;
  journal_no: string;
  journal_type: 'manual' | 'auto';
  transaction_date: string;
  notes: string | null;
  lines: Rows;
};

export type RegionProvince = { province_id: string; name: string };
export type RegionCity = { city_id: string; province_id: string; name: string };
export type RegionDistrict = { district_id: string; city_id: string; name: string };
export type RegionSubdistrict = { subdistrict_id: string; district_id: string; name: string };

export type JournalInput = {
  /** ISO date-time. */
  transaction_date: string;
  notes?: string | null;
  /** At least two lines. Each line has an amount in exactly one of `debit` and `credit`. */
  lines: { account_id: number; description?: string | null; debit?: number; credit?: number }[];
};

// ── POST responses ──

/** Result of write endpoints that don't return a resource. */
export type ActionResult = { status: 'ok' };

export type CategoryMapping = {
  category_id: number;
  channel_id: number;
  channel_category_id: string;
  channel_category_name: string;
  channel_full_category_name: string;
};

export type UploadedImage = {
  name: string;
  url: string;
  thumbnail: string | null;
};

// ── POST inputs ──
// Only the fields the sample forms send are listed; see openapi.yaml for the rest.

export type CategoryInput = {
  category_name: string;
  /** 0 for a root category. */
  parent_id: number;
};

export type CategoryMappingInput = {
  category_id: number;
  channel_id: number;
  channel_category_id: string;
};

export type ImageInput = { url: string; thumbnail?: string | null; sequence_number?: number };

export type ProductInput = {
  item_group_name: string;
  description: string;
  category_id: number;
  sell_price: number;
  is_active?: boolean;
  /** Grams. */
  package_weight: number;
  package_length?: number | null;
  package_width?: number | null;
  package_height?: number | null;
  images: ImageInput[];
  product_skus: { item_code: string; item_name: string; sell_price?: number; barcode?: string | null }[];
};

export type OnlinePriceAdjustmentInput = {
  note?: string;
  items: { item_id: number; sell_price?: number; store_prices?: { store_id: number; price: number }[] }[];
};

export type OfflinePriceAdjustmentInput = {
  note?: string;
  items: { item_id: number; location_prices: { location_id: number; price: number }[] }[];
};

export type SlashPriceInput = {
  store_id: number;
  promotion_name: string;
  start_date: string;
  end_date: string;
  items: { item_id: number; promotion_price: number; purchase_limit?: number; stock_alloc?: number }[];
};

type DocumentLineInput = {
  item_id: number;
  qty: number;
  price: number;
  disc?: number;
  tax_id?: number;
  description?: string | null;
};

export type InvoiceFromSalesOrderInput = { salesorder_id: number };

export type InvoiceInput = {
  contact_id: number;
  location_id: number;
  transaction_date?: string;
  due_date: string;
  is_tax_included?: boolean;
  note?: string | null;
  lines: DocumentLineInput[];
};

/** Sample form only covers returns without an invoice (`item_id` + `price` lines). */
export type SalesReturnInput = {
  contact_id: number;
  location_id: number;
  transaction_date?: string;
  note?: string | null;
  lines: { item_id: number; qty: number; price: number; tax_id?: number }[];
};

export type BillInput = {
  contact_id: number;
  location_id: number;
  transaction_date?: string;
  payment_term?: number;
  is_tax_included?: boolean;
  note?: string | null;
  ref_no?: string | null;
  lines: DocumentLineInput[];
};

/** Sample form only covers returns without a bill (`item_id` + `price` lines). */
export type PurchaseReturnInput = {
  contact_id: number;
  location_id: number;
  transaction_date?: string;
  note?: string | null;
  lines: { item_id: number; qty: number; price: number; tax_id?: number }[];
};

export type CustomerPaymentInput = {
  contact_id: number;
  account_id: number;
  transaction_date?: string;
  note?: string | null;
  lines: { invoice_id: number; amount?: number }[];
};

export type SupplierPaymentInput = {
  contact_id: number;
  account_id: number;
  transaction_date?: string;
  note?: string | null;
  lines: { bill_id: number; amount?: number }[];
};

export type CashBankTransactionInput = {
  type: 'receive' | 'payment';
  contact_id: number;
  account_id: number;
  transaction_date?: string;
  note?: string | null;
  lines: { account_id: number; amount: number; description?: string | null }[];
};

export type SalesOrderInput = {
  contact_id: number;
  location_id: number;
  transaction_date?: string;
  is_tax_included?: boolean;
  is_paid?: boolean;
  note?: string | null;
  lines: DocumentLineInput[];
};

export type PurchaseOrderInput = {
  contact_id: number;
  location_id: number;
  transaction_date?: string;
  payment_term?: number;
  is_tax_included?: boolean;
  note?: string | null;
  lines: DocumentLineInput[];
};

// ── New GET responses (Dec 2026 spec) ──
// Main fields only; nested arrays stay loosely typed.

export type Store = {
  store_id: number;
  store_name: string;
  channel_id: number;
  channel_name: string;
  is_active: boolean;
};

export type Item = {
  item_id: number;
  item_group_id: number;
  item_group_name: string;
  item_code: string;
  barcode: string | null;
  sell_price: number | null;
  is_bundle: boolean;
  is_consignment: boolean;
  channels: Rows;
};

export type OnlinePromotionSummary = {
  promotion_id: number;
  type: string;
  promotion_name: string;
  status: string;
  start_date: string;
  end_date: string;
  channel_id: number;
  store_id: number;
  store_name: string;
};

export type PromotionItemCandidate = {
  item_id: number;
  item_code: string;
  item_name: string;
  item_group_id: number;
  sell_price: number | null;
};

export type OnlineSlashPricePromotion = OnlinePromotionSummary & { items: Rows };

// ── WMS ──

export type WmsLocationDefaultBin = {
  bin_id: number;
  location_id: number;
  bin_final_code: string;
  acknowledge_stock: boolean;
};

export type WmsLocationItemOnStock = {
  item_id: number;
  item_code: string;
  item_name: string;
  end_qty: number;
  order_qty: number;
};

/** Order row of the picking, packing and shipping queues. */
export type WmsQueueOrder = {
  salesorder_id: number;
  salesorder_no: string;
  transaction_date: string;
  customer_name: string;
  location_id: number | null;
  shipper: string | null;
  tracking_no: string | null;
  picklist_id?: number | null;
  packlist_id?: number | null;
};

export type WmsPicklistSummary = {
  picklist_id: number;
  picklist_no: string;
  status: string;
  location_name: string;
  picker_name: string | null;
  total_salesorder: number;
};

export type WmsPicklist = {
  picklist_id: number;
  picklist_no: string;
  picker_id: string | null;
  is_completed: boolean;
  items: ({ picklist_detail_id: number; salesorder_id: number; item_id: number; bin_id: number | null } & Record<
    string,
    unknown
  >)[];
};

export type WmsPicklistCreateResult = { picklists: Rows; unpicked_orders: Rows };

export type WmsOrderDetail = SalesOrder & { status_logs: Rows };

export type WmsPacklist = {
  packlist_id: number;
  packlist_no: string;
  salesorder_id: number;
  wms_status: string;
  is_completed: boolean;
  items: Rows;
};

export type WmsShipmentSummary = {
  shipment_header_id: number;
  shipment_no: string;
  shipment_type: string;
  courier_name: string;
  shipment_date: string;
  is_completed: boolean;
  total_salesorder: number;
};

export type WmsShipment = WmsShipmentSummary & { location_id: number; items: Rows };

export type WmsFile = { file_name: string; content_type: string; content_base64: string };

export type WmsShipmentPrint = WmsFile & { shipment_header_id: number; shipment_no: string };

export type WmsShippingLabelResult = { files: Rows; failed: Rows; salesorder_ids_not_printable: number[] };

export type WmsInboundPurchaseOrderSummary = {
  purchaseorder_id: number;
  purchaseorder_no: string;
  transaction_date: string;
  supplier_name: string;
  location_id: number;
  location_name: string;
  bills: Rows;
};

export type WmsInboundTransferSummary = {
  item_transfer_id: number;
  item_transfer_no: string;
  transaction_date: string;
  source_location_id: number;
  destination_location_id: number;
};

export type WmsInboundTransfer = WmsInboundTransferSummary & {
  items: ({ item_transfer_detail_id: number; item_id: number; qty_in_base: number } & Record<string, unknown>)[];
};

export type WmsIncomingTransfer = WmsInboundTransferSummary & { items: Rows };

export type WmsOnlineReturnLine = {
  salesorder_id: number;
  salesorder_no: string;
  item_id: number;
  item_code: string;
  qty_in_base: number;
  status: string;
};

export type WmsItemReceiveType = 'all' | 'bill' | 'transfer' | 'sales_return';

export type WmsInboundItemReceiveSummary = {
  trx_type: string;
  trx_id: number;
  trx_no: string;
  location_id: number;
  location_name: string;
  putaway_id: number | null;
};

export type WmsReceivedTransfer = WmsInboundTransferSummary & { items: Rows };

export type WmsInboundBarcodes = WmsFile & { bill_id: number; bill_no: string };

export type WmsSalesReturnSource = {
  salesorder_id: number;
  salesorder_no: string;
  invoice_id: number;
  invoice_no: string;
  contact_id: number;
  location_id: number;
  items: Rows;
};

export type WmsPutawaySummary = {
  putaway_id: number;
  putaway_no: string;
  location_id: number;
  location_name: string;
  percentage: number;
};

export type WmsPutaway = {
  putaway_id: number;
  putaway_no: string;
  location_id: number;
  status: string;
  to_place: { item_id: number; item_code: string; item_name: string; available_qty: number }[];
  placed: Rows;
};

export type WmsPurchaseReturnSummary = PurchaseReturnSummary & { total_qty: number };

export type WmsPurchaseReturnSupplierBill = {
  doc_id: number;
  doc_number: string;
  contact_id: number;
  location_id: number;
  due: number;
};

export type WmsPurchaseReturnBillItem = {
  bill_detail_id: number;
  item_id: number;
  item_code: string;
  available_qty: number;
};

export type WmsTransferOutSummary = {
  item_transfer_id: number;
  item_transfer_no: string;
  transaction_date: string;
  source_location_id: number;
  destination_location_id: number;
  is_printed: boolean;
};

export type WmsTransferOut = WmsTransferOutSummary & { items: Rows };

export type WmsTransferOutDeliveryNote = WmsFile & { item_transfer_id: number; item_transfer_no: string };

// ── WMS POST inputs ──

export type PicklistCreateInput = {
  salesorder_ids: number[];
  picker_id?: string;
  merge_location?: boolean;
  is_completed?: boolean;
};

export type PicklistScanInput = { picklist_detail_id: number; serial_no?: string; batch_no?: string; bin_id?: number };

export type PacklistCreateInput = { salesorder_id: number; packer_id?: string };

export type ShipmentCreateInput = { salesorder_ids: number[]; shipment_date?: string; employee_id?: string };

export type ShipmentOrdersAddInput = { salesorder_ids: number[]; employee_id?: string };

export type ReceivePurchaseOrderInput = {
  transaction_date?: string;
  note?: string | null;
  ref_no?: string | null;
  auto_placement?: boolean;
  items: { purchaseorder_detail_id: number; qty: number }[];
};

export type ReceiveTransferInput = {
  received_date?: string;
  note?: string | null;
  auto_placement?: boolean;
  items: { received_item_transfer_detail_id: number; qty_in_base: number }[];
};

/** Same body as POST /finance/sales-returns, but the lines are called `items`. */
export type WmsSalesReturnInput = {
  contact_id: number;
  location_id: number;
  transaction_date?: string;
  note?: string | null;
  auto_placement?: boolean;
  items: { item_id: number; qty: number; price: number; tax_id?: number }[];
};

export type PutawayCreateInput = {
  location_id: number;
  bill_ids?: number[];
  transfer_ids?: number[];
  return_ids?: number[];
  doing_by?: string;
  auto?: boolean;
};

export type PutawayPlaceInput = { item_id: number; qty_in_base: number; bin_id: number };

export type TransferOutCreateInput = {
  source_location_id: number;
  destination_location_id: number;
  transaction_date?: string;
  note?: string | null;
  items: { item_id: number; qty_in_base: number; bin_id?: number }[];
};

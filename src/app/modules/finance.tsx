import { GetTable } from '@/app/get-table';
import { Group, ModuleLayout } from '@/app/modules/shared';
import { FinancePostForms } from '@/app/post-forms';

/** Lists the module's endpoints; each GET runs only when its table is opened. */
export function FinanceModule() {
  return (
    <ModuleLayout
      get={
        <>
          <Group title="Invoices">
            <GetTable
              title="GET /finance/invoices"
              endpoint="invoices"
              paged
            />
            <GetTable
              title="GET /finance/invoices/{id}"
              endpoint="invoice"
              params={[{ label: 'Invoice', source: 'invoices' }]}
            />
            <GetTable
              title="GET /finance/invoices/{id}/cogs"
              endpoint="invoiceCogs"
              params={[{ label: 'Invoice', source: 'invoices' }]}
            />
          </Group>
          <Group title="Sales Returns">
            <GetTable
              title="GET /finance/sales-returns"
              endpoint="salesReturns"
              paged
            />
            <GetTable
              title="GET /finance/sales-returns/{id}"
              endpoint="salesReturn"
              params={[{ label: 'Retur penjualan', source: 'salesReturns' }]}
            />
          </Group>
          <Group title="Bills">
            <GetTable
              title="GET /finance/bills"
              endpoint="bills"
              paged
            />
            <GetTable
              title="GET /finance/bills/{id}"
              endpoint="bill"
              params={[{ label: 'Bill', source: 'bills' }]}
            />
          </Group>
          <Group title="Purchase Returns">
            <GetTable
              title="GET /finance/purchase-returns"
              endpoint="purchaseReturns"
              paged
            />
            <GetTable
              title="GET /finance/purchase-returns/{id}"
              endpoint="purchaseReturn"
              params={[{ label: 'Retur pembelian', source: 'purchaseReturns' }]}
            />
          </Group>
          <Group title="Payments">
            <GetTable
              title="GET /finance/customer-payments"
              endpoint="customerPayments"
              paged
            />
            <GetTable
              title="GET /finance/customer-payments/{id}"
              endpoint="customerPayment"
              params={[{ label: 'Pembayaran', source: 'customerPayments' }]}
            />
            <GetTable
              title="GET /finance/supplier-payments"
              endpoint="supplierPayments"
              paged
            />
            <GetTable
              title="GET /finance/supplier-payments/{id}"
              endpoint="supplierPayment"
              params={[{ label: 'Pembayaran', source: 'supplierPayments' }]}
            />
          </Group>
          <Group title="Cash & Bank">
            <GetTable
              title="GET /finance/cash-bank-transactions"
              endpoint="cashBankTransactions"
              paged
            />
            <GetTable
              title="GET /finance/cash-bank-transactions/{id}"
              endpoint="cashBankTransaction"
              params={[{ label: 'Transaksi', source: 'cashBankTransactions' }]}
            />
          </Group>
          <Group title="Contacts">
            <GetTable
              title="GET /finance/supplier-contacts"
              endpoint="supplierContacts"
              paged
            />
            <GetTable
              title="GET /finance/supplier-contacts/{id}"
              endpoint="supplierContact"
              params={[{ label: 'Supplier', source: 'supplierContacts' }]}
            />
            <GetTable
              title="GET /finance/customer-contacts"
              endpoint="customerContacts"
              paged
            />
            <GetTable
              title="GET /finance/customer-contacts/{id}"
              endpoint="customerContact"
              params={[{ label: 'Customer', source: 'customerContacts' }]}
            />
          </Group>
          <Group title="Orders">
            <GetTable
              title="GET /finance/sales-orders"
              endpoint="salesOrders"
              paged
            />
            <GetTable
              title="GET /finance/sales-orders/{id}"
              endpoint="salesOrder"
              params={[{ label: 'Sales order', source: 'salesOrders' }]}
            />
            <GetTable
              title="GET /finance/sales-orders/{id}/escrow"
              endpoint="salesOrderEscrow"
              params={[{ label: 'Sales order', source: 'salesOrders' }]}
            />
            <GetTable
              title="GET /finance/purchase-orders"
              endpoint="purchaseOrders"
              paged
            />
            <GetTable
              title="GET /finance/purchase-orders/{id}"
              endpoint="purchaseOrder"
              params={[{ label: 'Purchase order', source: 'purchaseOrders' }]}
            />
          </Group>
          <Group title="Assets">
            <GetTable
              title="GET /finance/assets"
              endpoint="assets"
              paged
            />
            <GetTable
              title="GET /finance/assets/{id}"
              endpoint="asset"
              params={[{ label: 'Aset', source: 'assets' }]}
            />
            <GetTable
              title="GET /finance/assets/{id}/depreciations"
              endpoint="assetDepreciations"
              params={[{ label: 'Aset', source: 'assets' }]}
              paged
            />
          </Group>
          <Group title="Accounting">
            <GetTable
              title="GET /finance/accounts"
              endpoint="accounts"
              paged
            />
            <GetTable
              title="GET /finance/accounts/{id}"
              endpoint="account"
              params={[{ label: 'Akun', source: 'accounts' }]}
            />
            <GetTable
              title="GET /finance/accounts/categories"
              endpoint="accountCategories"
              paged
            />
            <GetTable
              title="GET /finance/taxes"
              endpoint="taxes"
              paged
            />
            <GetTable
              title="GET /finance/journals"
              endpoint="journals"
              paged
            />
            <GetTable
              title="GET /finance/journals/{id}"
              endpoint="journal"
              params={[{ label: 'Jurnal', source: 'journals' }]}
            />
          </Group>
        </>
      }
      post={<FinancePostForms />}
    />
  );
}

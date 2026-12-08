import { GetTable } from '@/app/get-table';
import { Group, ModuleLayout } from '@/app/modules/shared';
import { WmsPostForms } from '@/app/post-forms';

/** Lists the module's endpoints; each GET runs only when its table is opened. */
export function WmsModule() {
  return (
    <ModuleLayout
      get={
        <>
          <Group title="Locations">
            <GetTable
              title="GET /wms/locations/{id}"
              endpoint="location"
            />
            <GetTable
              title="GET /wms/locations/{id}/default-bin"
              endpoint="locationDefaultBin"
            />
            <GetTable
              title="GET /wms/locations/{id}/items-on-stock"
              endpoint="locationItemsOnStock"
              paged
            />
          </Group>
          <Group title="Picking">
            <GetTable
              title="GET /wms/picklists/ready-to-pick"
              endpoint="readyToPick"
              paged
            />
            <GetTable
              title="GET /wms/picklists/orders/{id}"
              endpoint="pickOrder"
              params={[{ label: 'Order siap pick', source: 'readyToPick' }]}
            />
            <GetTable
              title="GET /wms/picklists"
              endpoint="picklists"
              paged
            />
            <GetTable
              title="GET /wms/picklists/{id}"
              endpoint="picklist"
              params={[{ label: 'Picklist', source: 'picklists' }]}
            />
            <GetTable
              title="GET /wms/picklists/finished"
              endpoint="finishedPicks"
              paged
            />
          </Group>
          <Group title="Packing">
            <GetTable
              title="GET /wms/packlists/ready-to-pack"
              endpoint="readyToPack"
              paged
            />
            <GetTable
              title="GET /wms/packlists/orders/{id}"
              endpoint="packOrder"
              params={[{ label: 'Order siap pack', source: 'readyToPack' }]}
            />
            <GetTable
              title="GET /wms/packlists"
              endpoint="packlists"
              paged
            />
            <GetTable
              title="GET /wms/packlists/{id}"
              endpoint="packlist"
              params={[{ label: 'Packlist', source: 'packlists' }]}
            />
            <GetTable
              title="GET /wms/packlists/finished"
              endpoint="finishedPacks"
              paged
            />
          </Group>
          <Group title="Shipments">
            <GetTable
              title="GET /wms/shipments/ready-to-ship"
              endpoint="readyToShip"
              paged
            />
            <GetTable
              title="GET /wms/shipments/orders/{id}"
              endpoint="shipOrder"
              params={[{ label: 'Order siap kirim', source: 'readyToShip' }]}
            />
            <GetTable
              title="GET /wms/shipments"
              endpoint="shipments"
              paged
            />
            <GetTable
              title="GET /wms/shipments/{id}"
              endpoint="shipment"
              params={[{ label: 'Shipment', source: 'shipments' }]}
            />
            <GetTable
              title="GET /wms/shipments/{id}/print"
              endpoint="shipmentPrint"
              params={[{ label: 'Shipment', source: 'shipments' }]}
            />
          </Group>
          <Group title="Inbound">
            <GetTable
              title="GET /wms/inbound/purchase-orders"
              endpoint="inboundPurchaseOrders"
              paged
            />
            <GetTable
              title="GET /wms/inbound/purchase-orders/{id}"
              endpoint="inboundPurchaseOrder"
              params={[{ label: 'Purchase order', source: 'inboundPurchaseOrders' }]}
            />
            <GetTable
              title="GET /wms/inbound/transfers"
              endpoint="inboundTransfers"
              paged
            />
            <GetTable
              title="GET /wms/inbound/transfers/{id}"
              endpoint="inboundTransfer"
              params={[{ label: 'Transfer', source: 'inboundTransfers' }]}
            />
            <GetTable
              title="GET /wms/inbound/online-channel-return?status=unprocessed"
              endpoint="onlineReturns"
              paged
            />
            <GetTable
              title="GET /wms/inbound/item-receives"
              endpoint="itemReceives"
              paged
            />
            <GetTable
              title="GET /wms/inbound/item-receives/bills/{id}"
              endpoint="receivedBill"
              params={[{ label: 'Bill diterima', source: 'receivedBills' }]}
            />
            <GetTable
              title="GET /wms/inbound/item-receives/bills/{id}/barcodes"
              endpoint="receivedBillBarcodes"
              params={[{ label: 'Bill diterima', source: 'receivedBills' }]}
            />
            <GetTable
              title="GET /wms/inbound/item-receives/transfers/{id}"
              endpoint="receivedTransfer"
              params={[{ label: 'Transfer diterima', source: 'receivedTransfers' }]}
            />
            <GetTable
              title="GET /wms/inbound/item-receives/sales-returns/source?salesorder_no={salesorder_no}"
              endpoint="salesReturnSource"
              params={[{ label: 'Sales order', source: 'salesOrderNos' }]}
            />
            <GetTable
              title="GET /wms/inbound/item-receives/sales-returns/{id}"
              endpoint="receivedSalesReturn"
              params={[{ label: 'Retur diterima', source: 'receivedSalesReturns' }]}
            />
          </Group>
          <Group title="Putaway">
            <GetTable
              title="GET /wms/inbound/item-putaway"
              endpoint="putaways"
              paged
            />
            <GetTable
              title="GET /wms/inbound/item-putaway/{id}"
              endpoint="putaway"
              params={[{ label: 'Putaway', source: 'putaways' }]}
            />
          </Group>
          <Group title="Outbound">
            <GetTable
              title="GET /wms/outbound/purchase-returns"
              endpoint="wmsPurchaseReturns"
              paged
            />
            <GetTable
              title="GET /wms/outbound/purchase-returns/{id}"
              endpoint="wmsPurchaseReturn"
              params={[{ label: 'Retur pembelian', source: 'wmsPurchaseReturns' }]}
            />
            <GetTable
              title="GET /wms/outbound/purchase-returns/suppliers"
              endpoint="returnSuppliers"
              paged
            />
            <GetTable
              title="GET /wms/outbound/purchase-returns/suppliers/{id}/bills"
              endpoint="returnSupplierBills"
              params={[{ label: 'Supplier', source: 'returnSuppliers' }]}
              paged
            />
            <GetTable
              title="GET /wms/outbound/purchase-returns/bills/{id}/items"
              endpoint="returnBillItems"
              params={[
                { label: 'Supplier', source: 'returnSuppliers' },
                { label: 'Bill', source: 'returnSupplierBills' },
              ]}
            />
            <GetTable
              title="GET /wms/outbound/transfers-out/open"
              endpoint="transfersOutOpen"
              paged
            />
            <GetTable
              title="GET /wms/outbound/transfers-out/in-transit"
              endpoint="transfersOutInTransit"
              paged
            />
            <GetTable
              title="GET /wms/outbound/transfers-out/finished"
              endpoint="transfersOutFinished"
              paged
            />
            <GetTable
              title="GET /wms/outbound/transfers-out/{id}"
              endpoint="transferOut"
              params={[{ label: 'Transfer keluar', source: 'transfersOut' }]}
            />
          </Group>
        </>
      }
      post={<WmsPostForms />}
    />
  );
}

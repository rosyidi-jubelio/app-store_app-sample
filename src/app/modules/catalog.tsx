import { GetTable } from '@/app/get-table';
import { Group, ModuleLayout } from '@/app/modules/shared';
import { CatalogPostForms } from '@/app/post-forms';

/** Lists the module's endpoints; each GET runs only when its table is opened. */
export function CatalogModule() {
  return (
    <ModuleLayout
      get={
        <>
          <Group title="Categories">
            <GetTable
              title="GET /catalog/categories"
              endpoint="categories"
              paged
            />
            <GetTable
              title="GET /catalog/categories/{category_id}"
              endpoint="category"
              params={[{ label: 'Kategori', source: 'categories' }]}
            />
            <GetTable
              title="GET /catalog/categories/{category_id}/children"
              endpoint="categoryChildren"
              params={[{ label: 'Kategori', source: 'categories' }]}
            />
            <GetTable
              title="GET /catalog/categories/{category_id}/ancestors"
              endpoint="categoryAncestors"
              params={[{ label: 'Kategori', source: 'categories' }]}
            />
            <GetTable
              title="GET /catalog/categories/0/children"
              endpoint="rootCategories"
            />
          </Group>
          <Group title="Category Mappings">
            <GetTable
              title="GET /catalog/categories/mappings"
              endpoint="categoryMappings"
              paged
            />
            <GetTable
              title="GET /catalog/categories/{category_id}/mappings/{channel_id}/attributes"
              endpoint="attributeMappings"
              params={[{ label: 'Mapping', source: 'mappings' }]}
              paged
            />
            <GetTable
              title="GET /catalog/categories/{category_id}/mappings/{channel_id}/attribute-options"
              endpoint="attributeOptions"
              params={[{ label: 'Mapping', source: 'mappings' }]}
            />
            <GetTable
              title="GET /catalog/categories/{category_id}/mappings/{channel_id}/variations"
              endpoint="variationMappings"
              params={[{ label: 'Mapping', source: 'mappings' }]}
              paged
            />
            <GetTable
              title="GET /catalog/categories/{category_id}/mappings/{channel_id}/variation-options"
              endpoint="variationOptions"
              params={[{ label: 'Mapping', source: 'mappings' }]}
            />
          </Group>
          <Group title="Channel Categories">
            <GetTable
              title="GET /catalog/categories/channel-categories/64/0"
              endpoint="channelRoot"
            />
            <GetTable
              title="GET /catalog/categories/channel-categories/64/{channel_category_id}"
              endpoint="channelCategory"
              params={[{ label: 'Kategori Shopee', source: 'channelCategories' }]}
            />
          </Group>
          <Group title="Products">
            <GetTable
              title="GET /catalog/products"
              endpoint="products"
              paged
            />
            <GetTable
              title="GET /catalog/products/{item_group_id}"
              endpoint="product"
              params={[{ label: 'Produk', source: 'products' }]}
            />
            <GetTable
              title="GET /catalog/items"
              endpoint="items"
              paged
            />
          </Group>
          <Group title="Prices">
            <GetTable
              title="GET /catalog/prices/online"
              endpoint="onlinePrices"
              paged
            />
            <GetTable
              title="GET /catalog/prices/offline"
              endpoint="offlinePrices"
              paged
            />
            <GetTable
              title="GET /catalog/prices/on-promotion"
              endpoint="promotionPrices"
              paged
            />
            <GetTable
              title="GET /catalog/prices/sync-failures"
              endpoint="priceSyncFailures"
              paged
            />
            <GetTable
              title="GET /catalog/prices/adjustments"
              endpoint="priceAdjustments"
              paged
            />
            <GetTable
              title="GET /catalog/prices/adjustments/{adjustment_id}"
              endpoint="priceAdjustment"
              params={[{ label: 'Penyesuaian harga', source: 'priceAdjustments' }]}
            />
            <GetTable
              title="GET /catalog/prices/adjustments/{adjustment_id}/items"
              endpoint="priceAdjustmentItems"
              params={[{ label: 'Penyesuaian harga', source: 'priceAdjustments' }]}
              paged
            />
          </Group>
          <Group title="Promotions">
            <GetTable
              title="GET /catalog/promotions/online"
              endpoint="onlinePromotions"
              paged
            />
            <GetTable
              title="GET /catalog/promotions/online/items?store_id={store_id}"
              endpoint="promotionItems"
              params={[{ label: 'Store', source: 'stores' }]}
              paged
            />
          </Group>
        </>
      }
      post={<CatalogPostForms />}
    />
  );
}

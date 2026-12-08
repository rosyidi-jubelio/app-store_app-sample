import { GetTable } from '@/app/get-table';
import { Group, ModuleLayout } from '@/app/modules/shared';

/** Lists the module's endpoints; each GET runs only when its table is opened. */
export function ReferenceModule() {
  return (
    <ModuleLayout
      get={
        <>
          <Group title="Regions">
            <GetTable
              title="GET /regions/provinces"
              endpoint="provinces"
            />
            <GetTable
              title="GET /regions/cities?province_id={province_id}"
              endpoint="cities"
              params={[{ label: 'Provinsi', source: 'provinces' }]}
            />
            <GetTable
              title="GET /regions/districts?city_id={city_id}"
              endpoint="districts"
              params={[
                { label: 'Provinsi', source: 'provinces' },
                { label: 'Kota', source: 'cities' },
              ]}
            />
            <GetTable
              title="GET /regions/subdistricts?district_id={district_id}"
              endpoint="subdistricts"
              params={[
                { label: 'Provinsi', source: 'provinces' },
                { label: 'Kota', source: 'cities' },
                { label: 'Kecamatan', source: 'districts' },
              ]}
            />
          </Group>
        </>
      }
    />
  );
}

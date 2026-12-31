<template>
  <div class="viewed-demo">
    <p class="viewed-hint">{{ $t('examples.viewedTable.hint') }}</p>
    <Grid :grid-options="gridOptions">
      <template #toolbar-actions>
        <Button @click="api.clearViewedRows()">{{ $t('examples.viewedTable.clear') }}</Button>
      </template>
    </Grid>
  </div>
</template>

<script setup lang="ts">
import type { VxeTableGridOptions } from '@/adapters/table';

import { Button } from 'antdv-next';
import { computed } from 'vue';

import { useVxeGrid } from '@/adapters/table';
import { $t } from '@/locales';
import { useAuthStore } from '@/stores/auth';
import { getStorageKey } from '@/utils/cache';

interface Row {
  id: number;
  name: string;
}

const auth = useAuthStore();
const rows = Array.from({ length: 20 }, (_, i) => ({ id: i + 1, name: `Record ${i + 1}` }));
const [Grid, api] = useVxeGrid<Row>({
  viewedRowOptions: {
    actionCodes: ['detail'],
    persist: {
      type: 'localStorage',
      key: getStorageKey(`vxe-example:${auth.user?.id ?? 'anonymous'}`),
      maxSize: 100,
      ttl: 86400000,
    },
  },
});

const gridOptions = computed<VxeTableGridOptions<Row>>(() => ({
  height: 350,
  rowConfig: { keyField: 'id' },
  toolbarConfig: {
    export: true,
    import: true,
    print: true,
    refresh: true,
    refreshOptions: { queryMethod: refreshRows },
  },
  exportConfig: { types: ['csv', 'html', 'xml', 'txt'] },
  importConfig: { types: ['csv', 'html', 'xml', 'txt'] },
  printConfig: {},
  data: rows,
  columns: [
    { field: 'id', title: 'ID', width: 90 },
    { field: 'name', title: $t('examples.viewedTable.name'), minWidth: 110 },
    {
      title: $t('common.actions'),
      width: 140,
      cellRender: {
        name: 'CellOperation',
        options: [
          {
            code: 'detail',
            text: (row: Row) =>
              api.isRowViewed(row)
                ? `✓ ${$t('examples.viewedTable.read')}`
                : $t('examples.viewedTable.mark'),
            disabled: api.isRowViewed,
          },
        ],
      },
    },
  ],
}));

async function refreshRows(): Promise<void> {
  const grid = api.grid;
  if (grid) await grid.reloadData(grid.getTableData().fullData);
}
</script>

<style scoped>
.viewed-hint {
  margin-bottom: 8px;
  color: var(--color-text-secondary);
}
.viewed-demo :deep(.vxe-row--viewed) {
  opacity: 1;
}
.viewed-demo :deep(.vxe-row--viewed > .vxe-body--column) {
  background-color: rgba(var(--color-success-rgb), 0.14);
}
.viewed-demo :deep(.vxe-row--viewed > .vxe-body--column:first-child) {
  box-shadow: inset 4px 0 var(--color-success);
}
.viewed-demo :deep(.vxe-row--viewed button:disabled) {
  color: var(--color-text-primary);
  font-weight: 600;
}
</style>

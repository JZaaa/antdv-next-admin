import type {
  TableComponent,
  TableProps,
  TableRow,
  TableSearchFactory,
  VxeTableGridOptions,
} from './types';
import type { Component, VNodeChild } from 'vue';
import type { VxeGridInstance, VxeGridProps, VxeGridDefines } from 'vxe-table';

import { Empty, Spin, Tooltip } from 'antdv-next';
import {
  computed,
  defineComponent,
  h,
  nextTick,
  onBeforeUnmount,
  onMounted,
  shallowRef,
  unref,
  watch,
} from 'vue';
import { VxeGrid } from 'vxe-table';

import { VxeGridApi } from './core/api';
import { initVxeTable, tableLocale, tableMessages, VxeUI } from './core/init';
import { mergeConfig } from './core/merge';
import { wrapProxy } from './core/proxy';
import { createViewedRows } from './viewed-row/viewed';

const ACTION_SLOTS = ['reset-before', 'submit-before', 'expand-before', 'expand-after'];
// Declare every public prop so Vue tracks additions and removals, even on an initially empty Grid.
// Null options preserve undefined for omitted props and do not coerce optional booleans to false.
const TABLE_PROP_OPTIONS = {
  tableData: null,
  tableTitle: null,
  tableTitleHelp: null,
  class: null,
  gridClass: null,
  gridOptions: null,
  gridEvents: null,
  formOptions: null,
  loadingDelayMs: null,
  resizeDelayMs: null,
  showSearchForm: null,
  separator: null,
  viewedRowOptions: null,
} satisfies Record<keyof TableProps, null>;
type RenderSlots = Record<string, ((scope: Record<string, unknown>) => VNodeChild) | undefined>;
export function useVxeGrid<T = TableRow, F = unknown, A = unknown>(
  options: TableProps<T, F> = {},
  factory?: TableSearchFactory<F, A>,
): readonly [TableComponent<T, F>, VxeGridApi<T, F, A>] {
  initVxeTable();
  const api = new VxeGridApi<T, F, A>(options);
  const Grid = defineComponent({
    name: 'SchemaVxeGrid',
    inheritAttrs: false,
    props: TABLE_PROP_OPTIONS,
    setup(props, { attrs, slots, expose }) {
      if (api.grid) throw new Error('One VxeGrid API can only mount one grid at a time');
      let alive = true;
      const grid = shallowRef<VxeGridInstance<T>>();
      const host = shallowRef<HTMLElement>();
      const searchHost = shallowRef<HTMLElement>();
      const media =
        typeof window === 'undefined' ? undefined : window.matchMedia('(max-width: 767px)');
      const mobile = shallowRef(media?.matches ?? false);
      const updateMobile = (): void => {
        mobile.value = media?.matches ?? false;
      };
      media?.addEventListener('change', updateMobile);
      const formReady = shallowRef<Promise<void>>(Promise.resolve());
      // Explicit component props/attrs replace each wrapper property; store is the fallback.
      const state = computed(() => {
        const result = { ...api.state };
        for (const [key, value] of Object.entries({ ...props, ...attrs })) {
          if (value != null)
            Object.assign(result, {
              [key.replace(/-([a-z])/g, (_match, letter: string) => letter.toUpperCase())]: value,
            });
        }
        return result;
      });
      const base = computed(() =>
        mergeConfig(
          state.value.gridOptions ?? {},
          (VxeUI.getConfig().grid ?? {}) as VxeTableGridOptions<T>,
        ),
      );
      const isFillHeight = computed(
        () => base.value.height === 'auto' || base.value.height === '100%',
      );
      const coalesceResize = computed(
        () => (state.value.resizeDelayMs ?? 0) > 0 && base.value.autoResize !== false,
      );
      watch(
        [
          host,
          () => grid.value?.getRefMaps().refTable.value?.getRefMaps().refElem.value,
          coalesceResize,
        ],
        ([element, tableElement, enabled], _previousValue, cleanup) => {
          if (!element || !enabled) return;
          const sizes = new WeakMap<Element, { width: number; height: number }>();
          let timer: ReturnType<typeof setTimeout> | undefined;
          const observer = new ResizeObserver((entries) => {
            let changed = false;
            for (const entry of entries) {
              const { width, height } = entry.contentRect;
              if (!width || !height) continue;
              const previous = sizes.get(entry.target);
              if (previous && (previous.width !== width || previous.height !== height))
                changed = true;
              sizes.set(entry.target, { width, height });
            }
            // VXE owns initial layout and KeepAlive activation. Only real size changes
            // need another recalculation, once a sidebar/viewport resize settles.
            if (!changed) return;
            clearTimeout(timer);
            timer = setTimeout(() => {
              if (alive) void grid.value?.recalculate(true);
            }, state.value.resizeDelayMs);
          });
          observer.observe(element);
          // Match VXE's native observation range. Internal left/right slots can
          // resize the table without changing the outer grid container.
          if (tableElement) observer.observe(tableElement);
          cleanup(() => {
            observer.disconnect();
            clearTimeout(timer);
          });
        },
        { flush: 'post' },
      );
      const viewed = shallowRef(api.viewed);
      watch(
        () => state.value.viewedRowOptions,
        (config) => {
          if (!config || viewed.value) return;
          viewed.value = createViewedRows(
            typeof config === 'boolean' ? {} : config,
            base.value.rowConfig?.keyField,
          );
          api.viewed = viewed.value;
        },
        { immediate: true },
      );
      watch(
        () => {
          const config = state.value.viewedRowOptions;
          return config && typeof config !== 'boolean' ? unref(config.viewedKeys) : undefined;
        },
        (keys) => {
          if (keys) viewed.value?.mark(keys);
        },
        { immediate: true, deep: true },
      );
      const Search = defineComponent({
        name: 'GridSearchBridge',
        setup() {
          const configuration = state.value.formOptions;
          if (!configuration || !factory) return () => null;
          const bridge = factory(configuration, api.reload);
          api.search = bridge;
          watch(
            () => state.value.formOptions,
            (value) => {
              if (value) bridge.update(value);
            },
          );
          onMounted(() => {
            formReady.value = bridge.initialize();
          });
          onBeforeUnmount(() => {
            bridge.dispose();
            if (api.search === bridge) api.search = undefined;
          });
          return () => {
            const delegated: RenderSlots = {};
            Object.keys(slots)
              .filter((key) => key.startsWith('form-'))
              .forEach((key) => {
                delegated[key.slice(5)] = slots[key];
              });
            // Explicit action slots take precedence, including an absent action slot (reference behavior).
            ACTION_SLOTS.forEach((key) => {
              delegated[key] = slots[key];
            });
            return h(bridge.component, null, delegated);
          };
        },
      });
      const wrappedProxy = computed(() =>
        wrapProxy(
          base.value.proxyConfig,
          () => api.search?.getLatest() ?? {},
          () => alive,
        ),
      );
      const delayedLoading = shallowRef(false);
      let loadingTimer: ReturnType<typeof setTimeout> | undefined;
      const loadingDelay = computed(() => Math.max(0, state.value.loadingDelayMs ?? 0));
      const delayProxyLoading = computed(
        () => loadingDelay.value > 0 && wrappedProxy.value?.showLoading !== false,
      );
      watch(
        () => delayProxyLoading.value && !!grid.value?.reactData.tableLoading,
        (loading) => {
          clearTimeout(loadingTimer);
          if (!loading) delayedLoading.value = false;
          else
            loadingTimer = setTimeout(() => {
              if (alive) delayedLoading.value = true;
            }, loadingDelay.value);
        },
        // Cancel before the next render even when a local request resolves in a microtask.
        { flush: 'sync' },
      );
      const sourceColumns = computed(() => base.value.columns);
      const viewedCodes = computed(() => {
        const config = state.value.viewedRowOptions;
        return config && typeof config !== 'boolean' ? config.actionCodes : undefined;
      });
      const columns = computed(() => {
        const action = viewedCodes.value;
        if (!action || !viewed.value || !sourceColumns.value) return sourceColumns.value;
        const codes = Array.isArray(action) ? action : [action];
        const helper = viewed.value;
        const wrap = (values: NonNullable<VxeTableGridOptions<T>['columns']>): typeof values =>
          values.map((column) => {
            const result = { ...column };
            if (column.children) result.children = wrap(column.children);
            if (column.cellRender?.name === 'CellOperation') {
              const original = column.cellRender.attrs?.onClick as
                | ((params: { code: string; row: T }) => unknown)
                | undefined;
              result.cellRender = {
                ...column.cellRender,
                attrs: {
                  ...column.cellRender.attrs,
                  onClick: (params: { code: string; row: T }) => {
                    original?.(params);
                    if (codes.includes(params.code)) helper.markRow(params.row);
                  },
                },
              };
            }
            return result;
          });
        return wrap(sourceColumns.value);
      });
      const resolved = computed<VxeGridProps<T>>(() => {
        const value: VxeTableGridOptions<T> = {
          ...base.value,
          ...(coalesceResize.value ? { autoResize: false } : {}),
          columns: columns.value,
          proxyConfig: delayProxyLoading.value
            ? { ...wrappedProxy.value, showLoading: false }
            : wrappedProxy.value,
          formConfig: { enabled: false },
        };
        if (state.value.tableData !== undefined) value.data = state.value.tableData;
        if (value.pagerConfig)
          value.pagerConfig = mergeConfig<NonNullable<VxeGridProps<T>['pagerConfig']>>(
            value.pagerConfig,
            {
              pageSize: 20,
              pageSizes: [10, 20, 30, 50, 100, 200],
              background: true,
              size: 'mini',
              layouts: mobile.value
                ? ['PrevJump', 'PrevPage', 'Number', 'NextPage', 'NextJump']
                : [
                    'Total',
                    'Sizes',
                    'Home',
                    'PrevJump',
                    'PrevPage',
                    'Number',
                    'NextPage',
                    'NextJump',
                    'End',
                  ],
            },
          );
        if (state.value.gridOptions?.pagerConfig && value.pagerConfig) {
          value.pagerConfig.enabled = state.value.gridOptions.pagerConfig.enabled !== false;
        }
        const toolbar = value.toolbarConfig;
        // VXE falls back to commitProxy('reload') when refresh has no custom handler.
        const refresh = !!(
          toolbar?.refresh &&
          (toolbar.refreshOptions?.queryMethod ||
            toolbar.refreshOptions?.query ||
            value.proxyConfig?.enabled)
        );
        const hasTitle = !!(
          state.value.tableTitle ||
          slots['table-title'] ||
          slots['toolbar-actions']
        );
        const requestedToolbar = state.value.gridOptions?.toolbarConfig;
        const hasNativeToolbar = !!(
          toolbar?.tools?.length ||
          toolbar?.buttons?.length ||
          refresh ||
          toolbar?.custom ||
          toolbar?.export ||
          toolbar?.import ||
          toolbar?.print ||
          toolbar?.zoom
        );
        if (requestedToolbar || hasNativeToolbar || hasTitle || slots['toolbar-tools']) {
          value.toolbarConfig = {
            ...toolbar,
            refresh,
            slots: {
              ...toolbar?.slots,
              ...(hasTitle ? { buttons: 'toolbar-actions' } : {}),
              ...(slots['toolbar-tools'] ? { tools: 'toolbar-tools' } : {}),
            },
          };
          if (toolbar?.search && state.value.formOptions)
            value.toolbarConfig.tools = [
              ...(toolbar.tools ?? []).filter((tool) => tool.code !== 'search'),
              {
                code: 'search',
                icon: 'vxe-icon-search',
                circle: true,
                status: state.value.showSearchForm === false ? undefined : 'primary',
                title:
                  tableMessages[tableLocale.value][
                    state.value.showSearchForm === false ? 'show' : 'hide'
                  ],
              },
            ];
        } else value.toolbarConfig = { enabled: false };
        const config = state.value.viewedRowOptions;
        if (config && viewed.value) {
          const helper = viewed.value;
          const custom = typeof config === 'boolean' ? {} : config;
          const originalClass = value.rowClassName;
          const originalStyle = value.rowStyle;
          value.rowClassName = (params) => {
            const original =
              typeof originalClass === 'function' ? originalClass(params) : originalClass;
            const extra = helper.has(params.row)
              ? typeof custom.rowClassName === 'function'
                ? custom.rowClassName(params)
                : (custom.rowClassName ?? 'vxe-row--viewed')
              : '';
            return [original, extra].filter(Boolean).join(' ');
          };
          value.rowStyle = (params) => ({
            ...(typeof originalStyle === 'function' ? originalStyle(params) : originalStyle),
            ...(helper.has(params.row)
              ? typeof custom.rowStyle === 'function'
                ? custom.rowStyle(params)
                : custom.rowStyle
              : {}),
          });
        }
        return value;
      });
      // Search content can change height without resizing the outer grid.
      // Notify only this table; VXE coalesces layout requests internally.
      watch(
        searchHost,
        (element, _previous, cleanup) => {
          if (!element) return;
          let previousHeight: number | undefined;
          let frame = 0;
          const observer = new ResizeObserver(([entry]) => {
            if (!entry) return;
            const height = entry.contentRect.height;
            if (previousHeight !== undefined && height !== previousHeight && !frame) {
              // Leave the observer delivery phase before VXE reads/writes layout.
              frame = requestAnimationFrame(() => {
                frame = 0;
                if (alive) void grid.value?.recalculate(true);
              });
            }
            previousHeight = height;
          });
          observer.observe(element);
          cleanup(() => {
            observer.disconnect();
            cancelAnimationFrame(frame);
          });
        },
        { flush: 'post' },
      );
      // VXE already recalculates and restores scroll on activation. A second call
      // here repeats synchronous measurements of the same cached table.
      onMounted(async () => {
        api.grid = grid.value;
        try {
          await nextTick();
          await formReady.value;
          if (!alive) return;
          if (state.value.gridOptions?.formConfig?.enabled)
            console.warn('[VxeGrid] Use formOptions instead of native formConfig');
          if (resolved.value.proxyConfig?.enabled && base.value.proxyConfig?.autoLoad !== false) {
            await grid.value?.commitProxy('initial', api.search?.getLatest() ?? {});
          }
        } catch (error) {
          console.error('[VxeGrid initialization]', error);
        }
      });
      onBeforeUnmount(() => {
        alive = false;
        clearTimeout(loadingTimer);
        media?.removeEventListener('change', updateMobile);
        api.unmount();
      });
      expose(api);
      return () => {
        const current = state.value;
        const nativeSlots: RenderSlots = {};
        for (const [name, slot] of Object.entries(slots)) {
          if (!name.startsWith('form-') && !ACTION_SLOTS.includes(name) && name !== 'table-title')
            nativeSlots[name] = slot;
        }
        if (current.tableTitle || slots['table-title'] || slots['toolbar-actions'])
          nativeSlots['toolbar-actions'] = (scope) => [
            slots['table-title']?.() ??
              h('span', { class: 'schema-grid__title' }, [
                current.tableTitle,
                current.tableTitleHelp
                  ? h(
                      Tooltip,
                      { title: current.tableTitleHelp },
                      {
                        default: () => h('span', { class: 'schema-grid__help', tabindex: 0 }, '?'),
                      },
                    )
                  : null,
              ]),
            slots['toolbar-actions']?.(scope),
          ];
        if (current.formOptions)
          nativeSlots.form = () =>
            h(
              'div',
              {
                ref: searchHost,
                class: 'schema-grid__search',
                style: current.showSearchForm === false ? { display: 'none' } : undefined,
              },
              [
                slots.form ? slots.form({ formApi: api.formApi }) : h(Search),
                current.separator !== false &&
                (typeof current.separator !== 'object' || current.separator.show !== false)
                  ? h('div', {
                      class: 'schema-grid__separator',
                      style:
                        typeof current.separator === 'object'
                          ? { backgroundColor: current.separator.backgroundColor }
                          : undefined,
                    })
                  : null,
              ],
            );
        if (
          !slots.empty &&
          resolved.value.emptyText === undefined &&
          resolved.value.emptyRender === undefined
        ) {
          nativeSlots.empty = () =>
            h(Empty, {
              description: tableMessages[tableLocale.value].empty,
              image: Empty.PRESENTED_IMAGE_SIMPLE,
            });
        }
        if (!slots.loading)
          nativeSlots.loading = () => h('div', { class: 'schema-grid__loading' }, [h(Spin)]);
        const listeners: Record<string, unknown> = {};
        for (const [event, handler] of Object.entries(current.gridEvents ?? {}))
          listeners[`on${event[0]!.toUpperCase()}${event.slice(1)}`] = handler;
        listeners.onToolbarToolClick = (event: VxeGridDefines.ToolbarToolClickEventParams<T>) => {
          if (event.code === 'search') api.toggleSearchForm();
          current.gridEvents?.toolbarToolClick?.(event);
        };
        return h(
          'div',
          {
            ref: host,
            class: ['schema-grid', { 'schema-grid--fill': isFillHeight.value }, current.class],
          },
          [
            h(
              VxeGrid as Component,
              {
                ...resolved.value,
                ...listeners,
                // Loading is presentation state. Keep pager/proxy/toolbar option
                // identities stable when only the delayed indicator changes.
                loading: base.value.loading || delayedLoading.value,
                class: current.gridClass,
                ref: grid,
              },
              nativeSlots,
            ),
          ],
        );
      };
    },
  });
  return [Grid as unknown as TableComponent<T, F>, api];
}

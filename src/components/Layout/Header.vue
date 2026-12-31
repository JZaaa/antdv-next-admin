<template>
  <a-layout-header class="admin-header">
    <div class="header-left">
      <!-- Collapse Button -->
      <a-button
        v-if="showCollapseButton"
        type="text"
        class="collapse-btn"
        :aria-label="layoutStore.collapsed ? 'Expand sidebar' : 'Collapse sidebar'"
        @click="layoutStore.toggleSidebar"
      >
        <MenuFoldOutlined v-if="!layoutStore.collapsed" />
        <MenuUnfoldOutlined v-else />
      </a-button>

      <!-- Breadcrumb -->
      <Breadcrumb v-if="showBreadcrumb && settingsStore.features.breadcrumb" />
    </div>

    <div class="header-right">
      <slot name="header-right" v-bind="headerSlotProps">
        <slot name="header-right-before" v-bind="headerSlotProps" />
        <!-- Global Search Trigger -->
        <a-button
          v-if="settingsStore.features.search"
          type="text"
          class="header-action search-btn"
          :aria-label="$t('layout.menuSearchDialog')"
          @click="openGlobalSearch"
        >
          <SearchOutlined />
        </a-button>
        <button
          v-if="settingsStore.features.search"
          type="button"
          class="search-trigger desktop-only"
          :aria-label="$t('layout.menuSearchDialog')"
          @click="openGlobalSearch"
        >
          <SearchOutlined class="search-icon" />
          <span class="search-text">{{ $t('common.search') }}</span>
          <span class="search-key" aria-hidden="true">
            <span class="search-key-text">{{ isMac ? '⌘' : 'Ctrl' }}</span>
            <span class="search-key-k">K</span>
          </span>
        </button>

        <!-- Desktop: Show all actions -->
        <template v-if="!layoutStore.isMobile">
          <a-tooltip
            v-if="layoutStore.aiEntryVisible"
            :title="
              layoutStore.aiCollabEnabled
                ? $t('layout.aiCollabDisable')
                : $t('layout.aiCollabEnable')
            "
          >
            <a-button
              type="text"
              class="header-action ai-toggle-btn"
              :class="{ active: layoutStore.aiCollabEnabled }"
              @click="layoutStore.toggleAiCollab"
            >
              <MessageOutlined />
            </a-button>
          </a-tooltip>

          <!-- Fullscreen Toggle -->
          <FullscreenToggle v-if="settingsStore.features.fullscreen" />

          <!-- Notifications -->
          <NotificationPanel v-if="settingsStore.features.notifications" />

          <!-- Theme Toggle -->
          <ThemeToggle
            v-if="settingsStore.features.personalization && settingsStore.features.themeSwitch"
          />

          <!-- Language Switch -->
          <LanguageSwitch
            v-if="settingsStore.features.personalization && settingsStore.showLanguageSwitch"
          />

          <!-- Settings -->
          <a-tooltip v-if="settingsStore.features.personalization" :title="$t('settings.title')">
            <a-button type="text" class="header-action" @click="openSettings">
              <SettingOutlined />
            </a-button>
          </a-tooltip>

          <!-- Divider -->
          <a-divider orientation="vertical" style="height: 20px; margin: 0 4px" />
        </template>

        <!-- Mobile: More menu (three dots) -->
        <a-dropdown
          v-else-if="moreMenuProps.items.length"
          :trigger="['click']"
          placement="bottomRight"
          :menu="moreMenuProps"
        >
          <a-button type="text" class="header-action">
            <MoreOutlined />
          </a-button>
        </a-dropdown>

        <!-- User Avatar Dropdown -->
        <slot name="header-user" v-bind="headerSlotProps">
          <AvatarDropdown />
        </slot>
        <slot name="header-right-after" v-bind="headerSlotProps" />
      </slot>
    </div>

    <!-- Global Search Modal -->
    <GlobalSearch
      v-if="settingsStore.features.search && globalSearchLoaded"
      v-model:open="globalSearchOpen"
    />

    <!-- Settings Drawer -->
    <SettingsDrawer
      v-if="settingsStore.features.personalization && settingsDrawerLoaded"
      v-model:open="settingsDrawerOpen"
    />
  </a-layout-header>
</template>

<script setup lang="ts">
import type { LayoutHeaderSlotProps, LayoutHeaderSlots } from '@/types/layoutSlots';

import {
  MenuFoldOutlined,
  MenuUnfoldOutlined,
  SearchOutlined,
  SettingOutlined,
  MoreOutlined,
  MessageOutlined,
  FullscreenOutlined,
  BulbOutlined,
  GlobalOutlined,
} from '@antdv-next/icons';
import {
  computed,
  defineAsyncComponent,
  h,
  onBeforeUnmount,
  onMounted,
  ref,
  type VNode,
} from 'vue';

import { $t, setLocale, LOCALE_NATIVE_LABELS } from '@/locales';
import { useLayoutStore } from '@/stores/layout';
import { useSettingsStore } from '@/stores/settings';
import { useThemeStore } from '@/stores/theme';

import AvatarDropdown from './AvatarDropdown.vue';
import Breadcrumb from './Breadcrumb.vue';
import FullscreenToggle from './FullscreenToggle.vue';
import LanguageSwitch from './LanguageSwitch.vue';
import ThemeToggle from './ThemeToggle.vue';

const GlobalSearch = defineAsyncComponent(() => import('./GlobalSearch.vue'));
const NotificationPanel = defineAsyncComponent(() => import('./NotificationPanel.vue'));
const SettingsDrawer = defineAsyncComponent(() => import('./SettingsDrawer.vue'));

defineSlots<LayoutHeaderSlots>();

interface Props {
  showBreadcrumb?: boolean;
  showCollapseButton?: boolean;
}

interface MenuItem {
  key?: string;
  label?: string;
  icon?: VNode;
  type?: 'divider';
  children?: MenuItem[];
}

withDefaults(defineProps<Props>(), {
  showBreadcrumb: true,
  showCollapseButton: true,
});

const layoutStore = useLayoutStore();
const settingsStore = useSettingsStore();
const themeStore = useThemeStore();
const globalSearchLoaded = ref(false);
const settingsDrawerLoaded = ref(false);
const globalSearchOpen = ref(false);
const settingsDrawerOpen = ref(false);
const isMac = ref(false);

const openGlobalSearch = () => {
  if (!settingsStore.features.search) return;
  globalSearchLoaded.value = true;
  globalSearchOpen.value = true;
};

const openSettings = () => {
  if (!settingsStore.features.personalization) return;
  settingsDrawerLoaded.value = true;
  settingsDrawerOpen.value = true;
};

const headerSlotProps = computed<LayoutHeaderSlotProps>(() => ({
  isMobile: layoutStore.isMobile,
  openSearch: openGlobalSearch,
  openSettings,
}));

const toggleFullscreen = () => {
  if (!document.fullscreenElement) {
    document.documentElement.requestFullscreen();
  } else {
    if (document.exitFullscreen) {
      document.exitFullscreen();
    }
  }
};

const handleMoreMenuClick = async ({ key }: { key: string }) => {
  switch (key) {
    case 'fullscreen':
      toggleFullscreen();
      break;
    case 'ai-collab':
      layoutStore.toggleAiCollab();
      break;
    case 'theme-light':
      themeStore.setTheme('light');
      break;
    case 'theme-dark':
      themeStore.setTheme('dark');
      break;
    case 'theme-auto':
      themeStore.setTheme('system');
      break;
    case 'lang-zh':
      await setLocale('zh-CN');
      break;
    case 'lang-en':
      await setLocale('en-US');
      break;
    case 'settings':
      await openSettings();
      break;
  }
};

const moreMenuProps = computed(() => {
  const items: MenuItem[] = [];
  const features = settingsStore.features;
  if (features.fullscreen)
    items.push({ key: 'fullscreen', label: $t('layout.fullscreen'), icon: h(FullscreenOutlined) });
  if (features.personalization && features.themeSwitch)
    items.push({
      key: 'theme',
      label: $t('layout.theme'),
      icon: h(BulbOutlined),
      children: [
        { key: 'theme-light', label: $t('layout.themeLight') },
        { key: 'theme-dark', label: $t('layout.themeDark') },
        { key: 'theme-auto', label: $t('layout.themeAuto') },
      ],
    });
  if (features.personalization && settingsStore.showLanguageSwitch)
    items.push({
      key: 'language',
      label: $t('layout.language'),
      icon: h(GlobalOutlined),
      children: [
        { key: 'lang-zh', label: LOCALE_NATIVE_LABELS['zh-CN'] },
        { key: 'lang-en', label: LOCALE_NATIVE_LABELS['en-US'] },
      ],
    });
  if (features.personalization)
    items.push({ key: 'settings', label: $t('settings.title'), icon: h(SettingOutlined) });
  return { items, onClick: handleMoreMenuClick };
});

const handleKeydown = (e: KeyboardEvent) => {
  if (settingsStore.features.search && (e.metaKey || e.ctrlKey) && e.key === 'k') {
    e.preventDefault();
    openGlobalSearch();
  }
};

onMounted(() => {
  // Simple check for Mac
  isMac.value = /Mac|iPod|iPhone|iPad/.test(navigator.platform);
  window.addEventListener('keydown', handleKeydown);
});

onBeforeUnmount(() => {
  window.removeEventListener('keydown', handleKeydown);
});
</script>

<style scoped lang="scss">
@use '@/assets/styles/color' as compat;

.admin-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  box-sizing: border-box;
  padding: 0 20px;
  background: var(--color-bg-container);
  box-shadow: var(--shadow-1);
  height: 50px;
  line-height: 50px;
  border-bottom: 1px solid var(--color-border-secondary);

  .header-left {
    display: flex;
    align-items: center;
    gap: var(--spacing-md);

    .collapse-btn {
      font-size: 16px;
      width: 32px;
      height: 32px;
      border-radius: var(--radius-base);
      color: var(--color-text-secondary);
      transition: all var(--duration-base) var(--ease-out);

      &:hover {
        background: var(--color-bg-layout);
        color: var(--color-text-primary);
      }
    }
  }

  .header-right {
    display: flex;
    align-items: center;
    gap: 0;

    .search-btn {
      display: none;
    }

    .search-trigger {
      display: flex;
      align-items: center;
      height: 32px;
      padding: 0 6px 0 10px;
      margin-right: 12px;
      background: var(--color-bg-layout);
      border: 1px solid transparent;
      border-radius: 6px;
      cursor: pointer;
      transition: all 0.2s;
      color: var(--color-text-secondary);
      font: inherit;
      line-height: 1;

      &:hover {
        background: var(--color-bg-container);
        border-color: var(--color-primary);
        color: var(--color-text-primary);

        .search-key {
          border-color: var(--color-primary-3);
          color: var(--color-primary);
          background: var(--color-primary-1);
        }
      }

      .search-icon {
        font-size: 14px;
        margin-right: 8px;
      }

      .search-text {
        font-size: 13px;
        margin-right: 12px;
        line-height: 1;
        opacity: 0.8;
      }

      .search-key {
        display: flex;
        align-items: center;
        gap: 2px;
        height: 20px;
        padding: 0 6px;
        background: var(--color-bg-container);
        border: 1px solid var(--color-border-secondary);
        border-radius: 4px;
        font-size: 12px;
        color: var(--color-text-tertiary);
        line-height: 18px;
        font-family: var(--font-family-code);
        transition: all 0.2s;
      }
    }

    .header-action {
      font-size: 16px;
      width: 32px;
      height: 32px;
      padding: 0 !important;
      border-radius: 8px;
      color: var(--color-text-secondary);
      transition: all 0.2s cubic-bezier(0.4, 0, 0.2, 1);

      &:hover {
        background: var(--color-bg-layout);
        color: var(--color-text-primary);
      }
    }

    .ai-toggle-btn.active {
      color: var(--color-primary);
      background: compat.fade('color-primary', 0.12);
    }

    // Ensure buttons in nested components follow the same style.
    :deep(.header-action) {
      font-size: 16px;
      width: 32px;
      height: 32px;
      padding: 0 !important;
      border-radius: 8px;
      color: var(--color-text-secondary);
    }

    :deep(.header-action:hover) {
      background: var(--color-bg-layout);
      color: var(--color-text-primary);
    }
  }

  :deep(.ant-divider-vertical) {
    border-inline-start-color: var(--color-border-secondary);
  }

  // Mobile styles
  @media (max-width: 768px) {
    .header-right {
      .search-btn {
        display: flex;
      }

      .desktop-only {
        display: none;
      }
    }
  }
}
</style>

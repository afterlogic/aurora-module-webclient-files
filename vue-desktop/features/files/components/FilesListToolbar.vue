<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, reactive, ref } from 'vue'

import { t } from '@/commons/i18n/i18n'

import type { FilesSortFieldValue } from '../config/sortTypes'
import FilesViewModeToggle from './FilesViewModeToggle.vue'
import { injectFilesListPanel } from '../composables/filesListPanelContext'
import { useFilesListToolbar } from '../composables/useFilesListToolbar'

const listPanel = injectFilesListPanel()

const {
  searchInput,
  isSearchFocused,
  onSearchSubmit,
  setSearchInputRef,
} = listPanel

function onSearchInputRef(element: Element | { $el?: Element } | null): void {
  if (element instanceof HTMLInputElement) {
    setSearchInputRef(element)
    return
  }

  setSearchInputRef(null)
}

const toolbar = reactive(useFilesListToolbar(listPanel))

const sortRootRef = ref<HTMLElement | null>(null)
const sortMenuOpen = ref(false)

function onSearchKeydown(event: KeyboardEvent): void {
  if (event.key === 'Enter') {
    event.preventDefault()
    onSearchSubmit()
  }
}

function openSortMenu(): void {
  sortMenuOpen.value = true
}

function closeSortMenu(): void {
  sortMenuOpen.value = false
}

function handleSort(sortBy: FilesSortFieldValue): void {
  toolbar.executeSort(sortBy)
  closeSortMenu()
}

function onDocumentClick(event: MouseEvent): void {
  if (!sortRootRef.value?.contains(event.target as Node)) {
    closeSortMenu()
  }
}

onMounted(() => {
  document.addEventListener('click', onDocumentClick)
})

onBeforeUnmount(() => {
  document.removeEventListener('click', onDocumentClick)
})
</script>

<template>
  <div class="toolbar">
    <span class="content">
      <span class="search_block" data-test-id="files-search">
        <span class="input" :class="{ focus: isSearchFocused }">
          <span
            class="icon search"
            v-tooltip="'COREWEBCLIENT/ACTION_SEARCH'"
            @click="onSearchSubmit"
          ></span>
          <input
            :ref="onSearchInputRef"
            v-model="searchInput"
            data-test-id="files-search-input"
            class="field"
            type="text"
            spellcheck="false"
            @focus="isSearchFocused = true"
            @blur="isSearchFocused = false"
            @keydown="onSearchKeydown"
          />
        </span>
      </span>

      <span
        class="item download"
        data-test-id="files-view-download"
        :class="{ disabled: !toolbar.isDownloadAllowed }"
        v-tooltip="'COREWEBCLIENT/ACTION_DOWNLOAD_FILE'"
        @click="toolbar.executeDownload"
      >
        <span class="icon"></span>
        <span class="text">{{ t('COREWEBCLIENT/ACTION_DOWNLOAD_FILE') }}</span>
      </span>

      <span
        class="item checkstate"
        :class="{ process: toolbar.isRefreshing }"
        v-tooltip="t('FILESWEBCLIENT/ACTION_RELOAD', undefined, 'Reload')"
        @click="toolbar.refreshFilesList"
      >
        <span class="icon"></span>
      </span>

      <span
        v-if="toolbar.showSendToMail"
        class="item send_files"
        data-test-id="files-send"
        :class="{ disabled: !toolbar.isSendAllowed }"
        v-tooltip="'FILESWEBCLIENT/ACTION_SEND_FILES'"
        @click="toolbar.executeSend"
      >
        <span class="icon"></span>
        <span class="text">{{ t('FILESWEBCLIENT/ACTION_SEND_FILES') }}</span>
      </span>

      <span
        class="item edit"
        data-test-id="files-menu-rename"
        :class="{ disabled: !toolbar.isRenameAllowed }"
        v-tooltip="'FILESWEBCLIENT/ACTION_RENAME'"
        @click="toolbar.executeRename"
      >
        <span class="icon"></span>
        <span class="text">{{ t('FILESWEBCLIENT/ACTION_RENAME') }}</span>
      </span>

      <span
        v-if="toolbar.showPublicLink"
        class="item publish"
        data-test-id="files-menu-public-link"
        :class="{ disabled: !toolbar.isPublicLinkAllowed }"
        v-tooltip="'FILESWEBCLIENT/ACTION_CREATE_PUBLIC_LINK'"
        @click="toolbar.executeCreatePublicLink"
      >
        <span class="icon"></span>
        <span class="text">{{ t('FILESWEBCLIENT/ACTION_CREATE_PUBLIC_LINK') }}</span>
      </span>

      <span
        v-if="toolbar.showSecureShare"
        class="item secure-share"
        :class="{ disabled: !toolbar.isSecureShareAllowed }"
        v-tooltip="'OPENPGPFILESWEBCLIENT/ACTION_SECURE_SHARE'"
        @click="toolbar.executeSecureShare"
      >
        <span class="icon"></span>
        <span class="text">{{ t('OPENPGPFILESWEBCLIENT/ACTION_SECURE_SHARE') }}</span>
      </span>

      <span
        v-if="toolbar.showDelete"
        class="item delete"
        data-test-id="files-delete"
        :class="{ disabled: !toolbar.isDeleteAllowed }"
        v-tooltip="'COREWEBCLIENT/ACTION_DELETE'"
        @click="toolbar.executeDelete"
      >
        <span class="icon"></span>
        <span class="text">{{ t('COREWEBCLIENT/ACTION_DELETE') }}</span>
        <span v-if="toolbar.isDeleteAllowed" class="hint">{{ toolbar.itemsToDeleteCount }}</span>
      </span>

      <span
        v-if="toolbar.showRestore"
        class="item restore"
        data-test-id="files-restore"
        :class="{ disabled: !toolbar.isRestoreAllowed }"
        v-tooltip="'FILESWEBCLIENT/ACTION_RESTORE'"
        @click="toolbar.executeRestore"
      >
        <span class="icon"></span>
        <span class="text">{{ t('FILESWEBCLIENT/ACTION_RESTORE') }}</span>
        <span v-if="toolbar.isRestoreAllowed" class="hint">{{ toolbar.itemsToRestoreCount }}</span>
      </span>

      <span
        v-if="toolbar.bSortEnabled"
        ref="sortRootRef"
        class="item sort"
        :class="{
          sort_asc: toolbar.sortOrderAsc,
          sort_desc: toolbar.sortOrderDesc,
          expand: sortMenuOpen,
        }"
        v-tooltip="'COREWEBCLIENT/ACTION_SORT_BY'"
        @click.stop="openSortMenu"
      >
        <span class="icon"></span>
        <span class="text">{{ t('COREWEBCLIENT/ACTION_SORT_BY') }}</span>
        <span class="dropdown">
          <span class="dropdown_helper">
            <span class="dropdown_arrow"><span></span></span>
            <span class="dropdown_content">
              <span
                v-for="item in toolbar.sortList"
                :key="item.sortBy"
                class="item"
                :class="{ selected: toolbar.resolvedSortBy === item.sortBy }"
                @click="handleSort(item.sortBy)"
              >
                <span>{{ t(item.labelKey) }}</span>
                <span
                  v-if="toolbar.resolvedSortBy === item.sortBy"
                  class="sort-order-icon"
                  :class="{ 'sort-order-desc-icon': toolbar.sortOrderDesc }"
                ></span>
              </span>
            </span>
          </span>
        </span>
      </span>

      <span
        v-if="toolbar.showTeammateShareButtons"
        class="item share"
        :class="{ disabled: !toolbar.isTeammateShareAllowed }"
        v-tooltip="'SHAREDFILES/ACTION_SHARE'"
        @click="toolbar.executeTeammateShare"
      >
        <span class="icon"></span>
        <span class="text">{{ t('SHAREDFILES/ACTION_SHARE') }}</span>
      </span>

      <span
        v-if="toolbar.showTeammateShareButtons"
        class="item leave-share"
        :class="{ disabled: !toolbar.isLeaveShareAllowed }"
        v-tooltip="'SHAREDFILES/ACTION_LEAVE_SHARE'"
        @click="toolbar.executeLeaveShare"
      >
        <span class="icon"></span>
        <span v-if="toolbar.isLeaveShareAllowed" class="hint">{{ toolbar.selectedSharedCount }}</span>
        <span class="text">{{ t('SHAREDFILES/ACTION_LEAVE_SHARE') }}</span>
      </span>

      <template v-if="toolbar.showCutCopyPaste">
        <span
          class="item cut"
          :class="{ disabled: !toolbar.isCutAllowed }"
          v-tooltip="'FILESCUTCOPYPASTEWEBCLIENTPLUGIN/ACTION_CUT'"
          @click="toolbar.executeCut"
        >
          <span class="icon"></span>
          <span class="text">{{ t('FILESCUTCOPYPASTEWEBCLIENTPLUGIN/ACTION_CUT') }}</span>
        </span>

        <span
          class="item copy"
          :class="{ disabled: !toolbar.isCopyAllowed }"
          v-tooltip="'FILESCUTCOPYPASTEWEBCLIENTPLUGIN/ACTION_COPY'"
          @click="toolbar.executeCopy"
        >
          <span class="icon"></span>
          <span class="text">{{ t('FILESCUTCOPYPASTEWEBCLIENTPLUGIN/ACTION_COPY') }}</span>
        </span>

        <span
          class="item paste"
          :class="{ disabled: !toolbar.isPasteAllowed }"
          v-tooltip="toolbar.pasteTooltip"
          @click="toolbar.executePaste"
        >
          <span class="icon"></span>
          <span v-if="toolbar.savedItemsCount > 0" class="hint">{{ toolbar.savedItemsCount }}</span>
          <span class="text">{{ t('FILESCUTCOPYPASTEWEBCLIENTPLUGIN/ACTION_PASTE') }}</span>
        </span>
      </template>

      <FilesViewModeToggle
        v-if="toolbar.isTableViewPluginAvailable"
        :is-list-view="toolbar.isListView"
        @select-grid="toolbar.selectGrid"
        @select-list="toolbar.selectList"
      />
    </span>
  </div>
</template>

import { computed, ref } from 'vue'

import { isAppModuleConfigured } from '@/commons/utils/appModules'
import { isClientModuleAvailable } from '@/commons/utils/settings'

import { FILE_STORAGE_TYPE } from '../config/fileStorageTypes'
import { useFilesClipboardActions } from './useFilesClipboardActions'
import { useFilesSettings } from './useFilesSettings'
import { useFilesStorages } from './useFilesStorages'
import { useFilesShareActions } from './useFilesShareActions'
import { useFilesTeammateShareActions } from '@/features/shared-files/composables/useFilesTeammateShareActions'
import { useFilesTableviewSettings } from './useFilesTableviewSettings'
import { useFilesTableviewSettingsActions } from './useFilesTableviewSettingsActions'
import { useFilesToolbarActions } from './useFilesToolbarActions'
import { isExternalFileStorage } from '../utils/isExternalFileStorage'

import type { FilesListPanelContext } from './filesListPanelContext'

export function useFilesListToolbar(listPanel: FilesListPanelContext) {
  const { settings: filesSettings } = useFilesSettings()
  const { storages } = useFilesStorages()
  const { settings: tableviewSettings } = useFilesTableviewSettings()
  const { setListView } = useFilesTableviewSettingsActions()
  const toolbarActions = useFilesToolbarActions(listPanel)
  const shareActions = useFilesShareActions(listPanel)
  const teammateShareActions = useFilesTeammateShareActions(listPanel)
  const clipboardActions = useFilesClipboardActions(listPanel)

  const isTableViewPluginAvailable = computed(() =>
    isClientModuleAvailable('FilesTableviewWebclientPlugin'),
  )

  const showCutCopyPaste = computed(() =>
    isClientModuleAvailable('FilesCutCopyPasteWebclientPlugin'),
  )

  const isListView = computed(
    () => isTableViewPluginAvailable.value && tableviewSettings.value.enableModule,
  )

  const showSendToMail = computed(() => isAppModuleConfigured('mail') && window.MailWebclientComposeApi !== undefined)

  const isExternalStorage = computed(() =>
    isExternalFileStorage(listPanel.selectedStorage.value, storages.value),
  )

  const showPublicLink = computed(
    () => filesSettings.value.publicLinksEnabled && !isExternalStorage.value,
  )
  const showRestore = computed(() => listPanel.selectedStorage.value === FILE_STORAGE_TYPE.Trash)
  const showDelete = computed(() => listPanel.selectedStorage.value !== FILE_STORAGE_TYPE.Trash)

  const isReloading = ref(false)
  const isRefreshing = computed(() => listPanel.isLoading.value || isReloading.value)

  function selectGrid(): void {
    setListView(false)
  }

  function selectList(): void {
    setListView(true)
  }

  async function refreshFilesList(): Promise<void> {
    if (isReloading.value) {
      return
    }

    isReloading.value = true

    try {
      await listPanel.refreshFilesList()
    } finally {
      isReloading.value = false
    }
  }

  function executeCreatePublicLink(): void {
    const item = listPanel.listCheckedAndSelected.value.find(
      (entry) => entry.kind === 'file' || entry.kind === 'folder',
    )

    if (!item || !shareActions.isPublicLinkAllowed.value) {
      return
    }

    void shareActions.executeCreatePublicLink(item)
  }

  function executeSecureShare(): void {
    const item = listPanel.listCheckedAndSelected.value.find(
      (entry) => entry.kind === 'file' || entry.kind === 'folder',
    )

    if (!item || !shareActions.isSecureShareAllowed.value) {
      return
    }

    void shareActions.executeSecureShare(item)
  }

  function executeTeammateShare(): void {
    void teammateShareActions.executeTeammateShare()
  }

  function executeLeaveShare(): void {
    void teammateShareActions.executeLeaveShare()
  }

  return {
    isTableViewPluginAvailable,
    showCutCopyPaste,
    isListView,
    showSendToMail,
    showPublicLink,
    showSecureShare: shareActions.isOpenPgpFilesAvailable,
    showTeammateShareButtons: teammateShareActions.showTeammateShareButtons,
    showRestore,
    showDelete,
    isRefreshing,
    selectGrid,
    selectList,
    refreshFilesList,
    isDownloadAllowed: toolbarActions.isDownloadAllowed,
    isSendAllowed: toolbarActions.isSendAllowed,
    isRenameAllowed: toolbarActions.isRenameAllowed,
    isDeleteAllowed: toolbarActions.isDeleteAllowed,
    isRestoreAllowed: toolbarActions.isRestoreAllowed,
    itemsToDeleteCount: toolbarActions.itemsToDeleteCount,
    itemsToRestoreCount: toolbarActions.itemsToRestoreCount,
    isPublicLinkAllowed: shareActions.isPublicLinkAllowed,
    isSecureShareAllowed: shareActions.isSecureShareAllowed,
    isTeammateShareAllowed: teammateShareActions.isTeammateShareAllowed,
    isLeaveShareAllowed: teammateShareActions.isLeaveShareAllowed,
    selectedSharedCount: teammateShareActions.selectedSharedCount,
    isCutAllowed: clipboardActions.isCutAllowed,
    isCopyAllowed: clipboardActions.isCopyAllowed,
    isPasteAllowed: clipboardActions.isPasteAllowed,
    savedItemsCount: clipboardActions.savedItemsCount,
    pasteTooltip: clipboardActions.pasteTooltip,
    executeDownload: toolbarActions.executeDownload,
    executeSend: toolbarActions.executeSend,
    executeRename: toolbarActions.executeRename,
    executeDelete: toolbarActions.executeDelete,
    executeRestore: toolbarActions.executeRestore,
    executeCreatePublicLink,
    executeSecureShare,
    executeTeammateShare,
    executeLeaveShare,
    executeCut: clipboardActions.executeCut,
    executeCopy: clipboardActions.executeCopy,
    executePaste: clipboardActions.executePaste,
    bSortEnabled: listPanel.bSortEnabled,
    sortList: listPanel.sortList,
    resolvedSortBy: listPanel.resolvedSortBy,
    sortOrderAsc: listPanel.sortOrderAsc,
    sortOrderDesc: listPanel.sortOrderDesc,
    executeSort: listPanel.executeSort,
  }
}

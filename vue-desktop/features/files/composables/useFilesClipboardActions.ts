import { computed } from 'vue'

import { queryClient } from '@/api-client'
import { useModal } from '@/commons/composables/useModal'
import { t } from '@/commons/i18n/i18n'

import { FILE_STORAGE_TYPE } from '../config/fileStorageTypes'
import { useCopyItemsMutation, useMoveItemsMutation } from '../queries/copyMoveItems.mutation'
import type { FileFileItem, FileFolderItem } from '../types/fileListItem'
import { buildCopyMoveParams, toFilesClipboardItem } from '../utils/toFilesClipboardItem'
import { filterFolderIntoItselfItems } from '../utils/filesMoveItems'
import { getFileExtension } from '../utils/getFileExtension'

import { useFilesClipboard } from './filesClipboard'
import type { FilesListPanelContext } from './filesListPanelContext'

function isZipFolder(currentPath: string): boolean {
  const pathPart = currentPath.split('$ZIP:')[0] ?? ''

  return getFileExtension(pathPart) === 'zip'
}

function isSelectableEntry(
  item: FilesListPanelContext['listCheckedAndSelected']['value'][number],
): item is FileFileItem | FileFolderItem {
  return item.kind === 'file' || item.kind === 'folder'
}

export function useFilesClipboardActions(listPanel: FilesListPanelContext) {
  const modal = useModal()
  const clipboard = useFilesClipboard()
  const copyMutation = useCopyItemsMutation()
  const moveMutation = useMoveItemsMutation()

  const selectedEntries = computed(() =>
    listPanel.listCheckedAndSelected.value.filter(isSelectableEntry),
  )

  const allSelectedFilesReady = computed(() =>
    listPanel.listCheckedAndSelected.value.every((item) => item.kind !== 'upload'),
  )

  const isZipFolderActive = computed(() => isZipFolder(listPanel.currentPath.value))
  const isTrashStorage = computed(
    () => listPanel.selectedStorage.value === FILE_STORAGE_TYPE.Trash,
  )
  const isSharedStorage = computed(
    () => listPanel.selectedStorage.value === FILE_STORAGE_TYPE.Shared,
  )
  const isCorporateStorage = computed(
    () => listPanel.selectedStorage.value === FILE_STORAGE_TYPE.Corporate,
  )

  const isCutAllowed = computed(
    () =>
      !isZipFolderActive.value &&
      !isTrashStorage.value &&
      !isSharedStorage.value &&
      selectedEntries.value.length > 0 &&
      allSelectedFilesReady.value,
  )

  const isCopyAllowed = computed(
    () =>
      !isZipFolderActive.value &&
      !isTrashStorage.value &&
      selectedEntries.value.length > 0 &&
      allSelectedFilesReady.value,
  )

  const isPasteAllowed = computed(() => {
    const toType = listPanel.selectedStorage.value
    const toPath = listPanel.currentPath.value

    if (isZipFolderActive.value || isTrashStorage.value || toType === '') {
      return false
    }

    if (clipboard.copiedItems.value.length > 0) {
      return !isSharedStorage.value
    }

    if (clipboard.cutItems.value.length > 0) {
      return (
        toType === FILE_STORAGE_TYPE.Personal ||
        isCorporateStorage.value ||
        (isSharedStorage.value && toPath !== '')
      )
    }

    return false
  })

  const pasteTooltip = computed(() => {
    const items = [...clipboard.cutItems.value, ...clipboard.copiedItems.value]

    if (items.length === 0) {
      return t('FILESCUTCOPYPASTEWEBCLIENTPLUGIN/ACTION_PASTE')
    }

    const names = items.map((item) => item.displayName).join(',<br/>')

    return `${t('FILESCUTCOPYPASTEWEBCLIENTPLUGIN/ACTION_PASTE')}: <br/>${names}`
  })

  function invalidateFilesList(): void {
    void queryClient.invalidateQueries({ queryKey: ['Files', 'GetFiles'] })
  }

  async function executeCut(): Promise<void> {
    if (!isCutAllowed.value) {
      return
    }

    clipboard.setCut(selectedEntries.value.map(toFilesClipboardItem))

    await modal.alert({
      message: t('FILESCUTCOPYPASTEWEBCLIENTPLUGIN/INFO_ITEMS_CUTTED'),
    })
  }

  async function executeCopy(): Promise<void> {
    if (!isCopyAllowed.value) {
      return
    }

    clipboard.setCopied(selectedEntries.value.map(toFilesClipboardItem))

    await modal.alert({
      message: t('FILESCUTCOPYPASTEWEBCLIENTPLUGIN/INFO_ITEMS_COPIED'),
    })
  }

  async function executePaste(): Promise<void> {
    if (!isPasteAllowed.value) {
      return
    }

    const toType = listPanel.selectedStorage.value
    const toPath = listPanel.currentPath.value

    if (clipboard.cutItems.value.length > 0) {
      const filteredItems = filterFolderIntoItselfItems(clipboard.cutItems.value, toPath)

      if (filteredItems.length > 0) {
        const params = buildCopyMoveParams(filteredItems, toType, toPath)

        await moveMutation.mutateAsync(params)
      }

      clipboard.clearCut()
    }

    if (clipboard.copiedItems.value.length > 0) {
      const filteredItems = filterFolderIntoItselfItems(clipboard.copiedItems.value, toPath)

      if (filteredItems.length > 0) {
        const params = buildCopyMoveParams(filteredItems, toType, toPath)

        await copyMutation.mutateAsync(params)
      }

      clipboard.clearCopied()
    }

    invalidateFilesList()
  }

  return {
    savedItemsCount: clipboard.savedItemsCount,
    isCutAllowed,
    isCopyAllowed,
    isPasteAllowed,
    pasteTooltip,
    executeCut,
    executeCopy,
    executePaste,
  }
}
